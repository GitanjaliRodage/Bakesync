package com.rodage.bakesync.dto.cart;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CartItemRequest(@NotNull Long variantId, @Min(1) Integer quantity) {
}
