package com.rodage.bakesync.dto.inventory;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.rodage.bakesync.enums.StockMovementType;
import jakarta.validation.constraints.NotNull;

public record StockMovementRequest(
        @NotNull StockMovementType movementType,
        @NotNull @JsonAlias("quantity") Integer quantityDelta,
        String reason
) {
}
