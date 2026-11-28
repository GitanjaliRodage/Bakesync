package com.rodage.bakesync.dto.order;

import com.rodage.bakesync.entity.OrderStatusHistory;
import com.rodage.bakesync.enums.OrderStatus;
import java.time.LocalDateTime;

public record OrderStatusHistoryResponse(Long id,
                                         OrderStatus fromStatus,
                                         OrderStatus toStatus,
                                         String notes,
                                         LocalDateTime createdAt) {

    public static OrderStatusHistoryResponse from(OrderStatusHistory history) {
        return new OrderStatusHistoryResponse(
            history.getId(),
            history.getFromStatus(),
            history.getToStatus(),
            history.getNotes(),
            history.getCreatedAt()
        );
    }
}