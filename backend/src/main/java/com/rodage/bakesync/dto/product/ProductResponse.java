package com.rodage.bakesync.dto.product;

import java.util.List;

public record ProductResponse(
        Long id,
        Long categoryId,
        String categoryName,
        String name,
        String slug,
        String description,
        boolean active,
        boolean featured,
        boolean bestSeller,
        String preparationNotes,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images) {
}
