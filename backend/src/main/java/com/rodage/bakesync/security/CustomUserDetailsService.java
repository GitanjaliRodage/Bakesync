package com.rodage.bakesync.security;

import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.repository.UserRepository;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new DisabledException("User is inactive");
        }

        Role role = user.getRole() == null ? Role.CUSTOMER : user.getRole();
        return new AuthenticatedUser(
            user.getId(),
            user.getEmail(),
            user.getPasswordHash(),
            role,
            true
        );
    }
}
