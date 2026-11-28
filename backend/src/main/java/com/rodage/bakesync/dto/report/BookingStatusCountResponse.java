package com.rodage.bakesync.dto.report;

public record BookingStatusCountResponse(
        String status,
        long count
) {}
