package com.rodage.bakesync.dto.product;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProductRequest(
        @NotNull Long categoryId,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 150) String slug,
        @Size(max = 5000) String description,
        Boolean active,
        Boolean featured,
        Boolean bestSeller,
        @Size(max = 5000) String preparationNotes) {
}
