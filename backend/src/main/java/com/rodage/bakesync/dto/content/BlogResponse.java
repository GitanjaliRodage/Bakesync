package com.rodage.bakesync.dto.content;

public record BlogResponse(
        Long id,
        String title,
        String slug,
        String excerpt,
        String content,
        Long coverMediaId,
        String coverImageUrl,
        boolean published,
        String publishedAt,
        String createdAt) {
}
