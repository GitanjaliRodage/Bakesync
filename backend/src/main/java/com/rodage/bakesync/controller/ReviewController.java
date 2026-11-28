package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.content.ReviewRequest;
import com.rodage.bakesync.dto.content.ReviewResponse;
import com.rodage.bakesync.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/reviews")
    public ResponseEntity<ReviewResponse> create(@Valid @RequestBody ReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewService.create(request));
    }

    @GetMapping("/reviews")
    public ResponseEntity<List<ReviewResponse>> list(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Boolean approvedOnly) {
        return ResponseEntity.ok(reviewService.list(productId, approvedOnly));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/reviews")
    public ResponseEntity<List<ReviewResponse>> adminList() {
        return ResponseEntity.ok(reviewService.adminList());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/reviews/{id}/approve")
    public ResponseEntity<ReviewResponse> approve(@PathVariable Long id) {
        return ResponseEntity.ok(reviewService.approve(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/reviews/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        reviewService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
