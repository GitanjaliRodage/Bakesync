package com.rodage.bakesync.service;

import java.util.Locale;

import com.rodage.bakesync.config.AppProperties;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminBootstrapService implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(AdminBootstrapService.class);

    private final AppProperties appProperties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminBootstrapService(AppProperties appProperties,
                                 UserRepository userRepository,
                                 PasswordEncoder passwordEncoder) {
        this.appProperties = appProperties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        AppProperties.Admin config = appProperties.getAdmin();
        String email = trimToNull(config.getEmail());
        String password = config.getPassword();

        if (email == null || password == null || password.isBlank()) {
            logger.warn("No administrator bootstrap credentials configured; no initial admin account exists.");
            return;
        }

        if (userRepository.findAll().stream().anyMatch(user -> user.getRole() == Role.ADMIN)) {
            return;
        }

        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            logger.warn("Administrator bootstrap email is already registered without ADMIN role; skipping creation.");
            return;
        }

        User admin = new User();
        admin.setFullName(trimToNull(config.getName()) == null ? "Bakery Administrator" : config.getName().trim());
        admin.setEmail(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        userRepository.save(admin);
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
