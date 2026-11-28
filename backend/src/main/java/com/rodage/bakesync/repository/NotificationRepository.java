package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.Notification;
import com.rodage.bakesync.enums.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<Notification> findByCustomerIdOrderByIsReadAscCreatedAtDesc(Long customerId);

    List<Notification> findAllByOrderByCreatedAtDesc();

    List<Notification> findByCustomerIdAndIsReadFalse(Long customerId);

    List<Notification> findByType(NotificationType type);
}
