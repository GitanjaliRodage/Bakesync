package com.rodage.bakesync.dto.booking;

import com.rodage.bakesync.enums.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record BookingResponse(
        Long id,
        Long customerId,
        String customerName,
        String flavour,
        String weightLabel,
        String shapeDesign,
        String theme,
        Long referenceMediaId,
        String referenceImageUrl,
        String customMessage,
        LocalDate pickupDate,
        LocalTime pickupTime,
        String specialInstructions,
        BookingStatus status,
        BigDecimal quotedPrice,
        String adminNotes,
        LocalDateTime createdAt
) {
}
