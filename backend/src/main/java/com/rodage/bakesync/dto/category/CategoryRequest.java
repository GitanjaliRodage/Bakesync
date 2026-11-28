package com.rodage.bakesync.dto.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank @Size(max = 150) String name,
        @Size(max = 150) String slug,
        @Size(max = 5000) String description,
        Long imageMediaId,
        @PositiveOrZero Integer displayOrder,
        Boolean active) {
}
