package com.rodage.bakesync.dto.inventory;

import java.time.LocalDateTime;

public record StockMovementResponse(
        Long id,
        Long variantId,
        String movementType,
        Integer quantityDelta,
        Integer balanceAfter,
        String reason,
        String referenceType,
        Long referenceId,
        LocalDateTime createdAt
) {
}
