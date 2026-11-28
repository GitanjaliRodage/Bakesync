package com.rodage.bakesync.dto.media;

import com.rodage.bakesync.enums.MediaKind;

public record MediaResponse(
        Long id,
        String originalFilename,
        String storedFilename,
        String contentType,
        Long sizeBytes,
        MediaKind kind,
        String altText,
        String publicUrl,
        Long createdByUserId
) {}
