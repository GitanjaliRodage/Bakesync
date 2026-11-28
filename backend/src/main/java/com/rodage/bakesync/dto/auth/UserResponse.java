package com.rodage.bakesync.dto.auth;

import java.time.LocalDateTime;

import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;

public record UserResponse(Long id,
                           String fullName,
                           String email,
                           String phone,
                           Role role,
                           Boolean active,
                           String addressLine1,
                           String addressLine2,
                           String city,
                           String state,
                           String postalCode,
                           String country,
                           LocalDateTime createdAt,
                           LocalDateTime updatedAt) {

    public static UserResponse from(User user) {
        return new UserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getPhone(),
            user.getRole(),
            user.getActive(),
            user.getAddressLine1(),
            user.getAddressLine2(),
            user.getCity(),
            user.getState(),
            user.getPostalCode(),
            user.getCountry(),
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }
}
