package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.ReviewRequest;
import com.rodage.bakesync.dto.content.ReviewResponse;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.Review;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.repository.ProductRepository;
import com.rodage.bakesync.repository.ReviewRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private ReviewService reviewService;

    @Test
    void createCustomerReviewSetsApprovedFalse() {
        User customer = user(1L, Role.CUSTOMER);
        Product product = product(10L, "Sourdough");
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(reviewRepository.existsByCustomerIdAndProductId(1L, 10L)).thenReturn(false);
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> {
            Review review = invocation.getArgument(0);
            review.setId(100L);
            return review;
        });

        ReviewResponse response;
        try (MockedStatic<SecurityUtil> security = mockStatic(SecurityUtil.class)) {
            security.when(() -> SecurityUtil.getCurrentUser(userRepository)).thenReturn(customer);
            response = reviewService.create(new ReviewRequest(10L, "Great loaf", "Fresh and tasty", 5));
        }

        assertFalse(response.approved());
        ArgumentCaptor<Review> reviewCaptor = ArgumentCaptor.forClass(Review.class);
        verify(reviewRepository).save(reviewCaptor.capture());
        assertFalse(reviewCaptor.getValue().isApproved());
        assertEquals(1L, reviewCaptor.getValue().getCustomer().getId());
        assertEquals(10L, reviewCaptor.getValue().getProduct().getId());
        verify(auditService).record("CREATE", "Review", 100L, "productId=10;rating=5");
    }

    @Test
    void listWithApprovedOnlyFalseReturnsApprovedAndPendingReviews() {
        User customer = user(1L, Role.CUSTOMER);
        Product product = product(10L, "Sourdough");
        when(reviewRepository.findAll()).thenReturn(List.of(
                review(1L, customer, product, true),
                review(2L, customer, product, false)));

        List<ReviewResponse> responses = reviewService.list(null, false);

        assertEquals(2, responses.size());
        assertTrue(responses.get(0).approved());
        assertFalse(responses.get(1).approved());
        verify(reviewRepository).findAll();
        verify(reviewRepository, never()).findAllByApprovedTrueOrderByCreatedAtDesc();
    }

    @Test
    void approveSetsApprovedTrue() {
        Review review = review(7L, user(1L, Role.CUSTOMER), product(10L, "Brioche"), false);
        when(reviewRepository.findById(7L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(any(Review.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ReviewResponse response = reviewService.approve(7L);

        assertTrue(response.approved());
        ArgumentCaptor<Review> reviewCaptor = ArgumentCaptor.forClass(Review.class);
        verify(reviewRepository).save(reviewCaptor.capture());
        assertTrue(reviewCaptor.getValue().isApproved());
        verify(auditService).record("APPROVE", "Review", 7L, "approved=true");
    }

    @Test
    void adminCanDeleteReviewOwnedByAnotherCustomer() {
        Review review = review(8L, user(2L, Role.CUSTOMER), product(11L, "Croissant"), true);
        when(reviewRepository.findById(8L)).thenReturn(Optional.of(review));

        try (MockedStatic<SecurityUtil> security = mockStatic(SecurityUtil.class)) {
            security.when(() -> SecurityUtil.getCurrentUser(userRepository)).thenReturn(user(1L, Role.ADMIN));
            reviewService.delete(8L);
        }

        verify(reviewRepository).delete(review);
        verify(auditService).record("DELETE", "Review", 8L, "title=Great loaf");
    }

    @Test
    void customerCannotDeleteReviewOwnedByAnotherCustomer() {
        Review review = review(9L, user(2L, Role.CUSTOMER), product(12L, "Muffin"), true);
        when(reviewRepository.findById(9L)).thenReturn(Optional.of(review));

        try (MockedStatic<SecurityUtil> security = mockStatic(SecurityUtil.class)) {
            security.when(() -> SecurityUtil.getCurrentUser(userRepository)).thenReturn(user(3L, Role.CUSTOMER));
            org.junit.jupiter.api.Assertions.assertThrows(
                    com.rodage.bakesync.exception.ApiException.class,
                    () -> reviewService.delete(9L));
        }

        verify(reviewRepository, never()).delete(review);
    }

    private User user(Long id, Role role) {
        User user = new User();
        user.setId(id);
        user.setFullName("Customer " + id);
        user.setEmail("user" + id + "@example.com");
        user.setRole(role);
        user.setActive(true);
        return user;
    }

    private Product product(Long id, String name) {
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        return product;
    }

    private Review review(Long id, User customer, Product product, boolean approved) {
        Review review = new Review();
        review.setId(id);
        review.setCustomer(customer);
        review.setProduct(product);
        review.setTitle("Great loaf");
        review.setComment("Fresh and tasty");
        review.setRating(5);
        review.setApproved(approved);
        return review;
    }
}
