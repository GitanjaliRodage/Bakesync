package com.rodage.bakesync.dto.payment;

public record PaymentSessionResponse(String provider,
                                     String checkoutUrl,
                                     Long paymentId,
                                     String message) {
}
