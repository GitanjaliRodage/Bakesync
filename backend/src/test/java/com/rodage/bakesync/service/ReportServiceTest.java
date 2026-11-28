package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.report.LowStockResponse;
import com.rodage.bakesync.dto.report.ReportSummaryResponse;
import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.entity.Product;
import com.rodage.bakesync.entity.ProductVariant;
import com.rodage.bakesync.entity.StockBalance;
import com.rodage.bakesync.enums.BookingStatus;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.enums.PaymentStatus;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.repository.CustomCakeBookingRepository;
import com.rodage.bakesync.repository.OrderRepository;
import com.rodage.bakesync.repository.ProductRepository;
import com.rodage.bakesync.repository.StockBalanceRepository;
import com.rodage.bakesync.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CustomCakeBookingRepository bookingRepository;

    @Mock
    private StockBalanceRepository stockBalanceRepository;

    @InjectMocks
    private ReportService reportService;

    @Test
    void summaryComputesCountsAndRevenueFromRepositories() {
        when(orderRepository.findAll()).thenReturn(List.of(
                order(OrderStatus.PICKED_UP, PaymentStatus.PAID, "25.00"),
                order(OrderStatus.PLACED, PaymentStatus.PENDING, "10.00"),
                order(OrderStatus.CANCELLED, PaymentStatus.PAID, "100.00")));
        when(orderRepository.count()).thenReturn(3L);
        when(userRepository.countByRole(Role.CUSTOMER)).thenReturn(4L);
        when(productRepository.count()).thenReturn(5L);
        when(productRepository.findAllByActiveTrue()).thenReturn(List.of(
                product(1L, "Brioche"), product(2L, "Croissant"), product(3L, "Sourdough")));
        when(bookingRepository.countByStatus(BookingStatus.PENDING)).thenReturn(2L);
        when(stockBalanceRepository.countByQuantityOnHandLessThanEqual(10)).thenReturn(1L);

        ReportSummaryResponse summary = reportService.summary();

        assertAll(
                () -> assertEquals(3L, summary.totalOrders()),
                () -> assertEquals(4L, summary.totalCustomers()),
                () -> assertEquals(5L, summary.totalProducts()),
                () -> assertEquals(3L, summary.activeProducts()),
                () -> assertEquals(2L, summary.pendingBookings()),
                () -> assertEquals(1L, summary.lowStockVariants()),
                () -> assertEquals(new BigDecimal("35.00"), summary.totalRevenue()),
                () -> assertEquals(new BigDecimal("25.00"), summary.paidRevenue()),
                () -> assertNotNull(summary.generatedAt()));
    }

    @Test
    void lowStockUsesConfiguredThresholdOfTen() {
        Product product = product(1L, "Sourdough");
        ProductVariant variant = new ProductVariant();
        variant.setId(20L);
        variant.setProduct(product);
        variant.setName("Large loaf");
        StockBalance balance = new StockBalance();
        balance.setVariant(variant);
        balance.setQuantityOnHand(8);
        balance.setReservedQuantity(2);
        when(stockBalanceRepository.findByQuantityOnHandLessThanEqualOrderByQuantityOnHandAsc(10))
                .thenReturn(List.of(balance));

        List<LowStockResponse> lowStock = reportService.lowStock();

        assertEquals(1, lowStock.size());
        assertEquals(20L, lowStock.get(0).variantId());
        assertEquals("Sourdough", lowStock.get(0).productName());
        assertEquals("Large loaf", lowStock.get(0).variantName());
        assertEquals(8, lowStock.get(0).quantityOnHand());
        assertEquals(2, lowStock.get(0).reservedQuantity());
        verify(stockBalanceRepository).findByQuantityOnHandLessThanEqualOrderByQuantityOnHandAsc(10);
    }

    private Order order(OrderStatus status, PaymentStatus paymentStatus, String total) {
        Order order = new Order();
        order.setStatus(status);
        order.setPaymentStatus(paymentStatus);
        order.setTotalAmount(new BigDecimal(total));
        return order;
    }

    private Product product(Long id, String name) {
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        return product;
    }
}
