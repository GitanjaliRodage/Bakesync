package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.Order;
import com.rodage.bakesync.enums.OrderStatus;
import com.rodage.bakesync.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderNumber(String orderNumber);

    boolean existsByOrderNumber(String orderNumber);

    List<Order> findByCustomerId(Long customerId);

    List<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<Order> findByStatus(OrderStatus status);

    List<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status);

    List<Order> findByPaymentStatus(PaymentStatus status);

    List<Order> findAllByOrderByCreatedAtDesc();
}
