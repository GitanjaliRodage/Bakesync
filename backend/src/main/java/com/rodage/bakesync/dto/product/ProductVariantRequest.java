package com.rodage.bakesync.dto.product;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductVariantRequest(
        @NotBlank @Size(max = 150) String name,
        Integer weightGrams,
        boolean customWeight,
        @NotBlank @Size(max = 100) String sku,
        @NotNull @DecimalMin("0") BigDecimal price,
        @DecimalMin("0") BigDecimal compareAtPrice,
        Boolean active) {
}
