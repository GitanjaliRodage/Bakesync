package com.rodage.bakesync.dto.content;

public record ReviewResponse(
        Long id,
        Long customerId,
        String customerName,
        Long productId,
        String productName,
        String title,
        String comment,
        Integer rating,
        boolean approved,
        String createdAt) {
}
