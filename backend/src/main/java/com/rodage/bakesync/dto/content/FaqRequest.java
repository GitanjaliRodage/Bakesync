package com.rodage.bakesync.dto.content;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

public record FaqRequest(
        @NotBlank String question,
        @NotBlank String answer,
        @PositiveOrZero Integer displayOrder,
        boolean active) {
}
