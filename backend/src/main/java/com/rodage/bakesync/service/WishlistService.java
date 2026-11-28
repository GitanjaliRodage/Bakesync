package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.wishlist.WishlistItemResponse;
import com.rodage.bakesync.dto.wishlist.WishlistResponse;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.entity.Wishlist;
import com.rodage.bakesync.entity.WishlistItem;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.ProductRepository;
import com.rodage.bakesync.repository.ProductVariantRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.repository.WishlistItemRepository;
import com.rodage.bakesync.repository.WishlistRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final UserRepository userRepository;

    public WishlistService(WishlistRepository wishlistRepository,
                           WishlistItemRepository wishlistItemRepository,
                           ProductRepository productRepository,
                           ProductVariantRepository productVariantRepository,
                           UserRepository userRepository) {
        this.wishlistRepository = wishlistRepository;
        this.wishlistItemRepository = wishlistItemRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public WishlistResponse getWishlist() {
        return toResponse(getOrCreateWishlist(currentUser()));
    }

    @Transactional
    public WishlistResponse addItem(Long productId) {
        Long id = Optional.ofNullable(productId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Product id is required"));
        Product product = getActiveProduct(id);
        Wishlist wishlist = getOrCreateWishlist(currentUser());

        wishlistItemRepository.findByWishlistIdAndProductId(wishlist.getId(), id)
            .orElseGet(() -> createWishlistItem(wishlist, product));

        return toResponse(wishlist);
    }

    @Transactional
    public void removeItem(Long productId) {
        Wishlist wishlist = getOrCreateWishlist(currentUser());
        wishlist.getItems().removeIf(item -> productId.equals(
            Optional.ofNullable(item.getProduct()).map(Product::getId).orElse(null)));
    }

    private User currentUser() {
        return SecurityUtil.getCurrentUser(userRepository);
    }

    private Wishlist getOrCreateWishlist(User customer) {
        return wishlistRepository.findByCustomerId(customer.getId())
            .orElseGet(() -> {
                Wishlist wishlist = new Wishlist();
                wishlist.setCustomer(customer);
                return wishlistRepository.save(wishlist);
            });
    }

    private WishlistItem createWishlistItem(Wishlist wishlist, Product product) {
        WishlistItem item = new WishlistItem();
        item.setWishlist(wishlist);
        item.setProduct(product);
        wishlist.getItems().add(item);
        return wishlistItemRepository.saveAndFlush(item);
    }

    private Product getActiveProduct(Long productId) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        if (!product.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product is not available");
        }
        return product;
    }

    private BigDecimal startingPrice(Product product) {
        return productVariantRepository.findAllByProductIdAndActiveTrue(product.getId()).stream()
            .map(ProductVariant::getPrice)
            .filter(Objects::nonNull)
            .min(BigDecimal::compareTo)
            .orElse(BigDecimal.ZERO);
    }

    private WishlistResponse toResponse(Wishlist wishlist) {
        List<WishlistItemResponse> items = wishlist.getItems().stream()
            .filter(Objects::nonNull)
            .map(this::toItemResponse)
            .toList();
        return new WishlistResponse(items, items.size());
    }

    private WishlistItemResponse toItemResponse(WishlistItem item) {
        Optional<Product> product = Optional.ofNullable(item.getProduct());

        return new WishlistItemResponse(
            item.getId(),
            product.map(Product::getId).orElse(null),
            product.map(Product::getName).orElse(null),
            product.map(Product::getSlug).orElse(null),
            product.map(this::startingPrice).orElse(BigDecimal.ZERO),
            product.map(Product::isActive).orElse(false)
        );
    }
}
