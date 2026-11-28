package com.rodage.bakesync.dto.content;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record GalleryRequest(
        @NotNull Long mediaId,
        String title,
        String description,
        @PositiveOrZero Integer displayOrder,
        boolean active) {
}
