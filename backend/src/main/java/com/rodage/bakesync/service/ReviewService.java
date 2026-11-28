package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.ReviewRequest;
import com.rodage.bakesync.dto.content.ReviewResponse;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.Review;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.ProductRepository;
import com.rodage.bakesync.repository.ReviewRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public ReviewService(ReviewRepository reviewRepository,
                         ProductRepository productRepository,
                         UserRepository userRepository,
                         AuditService auditService) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional
    public ReviewResponse create(ReviewRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Review details are required");
        }
        String title = requireText(request.title(), "Title is required");
        String comment = requireText(request.comment(), "Comment is required");
        if (request.rating() == null || request.rating() < 1 || request.rating() > 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }

        User customer = SecurityUtil.getCurrentUser(userRepository);
        if (customer.getRole() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only customers can submit reviews");
        }

        Product product = null;
        if (request.productId() != null) {
            product = productRepository.findById(request.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            if (reviewRepository.existsByCustomerIdAndProductId(customer.getId(), request.productId())) {
                throw new ApiException(HttpStatus.CONFLICT, "You have already reviewed this product");
            }
        }

        Review review = new Review();
        review.setCustomer(customer);
        review.setProduct(product);
        review.setTitle(title);
        review.setComment(comment);
        review.setRating(request.rating());
        review.setApproved(false);

        Review saved = reviewRepository.save(review);
        auditService.record("CREATE", "Review", saved.getId(),
                "productId=" + (product == null ? null : product.getId()) + ";rating=" + saved.getRating());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> list(Long productId, Boolean approvedOnly) {
        boolean approved = approvedOnly == null || approvedOnly;
        List<Review> reviews;
        if (approved) {
            reviews = productId == null
                    ? reviewRepository.findAllByApprovedTrueOrderByCreatedAtDesc()
                    : reviewRepository.findByProductIdAndApprovedTrue(productId);
        } else {
            reviews = productId == null
                    ? reviewRepository.findAll()
                    : reviewRepository.findByProductId(productId);
        }
        return reviews.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> adminList() {
        return reviewRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse approve(Long id) {
        Review review = findEntity(id);
        review.setApproved(true);
        Review saved = reviewRepository.save(review);
        auditService.record("APPROVE", "Review", saved.getId(), "approved=true");
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Review review = findEntity(id);
        User current = SecurityUtil.getCurrentUser(userRepository);
        boolean owner = review.getCustomer() != null
                && current.getId().equals(review.getCustomer().getId());
        if (current.getRole() != Role.ADMIN && !owner) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this review");
        }
        reviewRepository.delete(review);
        auditService.record("DELETE", "Review", id, "title=" + review.getTitle());
    }

    private Review findEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Review not found");
        }
        return reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String format(LocalDateTime value) {
        return value == null ? null : value.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }

    private ReviewResponse toResponse(Review review) {
        User customer = review.getCustomer();
        Product product = review.getProduct();
        return new ReviewResponse(
                review.getId(),
                customer == null ? null : customer.getId(),
                customer == null ? null : customer.getFullName(),
                product == null ? null : product.getId(),
                product == null ? null : product.getName(),
                review.getTitle(),
                review.getComment(),
                review.getRating(),
                review.isApproved(),
                format(review.getCreatedAt()));
    }
}
