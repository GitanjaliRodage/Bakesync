package com.rodage.bakesync.dto.booking;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record BookingQuoteRequest(
        @NotNull @DecimalMin("0") BigDecimal quotedPrice,
        String adminNotes
) {
}
