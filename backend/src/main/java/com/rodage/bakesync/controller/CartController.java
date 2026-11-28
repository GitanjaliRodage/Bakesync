package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.cart.CartItemRequest;
import com.rodage.bakesync.dto.cart.CartResponse;
import com.rodage.bakesync.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
@PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartResponse getCart() {
        return cartService.getCart();
    }

    @PostMapping("/items")
    public CartResponse addItem(@Valid @RequestBody CartItemRequest request) {
        return cartService.addItem(request);
    }

    @PutMapping("/items/{variantId}")
    public CartResponse updateItem(@PathVariable("variantId") Long variantId,
                                   @RequestBody(required = false) CartItemRequest request,
                                   @RequestParam(name = "quantity", required = false) Integer quantity) {
        Integer requestedQuantity = request != null && request.quantity() != null ? request.quantity() : quantity;
        return cartService.updateItem(variantId, requestedQuantity);
    }

    @DeleteMapping("/items/{variantId}")
    public ResponseEntity<Void> removeItem(@PathVariable("variantId") Long variantId) {
        cartService.removeItem(variantId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> clearCart() {
        cartService.clearCart();
        return ResponseEntity.noContent().build();
    }
}
