package com.rodage.bakesync.service.payment;

import com.rodage.bakesync.dto.payment.PaymentSessionResponse;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class DisabledPaymentProvider implements PaymentProvider {

    public static final String ERROR_MESSAGE =
        "Payment provider is not configured. Set bakesync.payment.provider to a supported provider before accepting payments.";

    @Override
    public String providerId() {
        return PROVIDER_NONE;
    }

    @Override
    public PaymentSessionResponse createSession(Order order, BigDecimal amount, String currency) {
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, ERROR_MESSAGE);
    }

    @Override
    public PaymentResult verifyWebhook(String payload, String signatureHeader) {
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, ERROR_MESSAGE);
    }
}
