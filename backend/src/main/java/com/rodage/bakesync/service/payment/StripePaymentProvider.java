package com.rodage.bakesync.service.payment;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rodage.bakesync.dto.payment.PaymentSessionResponse;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.enums.PaymentStatus;
import com.rodage.bakesync.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

@Component
public class StripePaymentProvider implements PaymentProvider {

    private static final String CHECKOUT_SESSIONS_URL = "https://api.stripe.com/v1/checkout/sessions";
    private static final String CHECKOUT_SESSION_COMPLETED = "checkout.session.completed";

    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String secretKey;
    private final String webhookSecret;
    private final String successUrl;
    private final String cancelUrl;

    public StripePaymentProvider(ObjectMapper objectMapper,
                                 @Value("${bakesync.payment.stripe.secret-key:}") String secretKey,
                                 @Value("${bakesync.payment.stripe.webhook-secret:}") String webhookSecret,
                                 @Value("${bakesync.payment.stripe.success-url:}") String successUrl,
                                 @Value("${bakesync.payment.stripe.cancel-url:}") String cancelUrl) {
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
        this.secretKey = secretKey;
        this.webhookSecret = webhookSecret;
        this.successUrl = successUrl;
        this.cancelUrl = cancelUrl;
    }

    @Override
    public String providerId() {
        return PROVIDER_STRIPE;
    }

    @Override
    public PaymentSessionResponse createSession(Order order, BigDecimal amount, String currency) {
        return createSessionWithReference(order, amount, currency).response();
    }

    @Override
    public PaymentSessionCreation createSessionWithReference(Order order, BigDecimal amount, String currency) {
        if (isBlank(secretKey)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Stripe secret key is not configured");
        }
        if (isBlank(successUrl) || isBlank(cancelUrl)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Stripe success and cancel URLs are not configured");
        }
        if (isBlank(currency)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment currency is not configured");
        }
        if (order == null || order.getId() == null || amount == null || amount.signum() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A payable order is required");
        }

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("mode", "payment");
        form.add("payment_method_types[0]", "card");
        form.add("line_items[0][quantity]", "1");
        form.add("line_items[0][price_data][currency]", currency.trim().toLowerCase(Locale.ROOT));
        form.add("line_items[0][price_data][unit_amount]", toMinorUnits(amount));
        form.add("line_items[0][price_data][product_data][name]", "Order " + order.getOrderNumber());
        form.add("success_url", successUrl);
        form.add("cancel_url", cancelUrl);
        form.add("client_reference_id", String.valueOf(order.getId()));
        form.add("metadata[orderId]", String.valueOf(order.getId()));

        String body;
        try {
            body = restClient.post()
                .uri(CHECKOUT_SESSIONS_URL)
                .header("Authorization", "Bearer " + secretKey)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .accept(MediaType.APPLICATION_JSON)
                .body(form)
                .retrieve()
                .body(String.class);
        } catch (RestClientException exception) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Stripe Checkout session creation failed", exception);
        }

        JsonNode response;
        try {
            response = objectMapper.readTree(body == null ? "" : body);
        } catch (JsonProcessingException exception) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Stripe Checkout returned an invalid response", exception);
        }
        if (response == null) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Stripe Checkout returned an invalid response");
        }

        String sessionId = text(response, "id");
        String checkoutUrl = text(response, "url");
        if (isBlank(sessionId) || isBlank(checkoutUrl)) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Stripe Checkout returned an invalid response");
        }

        PaymentSessionResponse sessionResponse = new PaymentSessionResponse(
            providerId(),
            checkoutUrl,
            null,
            "Redirect the customer to the Stripe Checkout URL."
        );
        return new PaymentSessionCreation(sessionResponse, sessionId);
    }

    @Override
    public PaymentResult verifyWebhook(String payload, String signatureHeader) {
        if (isBlank(webhookSecret)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Stripe webhook secret is not configured");
        }
        verifySignature(payload, signatureHeader);

        JsonNode event;
        try {
            event = objectMapper.readTree(payload == null ? "" : payload);
        } catch (JsonProcessingException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Stripe webhook payload", exception);
        }
        if (event == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Stripe webhook payload");
        }

        String eventId = text(event, "id");
        String eventType = text(event, "type");
        if (isBlank(eventId) || isBlank(eventType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stripe webhook event is missing an id or type");
        }

        if (!CHECKOUT_SESSION_COMPLETED.equals(eventType)) {
            return new PaymentResult(eventId, eventType, null, null, null);
        }

        JsonNode session = event.path("data").path("object");
        if (!"paid".equals(text(session, "payment_status"))) {
            return new PaymentResult(eventId, eventType, null, null, null);
        }

        String orderIdValue = firstText(session.path("metadata").get("orderId"));
        if (isBlank(orderIdValue)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stripe checkout session is missing metadata.orderId");
        }

        Long orderId;
        try {
            orderId = Long.valueOf(orderIdValue.trim());
        } catch (NumberFormatException exception) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stripe checkout session has an invalid metadata.orderId");
        }

        String providerReference = firstText(session.get("id"));
        if (isBlank(providerReference)) {
            providerReference = firstText(session.get("payment_intent"));
        }

        return new PaymentResult(eventId, eventType, orderId, providerReference, PaymentStatus.PAID);
    }

    private void verifySignature(String payload, String signatureHeader) {
        if (payload == null || isBlank(signatureHeader)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing Stripe webhook signature");
        }

        String timestamp = null;
        List<String> signatures = new ArrayList<>();
        for (String part : signatureHeader.split(",")) {
            String[] keyValue = part.trim().split("=", 2);
            if (keyValue.length != 2) {
                continue;
            }
            if ("t".equals(keyValue[0])) {
                timestamp = keyValue[1].trim();
            } else if ("v1".equals(keyValue[0])) {
                signatures.add(keyValue[1].trim());
            }
        }

        if (isBlank(timestamp) || signatures.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Stripe webhook signature header");
        }

        byte[] expected = hmacHex(timestamp + "." + payload);
        boolean valid = signatures.stream()
            .map(signature -> signature.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8))
            .anyMatch(candidate -> MessageDigest.isEqual(expected, candidate));

        if (!valid) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Stripe webhook signature");
        }
    }

    private byte[] hmacHex(String signedPayload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(signedPayload.getBytes(StandardCharsets.UTF_8)))
                .getBytes(StandardCharsets.UTF_8);
        } catch (GeneralSecurityException exception) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to verify Stripe webhook signature", exception);
        }
    }

    private String toMinorUnits(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP)
            .movePointRight(2)
            .setScale(0, RoundingMode.HALF_UP)
            .toPlainString();
    }

    private String text(JsonNode node, String field) {
        return firstText(node.get(field));
    }

    private String firstText(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.asText();
        return isBlank(value) ? null : value;
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
