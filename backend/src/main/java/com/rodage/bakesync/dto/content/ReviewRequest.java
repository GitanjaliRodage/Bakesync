package com.rodage.bakesync.dto.content;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ReviewRequest(
        Long productId,
        @NotBlank String title,
        @NotBlank String comment,
        @NotNull @Min(1) @Max(5) Integer rating) {
}
