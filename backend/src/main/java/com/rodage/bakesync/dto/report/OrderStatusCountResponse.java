package com.rodage.bakesync.dto.report;

public record OrderStatusCountResponse(
        String status,
        long count
) {}
