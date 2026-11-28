package com.rodage.bakesync.dto.cart;

import java.math.BigDecimal;

public record CartItemResponse(Long id,
                               Long variantId,
                               String productName,
                               String variantName,
                               String sku,
                               BigDecimal unitPrice,
                               Integer quantity,
                               BigDecimal lineTotal,
                               boolean active) {
}
