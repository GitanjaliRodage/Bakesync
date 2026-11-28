package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.order.CancelRequest;
import com.rodage.bakesync.dto.order.CheckoutRequest;
import com.rodage.bakesync.dto.order.OrderResponse;
import com.rodage.bakesync.dto.order.OrderStatusHistoryResponse;
import com.rodage.bakesync.dto.order.OrderStatusUpdateRequest;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.service.OrderService;
import com.rodage.bakesync.util.SecurityUtil;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/api/orders/checkout")
    public OrderResponse checkout(@Valid @RequestBody CheckoutRequest request) {
        return orderService.checkout(request);
    }

    @GetMapping("/api/orders/my")
    public List<OrderResponse> getMyOrders() {
        return orderService.getMyOrders();
    }

    @GetMapping("/api/orders/{id}")
    public OrderResponse getMyOrder(@PathVariable Long id) {
        return orderService.getMyOrder(id);
    }

    @GetMapping("/api/orders/{id}/history")
    public List<OrderStatusHistoryResponse> getOrderHistory(@PathVariable Long id) {
        return orderService.getOrderHistory(id);
    }

    @PostMapping("/api/orders/{id}/cancel")
    public OrderResponse cancel(@PathVariable Long id, @Valid @RequestBody CancelRequest request) {
        if (SecurityUtil.isAdmin()) {
            return orderService.cancelAsAdmin(id, request);
        }
        return orderService.cancelAsCustomer(id, request);
    }

    @GetMapping("/api/admin/orders")
    @PreAuthorize("hasRole('ADMIN')")
    public List<OrderResponse> getAdminOrders(@RequestParam(required = false) OrderStatus status) {
        return orderService.getAdminOrders(status);
    }

    @GetMapping("/api/admin/orders/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse getAdminOrder(@PathVariable Long id) {
        return orderService.getAdminOrder(id);
    }

    @PatchMapping("/api/admin/orders/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse updateStatus(@PathVariable Long id,
                                      @Valid @RequestBody OrderStatusUpdateRequest request) {
        return orderService.updateStatusAsAdmin(id, request);
    }

    @PostMapping("/api/admin/orders/{id}/confirm-pickup")
    @PreAuthorize("hasRole('ADMIN')")
    public OrderResponse confirmPickup(@PathVariable Long id) {
        return orderService.confirmPickup(id);
    }
}
