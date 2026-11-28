package com.rodage.bakesync.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "business_settings")
@Getter
@Setter
@NoArgsConstructor
public class BusinessSetting {

    @Id
    @Column(name = "id", nullable = false)
    private Long id;

    @Column(name = "business_name")
    private String businessName;

    @Column(name = "tagline")
    private String tagline;

    @Column(name = "about_text", columnDefinition = "text")
    private String aboutText;

    @Column(name = "address", columnDefinition = "text")
    private String address;

    @Column(name = "contact_phone")
    private String contactPhone;

    @Column(name = "contact_email")
    private String contactEmail;

    @Column(name = "opening_hours")
    private String openingHours;

    @Column(name = "currency_code")
    private String currencyCode;

    @Column(name = "tax_label")
    private String taxLabel;

    @Column(name = "tax_number")
    private String taxNumber;

    @Column(name = "tax_rate_percent")
    private BigDecimal taxRatePercent;

    @Column(name = "invoice_footer", columnDefinition = "text")
    private String invoiceFooter;

    @Column(name = "facebook_url")
    private String facebookUrl;

    @Column(name = "instagram_url")
    private String instagramUrl;

    @Column(name = "youtube_url")
    private String youtubeUrl;

    @jakarta.persistence.ManyToOne(fetch = jakarta.persistence.FetchType.LAZY)
    @jakarta.persistence.JoinColumn(name = "logo_media_id")
    private com.rodage.bakesync.entity.MediaAsset logoMedia;

    @jakarta.persistence.ManyToOne(fetch = jakarta.persistence.FetchType.LAZY)
    @jakarta.persistence.JoinColumn(name = "favicon_media_id")
    private com.rodage.bakesync.entity.MediaAsset faviconMedia;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
