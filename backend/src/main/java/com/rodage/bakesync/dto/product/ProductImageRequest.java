package com.rodage.bakesync.dto.product;

import jakarta.validation.constraints.NotNull;

public record ProductImageRequest(
        @NotNull Long mediaId,
        Integer displayOrder,
        boolean primaryImage) {
}
