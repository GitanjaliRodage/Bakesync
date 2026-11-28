package com.rodage.bakesync.repository;

import com.rodage.bakesync.entity.CustomCakeBooking;
import com.rodage.bakesync.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CustomCakeBookingRepository extends JpaRepository<CustomCakeBooking, Long> {

    List<CustomCakeBooking> findByCustomerId(Long customerId);

    List<CustomCakeBooking> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<CustomCakeBooking> findByStatus(BookingStatus status);

    long countByStatus(BookingStatus status);

    List<CustomCakeBooking> findByStatusOrderByCreatedAtDesc(BookingStatus status);

    List<CustomCakeBooking> findAllByOrderByCreatedAtDesc();
}
