package com.rodage.bakesync.util;

import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.exception.UnauthorizedException;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.security.AuthenticatedUser;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtil {

    private SecurityUtil() {
    }

    public static AuthenticatedUser getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
            || !authentication.isAuthenticated()
            || authentication instanceof AnonymousAuthenticationToken
            || !(authentication.getPrincipal() instanceof AuthenticatedUser authenticatedUser)) {
            throw new UnauthorizedException("Authentication required");
        }

        return authenticatedUser;
    }

    public static Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    public static User getCurrentUser(UserRepository userRepository) {
        return userRepository.findById(getCurrentUserId())
                .orElseThrow(() -> new UnauthorizedException("Authenticated user no longer exists"));
    }

    public static String getCurrentUserEmail() {
        return getCurrentUser().getEmail();
    }

    public static Role getCurrentUserRole() {
        return getCurrentUser().getRole();
    }

    public static boolean isAdmin() {
        return getCurrentUserRole() == Role.ADMIN;
    }
}
