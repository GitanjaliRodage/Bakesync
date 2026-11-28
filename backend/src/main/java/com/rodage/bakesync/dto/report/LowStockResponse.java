package com.rodage.bakesync.dto.report;

public record LowStockResponse(
        Long variantId,
        String productName,
        String variantName,
        Integer quantityOnHand,
        Integer reservedQuantity
) {}
