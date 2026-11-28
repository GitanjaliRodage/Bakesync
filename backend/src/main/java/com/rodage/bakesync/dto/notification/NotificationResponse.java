package com.rodage.bakesync.dto.notification;

import com.rodage.bakesync.enums.NotificationType;

public record NotificationResponse(
        Long id,
        Long customerId,
        String title,
        String message,
        NotificationType type,
        boolean isRead,
        String relatedType,
        Long relatedId,
        String createdAt
) {}
