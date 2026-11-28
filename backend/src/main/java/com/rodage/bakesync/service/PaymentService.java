package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.payment.PaymentResponse;
import com.rodage.bakesync.dto.payment.PaymentSessionResponse;
import com.rodage.bakesync.entity.BusinessSetting;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.entity.Payment;
import com.rodage.bakesync.entity.PaymentWebhookEvent;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.enums.PaymentStatus;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BusinessSettingRepository;
import com.rodage.bakesync.repository.OrderRepository;
import com.rodage.bakesync.repository.PaymentRepository;
import com.rodage.bakesync.repository.PaymentWebhookEventRepository;
import com.rodage.bakesync.service.payment.DisabledPaymentProvider;
import com.rodage.bakesync.service.payment.PaymentProvider;
import com.rodage.bakesync.service.payment.PaymentProvider.PaymentResult;
import com.rodage.bakesync.service.payment.PaymentProvider.PaymentSessionCreation;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentWebhookEventRepository paymentWebhookEventRepository;
    private final BusinessSettingRepository businessSettingRepository;
    private final List<PaymentProvider> paymentProviders;
    private final DisabledPaymentProvider disabledPaymentProvider;
    private final AuditService auditService;
    private final String configuredProvider;

    public PaymentService(OrderRepository orderRepository,
                          PaymentRepository paymentRepository,
                          PaymentWebhookEventRepository paymentWebhookEventRepository,
                          BusinessSettingRepository businessSettingRepository,
                          List<PaymentProvider> paymentProviders,
                          DisabledPaymentProvider disabledPaymentProvider,
                          AuditService auditService,
                          @Value("${bakesync.payment.provider:none}") String configuredProvider) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentWebhookEventRepository = paymentWebhookEventRepository;
        this.businessSettingRepository = businessSettingRepository;
        this.paymentProviders = paymentProviders;
        this.disabledPaymentProvider = disabledPaymentProvider;
        this.auditService = auditService;
        this.configuredProvider = configuredProvider;
    }

    @Transactional
    public PaymentSessionResponse createCheckoutSession(Long orderId) {
        Order order = findOrder(orderId);
        requireAccess(order);
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order is already paid");
        }
        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.PICKED_UP) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This order can no longer be paid for");
        }

        PaymentProvider provider = configuredProvider();
        String currency = currency();
        PaymentSessionCreation creation = provider.createSessionWithReference(
            order,
            order.getTotalAmount(),
            currency
        );
        if (creation == null || creation.response() == null) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Payment provider returned no checkout session");
        }

        String reference = firstNonBlank(creation.providerReference(), UUID.randomUUID().toString());
        Payment payment = paymentRepository.findByProviderReference(reference)
            .filter(existing -> existing.getOrder().getId().equals(orderId)
                && existing.getProvider().equals(provider.providerId()))
            .orElseGet(Payment::new);
        payment.setOrder(order);
        payment.setProvider(provider.providerId());
        payment.setProviderReference(reference);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(order.getTotalAmount());
        payment.setCurrency(currency);
        Payment saved = paymentRepository.save(payment);

        PaymentSessionResponse response = creation.response();
        String message = firstNonBlank(response.message(), "Complete payment with " + provider.providerId() + ".");
        auditService.record("PAYMENT_SESSION_CREATED", "PAYMENT", saved.getId(),
            "Checkout session created for order " + order.getOrderNumber());
        return new PaymentSessionResponse(
            firstNonBlank(response.provider(), provider.providerId()),
            response.checkoutUrl(),
            saved.getId(),
            message
        );
    }

    @Transactional(readOnly = true)
    public PaymentResponse getPaymentForOrder(Long orderId) {
        Order order = findOrder(orderId);
        requireAccess(order);
        Payment payment = paymentRepository.findByOrderId(orderId).stream()
            .max(Comparator.comparing(Payment::getCreatedAt,
                Comparator.nullsLast(Comparator.naturalOrder())))
            .orElseThrow(() -> new ResourceNotFoundException("Payment not found for order: " + orderId));
        return PaymentResponse.from(payment);
    }

    @Transactional
    public void handleStripeWebhook(String payload, String signatureHeader) {
        PaymentProvider provider = configuredProvider();
        PaymentResult result = provider.verifyWebhook(payload, signatureHeader);
        if (result == null || result.eventId() == null || result.eventId().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stripe webhook event is missing an id");
        }

        if (paymentWebhookEventRepository.existsByProviderAndEventId(provider.providerId(), result.eventId())) {
            return;
        }

        PaymentWebhookEvent event = new PaymentWebhookEvent();
        event.setProvider(provider.providerId());
        event.setEventId(result.eventId());
        event.setEventType(firstNonBlank(result.eventType(), "unknown"));
        event.setPayload(payload);
        event.setProcessedAt(LocalDateTime.now());
        paymentWebhookEventRepository.save(event);

        if (!result.isPaid() || result.orderId() == null) {
            return;
        }

        Order order = findOrder(result.orderId());
        Payment payment = null;
        if (result.providerReference() != null && !result.providerReference().isBlank()) {
            payment = paymentRepository.findByProviderReference(result.providerReference()).orElse(null);
        }
        if (payment == null) {
            payment = paymentRepository
                .findFirstByOrderIdAndProviderAndStatusOrderByCreatedAtDesc(
                    order.getId(),
                    provider.providerId(),
                    PaymentStatus.PENDING)
                .orElse(null);
        }
        if (payment == null) {
            throw new ResourceNotFoundException("Payment not found for order: " + order.getId());
        }

        payment.setStatus(PaymentStatus.PAID);
        if (result.providerReference() != null && !result.providerReference().isBlank()) {
            payment.setProviderReference(result.providerReference());
        }
        paymentRepository.save(payment);
        order.setPaymentStatus(PaymentStatus.PAID);
        orderRepository.save(order);

        auditService.record("PAYMENT_RECEIVED", "PAYMENT", payment.getId(),
            "Payment confirmed by " + provider.providerId() + " webhook for order " + order.getOrderNumber());
    }

    private PaymentProvider configuredProvider() {
        if (configuredProvider == null || configuredProvider.isBlank()
            || PaymentProvider.PROVIDER_NONE.equalsIgnoreCase(configuredProvider)) {
            return disabledPaymentProvider;
        }
        return paymentProviders.stream()
            .filter(provider -> provider.providerId() != null
                && provider.providerId().equalsIgnoreCase(configuredProvider))
            .findFirst()
            .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Payment provider '" + configuredProvider + "' is not configured"));
    }

    private String currency() {
        String currency = businessSettingRepository.findById(1L)
            .map(BusinessSetting::getCurrencyCode)
            .orElse("");
        return currency == null ? "" : currency.trim();
    }

    private Order findOrder(Long orderId) {
        return orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
    }

    private void requireAccess(Order order) {
        if (SecurityUtil.isAdmin()) {
            return;
        }
        if (!order.getCustomer().getId().equals(SecurityUtil.getCurrentUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this order");
        }
    }

    private String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }
}
