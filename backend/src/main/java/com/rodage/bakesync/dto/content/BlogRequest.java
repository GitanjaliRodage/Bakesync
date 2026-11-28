package com.rodage.bakesync.dto.content;

import jakarta.validation.constraints.NotBlank;

public record BlogRequest(
        @NotBlank String title,
        String slug,
        String excerpt,
        @NotBlank String content,
        Long coverMediaId,
        boolean published) {
}
