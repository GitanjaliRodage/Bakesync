package com.rodage.bakesync.dto.content;

public record FaqResponse(
        Long id,
        String question,
        String answer,
        Integer displayOrder,
        boolean active) {
}
