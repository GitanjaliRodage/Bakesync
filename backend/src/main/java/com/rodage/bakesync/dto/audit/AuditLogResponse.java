package com.rodage.bakesync.dto.audit;

import java.time.LocalDateTime;

public record AuditLogResponse(
        Long id,
        String actorEmail,
        String action,
        String entityType,
        Long entityId,
        String details,
        String ipAddress,
        LocalDateTime createdAt
) {}
