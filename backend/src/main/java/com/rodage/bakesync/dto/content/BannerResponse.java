package com.rodage.bakesync.dto.content;

public record BannerResponse(
        Long id,
        String title,
        String subtitle,
        String ctaLabel,
        String ctaLink,
        Long mediaId,
        String imageUrl,
        boolean active,
        Integer displayOrder) {
}
