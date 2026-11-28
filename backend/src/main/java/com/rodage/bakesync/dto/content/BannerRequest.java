package com.rodage.bakesync.dto.content;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

public record BannerRequest(
        @NotBlank String title,
        String subtitle,
        String ctaLabel,
        String ctaLink,
        Long mediaId,
        boolean active,
        @PositiveOrZero Integer displayOrder) {
}
