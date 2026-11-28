package com.rodage.bakesync.dto.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record CheckoutRequest(@Valid List<CheckoutItemRequest> items,
                              Long bookingId,
                              @NotNull LocalDate pickupDate,
                              @NotNull LocalTime pickupTime,
                              String notes) {
}
