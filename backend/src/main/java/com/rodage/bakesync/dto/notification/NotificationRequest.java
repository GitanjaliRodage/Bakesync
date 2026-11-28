package com.rodage.bakesync.dto.notification;

import com.rodage.bakesync.enums.NotificationType;
import jakarta.validation.constraints.NotBlank;

public record NotificationRequest(
        @NotBlank String title,
        @NotBlank String message,
        NotificationType type,
        Long customerId,
        String relatedType,
        Long relatedId
) {}
