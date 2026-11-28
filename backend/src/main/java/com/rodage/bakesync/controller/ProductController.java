package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.common.PagedResponse;
import com.rodage.bakesync.dto.product.ProductImageRequest;
import com.rodage.bakesync.dto.product.ProductImageResponse;
import com.rodage.bakesync.dto.product.ProductRequest;
import com.rodage.bakesync.dto.product.ProductResponse;
import com.rodage.bakesync.dto.product.ProductVariantRequest;
import com.rodage.bakesync.dto.product.ProductVariantResponse;
import com.rodage.bakesync.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/products")
    public ResponseEntity<PagedResponse<ProductResponse>> list(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Boolean activeOnly,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean bestSeller,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String direction,
            @RequestParam(required = false) String sortDir,
            @RequestParam(required = false) String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Boolean activeFilter = activeOnly != null ? activeOnly : active;
        if (activeFilter == null) {
            activeFilter = true;
        }
        return ResponseEntity.ok(productService.list(
                categoryId,
                search != null ? search : q,
                activeFilter,
                featured,
                bestSeller,
                resolveSort(sortBy, sort),
                resolveDirection(direction, sortDir, dir),
                page,
                size));
    }

    @GetMapping("/products/featured")
    public ResponseEntity<PagedResponse<ProductResponse>> featured(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String direction,
            @RequestParam(required = false) String sortDir,
            @RequestParam(required = false) String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(productService.featured(
                search != null ? search : q,
                resolveSort(sortBy, sort),
                resolveDirection(direction, sortDir, dir),
                page,
                size));
    }

    @GetMapping("/products/best-sellers")
    public ResponseEntity<PagedResponse<ProductResponse>> bestSellers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String direction,
            @RequestParam(required = false) String sortDir,
            @RequestParam(required = false) String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(productService.bestSellers(
                search != null ? search : q,
                resolveSort(sortBy, sort),
                resolveDirection(direction, sortDir, dir),
                page,
                size));
    }

    @GetMapping("/products/slug/{slug}")
    public ResponseEntity<ProductResponse> getBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(productService.getBySlug(slug));
    }

    @GetMapping("/products/{id}")
    public ResponseEntity<ProductResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(productService.get(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/products/{id}")
    public ResponseEntity<ProductResponse> adminGet(@PathVariable Long id) {
        return ResponseEntity.ok(productService.get(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/products/slug/{slug}")
    public ResponseEntity<ProductResponse> adminGetBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(productService.getBySlug(slug));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/products")
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/products/{id}")
    public ResponseEntity<ProductResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/products/{id}/activate")
    public ResponseEntity<ProductResponse> activate(@PathVariable Long id) {
        return ResponseEntity.ok(productService.activate(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/products/{id}/deactivate")
    public ResponseEntity<ProductResponse> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(productService.deactivate(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/products/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/products/{productId}/variants")
    public ResponseEntity<ProductVariantResponse> addVariant(@PathVariable Long productId,
                                                             @Valid @RequestBody ProductVariantRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.addVariant(productId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/variants/{variantId}")
    public ResponseEntity<ProductVariantResponse> updateVariant(@PathVariable Long variantId,
                                                                @Valid @RequestBody ProductVariantRequest request) {
        return ResponseEntity.ok(productService.updateVariant(variantId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/variants/{variantId}/activate")
    public ResponseEntity<ProductVariantResponse> activateVariant(@PathVariable Long variantId) {
        return ResponseEntity.ok(productService.activateVariant(variantId));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/variants/{variantId}/deactivate")
    public ResponseEntity<ProductVariantResponse> deactivateVariant(@PathVariable Long variantId) {
        return ResponseEntity.ok(productService.deactivateVariant(variantId));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/variants/{variantId}")
    public ResponseEntity<Void> deleteVariant(@PathVariable Long variantId) {
        productService.deleteVariant(variantId);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/products/{productId}/images")
    public ResponseEntity<ProductImageResponse> addImage(@PathVariable Long productId,
                                                         @Valid @RequestBody ProductImageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.addImage(productId, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/product-images/{id}")
    public ResponseEntity<ProductImageResponse> updateImage(@PathVariable Long id,
                                                            @Valid @RequestBody ProductImageRequest request) {
        return ResponseEntity.ok(productService.updateImage(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/product-images/{id}/primary")
    public ResponseEntity<ProductImageResponse> setPrimaryImage(@PathVariable Long id) {
        return ResponseEntity.ok(productService.setPrimaryImage(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/product-images/{id}")
    public ResponseEntity<Void> removeImage(@PathVariable Long id) {
        productService.removeImage(id);
        return ResponseEntity.noContent().build();
    }

    private String resolveSort(String sortBy, String sort) {
        return sortBy != null && !sortBy.isBlank() ? sortBy : sort;
    }

    private String resolveDirection(String direction, String sortDir, String dir) {
        if (direction != null && !direction.isBlank()) {
            return direction;
        }
        if (sortDir != null && !sortDir.isBlank()) {
            return sortDir;
        }
        return dir;
    }
}
