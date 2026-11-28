package com.rodage.bakesync.dto.product;

public record ProductImageResponse(
        Long id,
        Long mediaId,
        String url,
        Integer displayOrder,
        boolean primaryImage) {
}
