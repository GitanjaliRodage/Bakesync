package com.rodage.bakesync.entity;

import com.rodage.bakesync.enums.BookingStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "custom_cake_bookings")
@Getter
@Setter
@NoArgsConstructor
public class CustomCakeBooking extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @Column(name = "flavour", nullable = false)
    private String flavour;

    @Column(name = "weight_label", nullable = false)
    private String weightLabel;

    @Column(name = "shape_design")
    private String shapeDesign;

    @Column(name = "theme")
    private String theme;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reference_media_id")
    private MediaAsset referenceMedia;

    @Column(name = "custom_message", columnDefinition = "text")
    private String customMessage;

    @Column(name = "pickup_date", nullable = false)
    private LocalDate pickupDate;

    @Column(name = "pickup_time")
    private LocalTime pickupTime;

    @Column(name = "special_instructions", columnDefinition = "text")
    private String specialInstructions;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private BookingStatus status;

    @Column(name = "quoted_price")
    private BigDecimal quotedPrice;

    @Column(name = "admin_notes", columnDefinition = "text")
    private String adminNotes;
}
