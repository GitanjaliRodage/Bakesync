package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.order.CancelRequest;
import com.rodage.bakesync.dto.order.CheckoutItemRequest;
import com.rodage.bakesync.dto.order.CheckoutRequest;
import com.rodage.bakesync.dto.order.OrderResponse;
import com.rodage.bakesync.dto.order.OrderStatusHistoryResponse;
import com.rodage.bakesync.dto.order.OrderStatusUpdateRequest;
import com.rodage.bakesync.entity.BusinessSetting;
import com.rodage.bakesync.entity.CustomCakeBooking;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.entity.OrderItem;
import com.rodage.bakesync.entity.OrderStatusHistory;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.BookingStatus;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.enums.PaymentStatus;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BusinessSettingRepository;
import com.rodage.bakesync.repository.CartItemRepository;
import com.rodage.bakesync.repository.CartRepository;
import com.rodage.bakesync.repository.CustomCakeBookingRepository;
import com.rodage.bakesync.repository.OrderItemRepository;
import com.rodage.bakesync.repository.OrderRepository;
import com.rodage.bakesync.repository.OrderStatusHistoryRepository;
import com.rodage.bakesync.repository.ProductVariantRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class OrderService {

    private static final EnumMap<OrderStatus, EnumSet<OrderStatus>> ALLOWED_TRANSITIONS =
        new EnumMap<>(OrderStatus.class);

    static {
        ALLOWED_TRANSITIONS.put(OrderStatus.PLACED, EnumSet.of(OrderStatus.CONFIRMED, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.CONFIRMED, EnumSet.of(OrderStatus.PREPARING, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.PREPARING,
            EnumSet.of(OrderStatus.BAKING, OrderStatus.QUALITY_CHECK, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.BAKING, EnumSet.of(OrderStatus.QUALITY_CHECK, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.QUALITY_CHECK, EnumSet.of(OrderStatus.READY, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.READY, EnumSet.of(OrderStatus.PICKED_UP, OrderStatus.CANCELLED));
        ALLOWED_TRANSITIONS.put(OrderStatus.PICKED_UP, EnumSet.noneOf(OrderStatus.class));
        ALLOWED_TRANSITIONS.put(OrderStatus.CANCELLED, EnumSet.noneOf(OrderStatus.class));
    }

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final ProductVariantRepository productVariantRepository;
    private final CustomCakeBookingRepository customCakeBookingRepository;
    private final BusinessSettingRepository businessSettingRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final InvoiceService invoiceService;
    private final AuditService auditService;

    public OrderService(OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        OrderStatusHistoryRepository orderStatusHistoryRepository,
                        ProductVariantRepository productVariantRepository,
                        CustomCakeBookingRepository customCakeBookingRepository,
                        BusinessSettingRepository businessSettingRepository,
                        CartRepository cartRepository,
                        CartItemRepository cartItemRepository,
                        UserRepository userRepository,
                        InventoryService inventoryService,
                        InvoiceService invoiceService,
                        AuditService auditService) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.orderStatusHistoryRepository = orderStatusHistoryRepository;
        this.productVariantRepository = productVariantRepository;
        this.customCakeBookingRepository = customCakeBookingRepository;
        this.businessSettingRepository = businessSettingRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.inventoryService = inventoryService;
        this.invoiceService = invoiceService;
        this.auditService = auditService;
    }

    @Transactional
    public OrderResponse checkout(CheckoutRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Checkout request is required");
        }
        if (request.pickupDate() == null || request.pickupTime() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pickup date and time are required");
        }
        if (request.pickupDate().atTime(request.pickupTime()).isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pickup date and time must be in the future");
        }

        boolean hasItems = request.items() != null && !request.items().isEmpty();
        boolean hasBooking = request.bookingId() != null;
        if (hasItems == hasBooking) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Provide either items or bookingId, but not both");
        }

        Long customerId = SecurityUtil.getCurrentUserId();
        User customer = userRepository.findById(customerId)
            .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found: " + customerId));

        List<PricedLine> lines = hasBooking
            ? bookingLines(request.bookingId(), customerId)
            : variantLines(request.items());

        BigDecimal subtotal = lines.stream()
            .map(line -> line.unitPrice().multiply(BigDecimal.valueOf(line.quantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);
        BigDecimal tax = subtotal.multiply(taxRatePercent())
            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(tax).setScale(2, RoundingMode.HALF_UP);

        Order order = new Order();
        order.setCustomer(customer);
        order.setStatus(OrderStatus.PLACED);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setSubtotal(subtotal);
        order.setTaxAmount(tax);
        order.setTotalAmount(total);
        order.setPickupDate(request.pickupDate());
        order.setPickupTime(request.pickupTime());
        order.setOrderNumber(provisionalOrderNumber());

        Order saved = orderRepository.save(order);
        saved.setOrderNumber(orderNumber(saved.getId()));
        saved = orderRepository.save(saved);

        String notes = optionalValue(request.notes());
        for (PricedLine line : lines) {
            OrderItem item = new OrderItem();
            item.setOrder(saved);
            item.setVariant(line.variant());
            item.setBooking(line.booking());
            item.setProductName(line.productName());
            item.setVariantName(line.variantName());
            item.setUnitPrice(line.unitPrice());
            item.setQuantity(line.quantity());
            item.setLineTotal(line.unitPrice().multiply(BigDecimal.valueOf(line.quantity()))
                .setScale(2, RoundingMode.HALF_UP));
            item.setNotes(notes);
            saved.getItems().add(item);
            orderItemRepository.save(item);

            if (line.variant() != null) {
                inventoryService.deductForOrder(saved.getId(), line.variant().getId(), line.quantity());
            }
        }

        recordHistory(saved, null, OrderStatus.PLACED, customer, notes);
        auditService.record("ORDER_PLACED", "ORDER", saved.getId(),
            "Order " + saved.getOrderNumber() + " placed with total " + total);
        invoiceService.createForOrder(saved);

        if (!hasBooking) {
            cartRepository.findByCustomerId(customerId)
                .ifPresent(cart -> cartItemRepository.deleteByCartId(cart.getId()));
        }

        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders() {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(SecurityUtil.getCurrentUserId()).stream()
            .map(OrderResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getMyOrder(Long orderId) {
        Order order = findOrder(orderId);
        requireOwner(order);
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public List<OrderStatusHistoryResponse> getOrderHistory(Long orderId) {
        Order order = findOrder(orderId);
        requireOwner(order);
        return orderStatusHistoryRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream()
            .map(OrderStatusHistoryResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAdminOrders(OrderStatus status) {
        requireAdmin();
        List<Order> orders = status == null
            ? orderRepository.findAllByOrderByCreatedAtDesc()
            : orderRepository.findByStatusOrderByCreatedAtDesc(status);
        return orders.stream()
            .map(OrderResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getAdminOrder(Long orderId) {
        requireAdmin();
        return OrderResponse.from(findOrder(orderId));
    }

    @Transactional
    public OrderResponse cancelAsCustomer(Long orderId, CancelRequest request) {
        Order order = findOrder(orderId);
        requireOwner(order);
        if (order.getStatus() != OrderStatus.PLACED && order.getStatus() != OrderStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This order can no longer be cancelled by the customer");
        }
        String reason = request == null ? null : request.reason();
        return changeStatus(order, OrderStatus.CANCELLED, reason, "ORDER_CANCELLED");
    }

    @Transactional
    public OrderResponse cancelAsAdmin(Long orderId, CancelRequest request) {
        requireAdmin();
        Order order = findOrder(orderId);
        String reason = request == null ? null : request.reason();
        return changeStatus(order, OrderStatus.CANCELLED, reason, "ORDER_CANCELLED");
    }

    @Transactional
    public OrderResponse updateStatusAsAdmin(Long orderId, OrderStatusUpdateRequest request) {
        requireAdmin();
        if (request == null || request.status() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order status is required");
        }
        Order order = findOrder(orderId);
        return changeStatus(order, request.status(), request.notes(), "ORDER_STATUS_UPDATED");
    }

    @Transactional
    public OrderResponse confirmPickup(Long orderId) {
        requireAdmin();
        Order order = findOrder(orderId);
        if (order.getStatus() != OrderStatus.READY) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only a READY order can be confirmed for pickup");
        }
        if (order.getPaymentStatus() != PaymentStatus.PAID
            && order.getPaymentStatus() != PaymentStatus.NOT_REQUIRED) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "Pickup can only be confirmed when payment status is PAID or NOT_REQUIRED");
        }
        return changeStatus(order, OrderStatus.PICKED_UP, null, "ORDER_PICKUP_CONFIRMED");
    }

    private List<PricedLine> variantLines(List<CheckoutItemRequest> items) {
        if (items == null || items.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Checkout items are required");
        }

        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (CheckoutItemRequest item : items) {
            if (item == null || item.variantId() == null || item.quantity() == null || item.quantity() < 1) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Every checkout item needs a variant and a positive quantity");
            }
            quantities.merge(item.variantId(), item.quantity(), Integer::sum);
        }

        List<PricedLine> lines = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : quantities.entrySet()) {
            ProductVariant variant = productVariantRepository.findById(entry.getKey())
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found: " + entry.getKey()));
            if (!variant.isActive() || variant.getProduct() == null || !variant.getProduct().isActive()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Product variant is not available: " + entry.getKey());
            }
            if (variant.getPrice() == null || variant.getPrice().signum() < 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Product variant has no valid price: " + entry.getKey());
            }
            lines.add(new PricedLine(
                variant,
                null,
                entry.getValue(),
                variant.getPrice().setScale(2, RoundingMode.HALF_UP),
                variant.getProduct().getName(),
                variant.getName()
            ));
        }
        return lines;
    }

    private List<PricedLine> bookingLines(Long bookingId, Long customerId) {
        CustomCakeBooking booking = customCakeBookingRepository.findById(bookingId)
            .orElseThrow(() -> new ResourceNotFoundException("Custom cake booking not found: " + bookingId));
        if (!booking.getCustomer().getId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this custom cake booking");
        }
        if (booking.getStatus() != BookingStatus.APPROVED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only an approved custom cake booking can be checked out");
        }
        if (booking.getQuotedPrice() == null || booking.getQuotedPrice().signum() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The custom cake booking has no approved quote");
        }
        if (!orderItemRepository.findByBookingId(booking.getId()).isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This custom cake booking has already been checked out");
        }

        return List.of(new PricedLine(
            null,
            booking,
            1,
            booking.getQuotedPrice().setScale(2, RoundingMode.HALF_UP),
            "Custom Cake",
            bookingName(booking)
        ));
    }

    private OrderResponse changeStatus(Order order,
                                       OrderStatus target,
                                       String notes,
                                       String auditAction) {
        OrderStatus from = order.getStatus();
        EnumSet<OrderStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(from, EnumSet.noneOf(OrderStatus.class));
        if (!allowed.contains(target)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "Invalid order status transition: " + from + " -> " + target);
        }
        if (target == OrderStatus.CANCELLED
            && (order.getPaymentStatus() == PaymentStatus.PAID
                || order.getPaymentStatus() == PaymentStatus.REFUNDED)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "Paid orders cannot be cancelled because refunds are not supported");
        }

        order.setStatus(target);
        String detailNotes = optionalValue(notes);
        if (target == OrderStatus.CANCELLED) {
            order.setCancelledAt(LocalDateTime.now());
            order.setCancellationReason(detailNotes);
            inventoryService.restoreForCancelledOrder(order.getId());
        }
        if (target == OrderStatus.PICKED_UP && order.getPickupConfirmedAt() == null) {
            order.setPickupConfirmedAt(LocalDateTime.now());
        }

        User changedBy = userRepository.getReferenceById(SecurityUtil.getCurrentUserId());
        recordHistory(order, from, target, changedBy, detailNotes);
        auditService.record(auditAction, "ORDER", order.getId(), from + " -> " + target);
        return OrderResponse.from(orderRepository.save(order));
    }

    private void recordHistory(Order order,
                               OrderStatus from,
                               OrderStatus to,
                               User changedBy,
                               String notes) {
        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setChangedBy(changedBy);
        history.setNotes(notes);
        orderStatusHistoryRepository.save(history);
    }

    private BigDecimal taxRatePercent() {
        BigDecimal rate = businessSettingRepository.findById(1L)
            .map(BusinessSetting::getTaxRatePercent)
            .orElse(BigDecimal.ZERO);
        if (rate == null || rate.signum() < 0) {
            return BigDecimal.ZERO;
        }
        return rate;
    }

    private String provisionalOrderNumber() {
        return "BS-" + Year.now().getValue() + "-PENDING-"
            + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT);
    }

    private String orderNumber(Long orderId) {
        return String.format(Locale.ROOT, "BS-%d-%06d", Year.now().getValue(), orderId);
    }

    private Order findOrder(Long orderId) {
        return orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
    }

    private void requireOwner(Order order) {
        if (!order.getCustomer().getId().equals(SecurityUtil.getCurrentUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this order");
        }
    }

    private void requireAdmin() {
        if (!SecurityUtil.isAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Administrator access required");
        }
    }

    private String bookingName(CustomCakeBooking booking) {
        String flavour = optionalValue(booking.getFlavour());
        String weight = optionalValue(booking.getWeightLabel());
        if (flavour == null && weight == null) {
            return "Custom Cake";
        }
        return (flavour == null ? "" : flavour) + (weight == null ? "" : " - " + weight);
    }

    private String optionalValue(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private record PricedLine(ProductVariant variant,
                              CustomCakeBooking booking,
                              Integer quantity,
                              BigDecimal unitPrice,
                              String productName,
                              String variantName) {
    }
}
