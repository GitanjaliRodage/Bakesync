package com.rodage.bakesync.dto.content;

public record GalleryResponse(
        Long id,
        Long mediaId,
        String imageUrl,
        String title,
        String description,
        Integer displayOrder,
        boolean active) {
}
