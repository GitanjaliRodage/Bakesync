package com.rodage.bakesync.service.payment;

import com.rodage.bakesync.dto.payment.PaymentSessionResponse;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.enums.PaymentStatus;

import java.math.BigDecimal;

public interface PaymentProvider {

    String PROVIDER_NONE = "none";
    String PROVIDER_STRIPE = "stripe";

    String providerId();

    PaymentSessionResponse createSession(Order order, BigDecimal amount, String currency);

    PaymentResult verifyWebhook(String payload, String signatureHeader);

    default PaymentSessionCreation createSessionWithReference(Order order, BigDecimal amount, String currency) {
        PaymentSessionResponse response = createSession(order, amount, currency);
        return new PaymentSessionCreation(response, null);
    }

    record PaymentResult(String eventId,
                         String eventType,
                         Long orderId,
                         String providerReference,
                         PaymentStatus status) {

        public boolean isPaid() {
            return status == PaymentStatus.PAID;
        }
    }

    record PaymentSessionCreation(PaymentSessionResponse response, String providerReference) {
    }
}
