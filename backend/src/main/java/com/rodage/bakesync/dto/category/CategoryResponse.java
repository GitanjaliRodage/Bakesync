package com.rodage.bakesync.dto.category;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        Long imageMediaId,
        String imageUrl,
        Integer displayOrder,
        Boolean active) {
}
