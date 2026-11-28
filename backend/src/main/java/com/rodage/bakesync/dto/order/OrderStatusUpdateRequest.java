package com.rodage.bakesync.dto.order;

import com.rodage.bakesync.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdateRequest(@NotNull OrderStatus status,
                                       String notes) {
}
