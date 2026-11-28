package com.rodage.bakesync.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(@NotBlank @Size(max = 100) String fullName,
                              @NotBlank @Email @Size(max = 255) String email,
                              @NotBlank @Size(min = 8, max = 100) String password,
                              @Pattern(regexp = "^\\+?[0-9\\s-]{7,20}$") String phone) {
}
