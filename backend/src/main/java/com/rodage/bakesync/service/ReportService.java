package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.report.BookingStatusCountResponse;
import com.rodage.bakesync.dto.report.LowStockResponse;
import com.rodage.bakesync.dto.report.OrderStatusCountResponse;
import com.rodage.bakesync.dto.report.ReportBundleResponse;
import com.rodage.bakesync.dto.report.ReportSummaryResponse;
import com.rodage.bakesync.dto.report.SalesPointResponse;
import com.rodage.bakesync.entity.CustomCakeBooking;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int LOW_STOCK_THRESHOLD = 10;
    private static final int SALES_WINDOW_DAYS = 14;

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CustomCakeBookingRepository bookingRepository;
    private final StockBalanceRepository stockBalanceRepository;

    public ReportService(OrderRepository orderRepository,
                         UserRepository userRepository,
                         ProductRepository productRepository,
                         CustomCakeBookingRepository bookingRepository,
                         StockBalanceRepository stockBalanceRepository) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.bookingRepository = bookingRepository;
        this.stockBalanceRepository = stockBalanceRepository;
    }

    public ReportSummaryResponse summary() {
        List<Order> orders = orderRepository.findAll();
        BigDecimal totalRevenue = orders.stream()
                .filter(order -> order.getStatus() != OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paidRevenue = orders.stream()
                .filter(order -> order.getStatus() != OrderStatus.CANCELLED)
                .filter(order -> order.getPaymentStatus() == PaymentStatus.PAID)
                .map(Order::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ReportSummaryResponse(
                orderRepository.count(),
                userRepository.countByRole(Role.CUSTOMER),
                productRepository.count(),
                productRepository.findAllByActiveTrue().size(),
                bookingRepository.countByStatus(BookingStatus.PENDING),
                stockBalanceRepository.countByQuantityOnHandLessThanEqual(LOW_STOCK_THRESHOLD),
                totalRevenue,
                paidRevenue,
                DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(LocalDateTime.now()));
    }

    public List<SalesPointResponse> salesByDay() {
        LocalDate today = LocalDate.now();
        LocalDate from = today.minusDays(SALES_WINDOW_DAYS - 1L);
        Map<LocalDate, List<Order>> byDay = orderRepository.findAll().stream()
                .filter(order -> order.getStatus() != OrderStatus.CANCELLED)
                .filter(order -> order.getCreatedAt() != null)
                .filter(order -> {
                    LocalDate date = order.getCreatedAt().toLocalDate();
                    return !date.isBefore(from) && !date.isAfter(today);
                })
                .collect(Collectors.groupingBy(
                        order -> order.getCreatedAt().toLocalDate(),
                        TreeMap::new,
                        Collectors.toList()));

        return byDay.entrySet().stream()
                .map(entry -> new SalesPointResponse(
                        DateTimeFormatter.ISO_LOCAL_DATE.format(entry.getKey()),
                        entry.getValue().stream()
                                .map(Order::getTotalAmount)
                                .filter(Objects::nonNull)
                                .reduce(BigDecimal.ZERO, BigDecimal::add),
                        entry.getValue().size()))
                .toList();
    }

    public List<OrderStatusCountResponse> ordersByStatus() {
        Map<OrderStatus, Long> counts = orderRepository.findAll().stream()
                .map(Order::getStatus)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(status -> status, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Comparator.comparing(entry -> entry.getKey().name()))
                .map(entry -> new OrderStatusCountResponse(entry.getKey().name(), entry.getValue()))
                .toList();
    }

    public List<BookingStatusCountResponse> bookingsByStatus() {
        Map<BookingStatus, Long> counts = bookingRepository.findAll().stream()
                .map(CustomCakeBooking::getStatus)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(status -> status, Collectors.counting()));
        return counts.entrySet().stream()
                .sorted(Comparator.comparing(entry -> entry.getKey().name()))
                .map(entry -> new BookingStatusCountResponse(entry.getKey().name(), entry.getValue()))
                .toList();
    }

    public List<LowStockResponse> lowStock() {
        return stockBalanceRepository.findByQuantityOnHandLessThanEqualOrderByQuantityOnHandAsc(LOW_STOCK_THRESHOLD)
                .stream()
                .map(this::toLowStockResponse)
                .toList();
    }

    public ReportBundleResponse bundle() {
        return new ReportBundleResponse(
                summary(),
                salesByDay(),
                ordersByStatus(),
                bookingsByStatus(),
                lowStock());
    }

    private LowStockResponse toLowStockResponse(StockBalance balance) {
        ProductVariant variant = balance.getVariant();
        Product product = variant == null ? null : variant.getProduct();
        return new LowStockResponse(
                variant == null ? null : variant.getId(),
                product == null ? null : product.getName(),
                variant == null ? null : variant.getName(),
                balance.getQuantityOnHand(),
                balance.getReservedQuantity());
    }
}
