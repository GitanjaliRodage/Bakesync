package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.payment.PaymentResponse;
import com.rodage.bakesync.dto.payment.PaymentSessionResponse;
import com.rodage.bakesync.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/api/payments/checkout/{orderId}")
    public PaymentSessionResponse createCheckoutSession(@PathVariable Long orderId) {
        return paymentService.createCheckoutSession(orderId);
    }

    @PostMapping("/api/payments/webhook/stripe")
    public ResponseEntity<Void> handleStripeWebhook(@RequestBody String payload,
                                                    @RequestHeader("Stripe-Signature") String signatureHeader) {
        paymentService.handleStripeWebhook(payload, signatureHeader);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/api/orders/{id}/payment")
    public PaymentResponse getPayment(@PathVariable Long id) {
        return paymentService.getPaymentForOrder(id);
    }
}
