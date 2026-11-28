package com.rodage.bakesync.dto.booking;

import com.rodage.bakesync.enums.BookingStatus;
import jakarta.validation.constraints.NotNull;

public record BookingStatusRequest(
        @NotNull BookingStatus status,
        String adminNotes
) {
}
