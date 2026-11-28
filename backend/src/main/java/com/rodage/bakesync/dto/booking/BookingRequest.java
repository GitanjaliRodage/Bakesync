package com.rodage.bakesync.dto.booking;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

public record BookingRequest(
        @NotBlank String flavour,
        @NotBlank String weightLabel,
        @NotBlank String shapeDesign,
        String theme,
        Long referenceMediaId,
        String customMessage,
        @NotNull LocalDate pickupDate,
        @NotNull LocalTime pickupTime,
        String specialInstructions
) {
}
