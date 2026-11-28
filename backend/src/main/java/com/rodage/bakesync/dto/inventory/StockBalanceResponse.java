package com.rodage.bakesync.dto.inventory;

public record StockBalanceResponse(
        Long id,
        Long variantId,
        String productName,
        String variantName,
        String sku,
        Integer quantityOnHand,
        Integer reservedQuantity
) {
}
