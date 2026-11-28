package com.rodage.bakesync.dto.payment;

import com.rodage.bakesync.entity.Payment;
import com.rodage.bakesync.enums.PaymentStatus;

import java.math.BigDecimal;

public record PaymentResponse(Long id,
                              Long orderId,
                              String provider,
                              String providerReference,
                              PaymentStatus status,
                              BigDecimal amount,
                              String currency) {

    public static PaymentResponse from(Payment payment) {
        return new PaymentResponse(
            payment.getId(),
            payment.getOrder().getId(),
            payment.getProvider(),
            payment.getProviderReference(),
            payment.getStatus(),
            payment.getAmount(),
            payment.getCurrency()
        );
    }
}
