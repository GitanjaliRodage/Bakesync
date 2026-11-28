package com.rodage.bakesync.dto.order;

import com.rodage.bakesync.entity.OrderItem;

import java.math.BigDecimal;

public record OrderItemResponse(Long id,
                                Long variantId,
                                Long bookingId,
                                String productName,
                                String variantName,
                                BigDecimal unitPrice,
                                Integer quantity,
                                BigDecimal lineTotal,
                                String notes) {

    public static OrderItemResponse from(OrderItem item) {
        return new OrderItemResponse(
            item.getId(),
            item.getVariant() == null ? null : item.getVariant().getId(),
            item.getBooking() == null ? null : item.getBooking().getId(),
            item.getProductName(),
            item.getVariantName(),
            item.getUnitPrice(),
            item.getQuantity(),
            item.getLineTotal(),
            item.getNotes()
        );
    }
}
