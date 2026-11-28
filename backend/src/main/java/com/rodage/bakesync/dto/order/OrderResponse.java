package com.rodage.bakesync.dto.order;

import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record OrderResponse(Long id,
                            String orderNumber,
                            OrderStatus status,
                            PaymentStatus paymentStatus,
                            BigDecimal subtotal,
                            BigDecimal taxAmount,
                            BigDecimal totalAmount,
                            LocalDate pickupDate,
                            LocalTime pickupTime,
                            LocalDateTime pickupConfirmedAt,
                            List<OrderItemResponse> items,
                            LocalDateTime createdAt) {

    public static OrderResponse from(Order order) {
        List<OrderItemResponse> items = order.getItems().stream()
            .map(OrderItemResponse::from)
            .toList();
        return new OrderResponse(
            order.getId(),
            order.getOrderNumber(),
            order.getStatus(),
            order.getPaymentStatus(),
            order.getSubtotal(),
            order.getTaxAmount(),
            order.getTotalAmount(),
            order.getPickupDate(),
            order.getPickupTime(),
            order.getPickupConfirmedAt(),
            items,
            order.getCreatedAt()
        );
    }
}
