package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.cart.CartItemRequest;
import com.rodage.bakesync.dto.cart.CartItemResponse;
import com.rodage.bakesync.dto.cart.CartResponse;
import com.rodage.bakesync.entity.Cart;
import com.rodage.bakesync.entity.CartItem;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.entity.StockBalance;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.CartItemRepository;
import com.rodage.bakesync.repository.CartRepository;
import com.rodage.bakesync.repository.ProductVariantRepository;
import com.rodage.bakesync.repository.StockBalanceRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class CartService {

    private static final int MAX_QUANTITY = 99;

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository productVariantRepository;
    private final StockBalanceRepository stockBalanceRepository;
    private final UserRepository userRepository;

    public CartService(CartRepository cartRepository,
                       CartItemRepository cartItemRepository,
                       ProductVariantRepository productVariantRepository,
                       StockBalanceRepository stockBalanceRepository,
                       UserRepository userRepository) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productVariantRepository = productVariantRepository;
        this.stockBalanceRepository = stockBalanceRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CartResponse getCart() {
        return toResponse(getOrCreateCart(currentUser()));
    }

    @Transactional
    public CartResponse addItem(CartItemRequest request) {
        Long variantId = Optional.ofNullable(request.variantId())
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Variant id is required"));
        int requestedQuantity = requirePositiveQuantity(request.quantity());
        ProductVariant variant = getAvailableVariant(variantId);
        Cart cart = getOrCreateCart(currentUser());

        Optional<CartItem> existingItem = cartItemRepository.findByCartIdAndVariantId(cart.getId(), variantId);
        int existingQuantity = existingItem.map(CartItem::getQuantity).orElse(0);
        int quantity = limitToAvailableStock(variantId, capQuantity((long) existingQuantity + requestedQuantity));
        CartItem item = existingItem.orElseGet(() -> createCartItem(cart, variant, quantity));
        item.setQuantity(quantity);

        return toResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Long variantId, Integer quantity) {
        int requestedQuantity = capQuantity(requirePositiveQuantity(quantity));
        ProductVariant variant = getAvailableVariant(variantId);
        Cart cart = getOrCreateCart(currentUser());

        int finalQuantity = limitToAvailableStock(variantId, requestedQuantity);
        Optional<CartItem> existingItem = cartItemRepository.findByCartIdAndVariantId(cart.getId(), variantId);
        CartItem item = existingItem.orElseGet(() -> createCartItem(cart, variant, finalQuantity));
        item.setVariant(variant);
        item.setQuantity(finalQuantity);

        return toResponse(cart);
    }

    @Transactional
    public void removeItem(Long variantId) {
        Cart cart = getOrCreateCart(currentUser());
        cart.getItems().removeIf(item -> variantId.equals(
            Optional.ofNullable(item.getVariant()).map(ProductVariant::getId).orElse(null)));
    }

    @Transactional
    public void clearCart() {
        Cart cart = getOrCreateCart(currentUser());
        cart.getItems().clear();
    }

    private User currentUser() {
        return SecurityUtil.getCurrentUser(userRepository);
    }

    private Cart getOrCreateCart(User customer) {
        return cartRepository.findByCustomerId(customer.getId())
            .orElseGet(() -> {
                Cart cart = new Cart();
                cart.setCustomer(customer);
                return cartRepository.save(cart);
            });
    }

    private CartItem createCartItem(Cart cart, ProductVariant variant, int quantity) {
        CartItem item = new CartItem();
        item.setCart(cart);
        item.setVariant(variant);
        item.setQuantity(quantity);
        cart.getItems().add(item);
        return cartItemRepository.saveAndFlush(item);
    }

    private ProductVariant getAvailableVariant(Long variantId) {
        ProductVariant variant = productVariantRepository.findById(variantId)
            .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));
        boolean productActive = Optional.ofNullable(variant.getProduct())
            .map(Product::isActive)
            .orElse(false);
        if (!variant.isActive() || !productActive) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product variant is not available");
        }
        return variant;
    }

    private int requirePositiveQuantity(Integer quantity) {
        int value = Optional.ofNullable(quantity)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Quantity is required"));
        if (value < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quantity must be at least 1");
        }
        return value;
    }

    private int capQuantity(long quantity) {
        return (int) Math.min(MAX_QUANTITY, Math.max(0L, quantity));
    }

    private int limitToAvailableStock(Long variantId, int quantity) {
        stockBalanceRepository.findByVariantId(variantId).ifPresent(balance -> {
            int available = Optional.ofNullable(balance.getQuantityOnHand()).orElse(0)
                - Optional.ofNullable(balance.getReservedQuantity()).orElse(0);
            if (quantity > Math.max(available, 0)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Requested quantity exceeds available stock");
            }
        });
        return quantity;
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream()
            .filter(Objects::nonNull)
            .map(this::toItemResponse)
            .toList();
        BigDecimal subtotal = items.stream()
            .map(CartItemResponse::lineTotal)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponse(items, items.size(), subtotal);
    }

    private CartItemResponse toItemResponse(CartItem item) {
        ProductVariant variant = Optional.ofNullable(item.getVariant())
            .orElseThrow(() -> new ResourceNotFoundException("Cart item variant not found"));
        Optional<Product> product = Optional.ofNullable(variant.getProduct());
        BigDecimal unitPrice = Optional.ofNullable(variant.getPrice()).orElse(BigDecimal.ZERO);
        int quantity = Optional.ofNullable(item.getQuantity()).orElse(0);
        boolean active = variant.isActive() && product.map(Product::isActive).orElse(false);

        return new CartItemResponse(
            item.getId(),
            variant.getId(),
            product.map(Product::getName).orElse(null),
            variant.getName(),
            variant.getSku(),
            unitPrice,
            quantity,
            unitPrice.multiply(BigDecimal.valueOf(quantity)),
            active
        );
    }
}
