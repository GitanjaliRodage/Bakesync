package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.Payment;
import com.rodage.bakesync.enums.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByProviderReference(String providerReference);

    List<Payment> findByOrderId(Long orderId);

    Optional<Payment> findByOrderIdAndStatus(Long orderId, PaymentStatus status);

    Optional<Payment> findFirstByOrderIdAndProviderAndStatusOrderByCreatedAtDesc(Long orderId,
                                                                                String provider,
                                                                                PaymentStatus status);

    List<Payment> findByStatus(PaymentStatus status);
}
