package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.wishlist.WishlistItemRequest;
import com.rodage.bakesync.dto.wishlist.WishlistResponse;
import com.rodage.bakesync.service.WishlistService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/wishlist")
@PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public WishlistResponse getWishlist() {
        return wishlistService.getWishlist();
    }

    @PostMapping("/items")
    public WishlistResponse addItem(@Valid @RequestBody WishlistItemRequest request) {
        return wishlistService.addItem(request.productId());
    }

    @DeleteMapping("/items/{productId}")
    public ResponseEntity<Void> removeItem(@PathVariable("productId") Long productId) {
        wishlistService.removeItem(productId);
        return ResponseEntity.noContent().build();
    }
}
