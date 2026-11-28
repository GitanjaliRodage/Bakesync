package com.rodage.bakesync.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String ROLE_CLAIM = "role";

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(@Value("${security.jwt.secret:}") String secret,
                      @Value("${security.jwt.expiration-ms:86400000}") long expirationMs) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT secret is blank; set security.jwt.secret or JWT_SECRET");
        }

        try {
            this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        } catch (WeakKeyException exception) {
            throw new IllegalStateException("JWT secret must be at least 32 bytes for HS256", exception);
        }

        this.expirationMs = expirationMs > 0 ? expirationMs : 86400000L;
    }

    public String generateToken(User user) {
        String role = user.getRole() == null ? Role.CUSTOMER.name() : user.getRole().name();
        return generateToken(user.getEmail(), role);
    }

    public String generateToken(String email, String role) {
        Date now = new Date();
        Date expiration = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
            .subject(email)
            .claim(ROLE_CLAIM, role)
            .issuedAt(now)
            .expiration(expiration)
            .signWith(signingKey, Jwts.SIG.HS256)
            .compact();
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    public String extractRole(String token) {
        Object role = parseClaims(token).get(ROLE_CLAIM);
        return role == null ? null : role.toString();
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        Claims claims = parseClaims(token);
        String username = claims.getSubject();
        return username != null
            && username.equalsIgnoreCase(userDetails.getUsername())
            && claims.getExpiration() != null
            && claims.getExpiration().after(new Date());
    }

    private Claims parseClaims(String token) {
        Jws<Claims> jws = Jwts.parser()
            .verifyWith(signingKey)
            .build()
            .parseSignedClaims(token);
        return jws.getPayload();
    }
}
