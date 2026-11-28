package com.rodage.bakesync.util;

import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.security.AuthenticatedUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(MockitoExtension.class)
class SecurityUtilTest {

    @Mock
    private UserRepository userRepository;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void unauthenticatedAccessThrowsApiException() {
        ApiException exception = assertThrows(ApiException.class,
                () -> SecurityUtil.getCurrentUser(userRepository));

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
        assertEquals("Authentication required", exception.getMessage());
    }

    @Test
    void anonymousAuthenticationThrowsApiException() {
        AnonymousAuthenticationToken anonymous = new AnonymousAuthenticationToken(
                "key", "anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS")));
        SecurityContextHolder.getContext().setAuthentication(anonymous);

        ApiException exception = assertThrows(ApiException.class, SecurityUtil::getCurrentUserId);

        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
    }

    @Test
    void adminAuthenticationMapsRoleAndAuthority() {
        AuthenticatedUser admin = new AuthenticatedUser(1L, "admin@example.com", "hash", Role.ADMIN, true);
        authenticate(admin);

        assertEquals(Role.ADMIN, SecurityUtil.getCurrentUserRole());
        assertTrue(SecurityUtil.isAdmin());
        assertEquals(1L, SecurityUtil.getCurrentUserId());
        assertEquals("admin@example.com", SecurityUtil.getCurrentUserEmail());
        assertEquals("ROLE_ADMIN", SecurityUtil.getCurrentUser().getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void customerAuthenticationMapsRoleAndAuthority() {
        AuthenticatedUser customer = new AuthenticatedUser(2L, "customer@example.com", "hash", Role.CUSTOMER, true);
        authenticate(customer);

        assertEquals(Role.CUSTOMER, SecurityUtil.getCurrentUserRole());
        assertFalse(SecurityUtil.isAdmin());
        assertEquals(2L, SecurityUtil.getCurrentUserId());
        assertEquals("customer@example.com", SecurityUtil.getCurrentUserEmail());
        assertEquals("ROLE_CUSTOMER", SecurityUtil.getCurrentUser().getAuthorities().iterator().next().getAuthority());
    }

    private void authenticate(AuthenticatedUser principal) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, principal.getPassword(), principal.getAuthorities()));
    }
}
