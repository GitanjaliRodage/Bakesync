package com.rodage.bakesync.dto.auth;

public record AuthResponse(String token,
                           String tokenType,
                           UserResponse user) {
}
