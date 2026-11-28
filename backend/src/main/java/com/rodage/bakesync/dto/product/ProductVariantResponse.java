package com.rodage.bakesync.dto.product;

import java.math.BigDecimal;

public record ProductVariantResponse(
        Long id,
        Long productId,
        String name,
        Integer weightGrams,
        boolean customWeight,
        String sku,
        BigDecimal price,
        BigDecimal compareAtPrice,
        boolean active) {
}
