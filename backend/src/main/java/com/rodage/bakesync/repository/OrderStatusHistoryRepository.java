package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.OrderStatusHistory;
import com.rodage.bakesync.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

    List<OrderStatusHistory> findByOrderId(Long orderId);

    List<OrderStatusHistory> findByOrderIdOrderByCreatedAtAsc(Long orderId);

    List<OrderStatusHistory> findByToStatus(OrderStatus toStatus);

    List<OrderStatusHistory> findByChangedById(Long changedById);
}
