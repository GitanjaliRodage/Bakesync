package com.rodage.bakesync.dto.settings;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BusinessSettingsRequest(@NotBlank @Size(max = 200) String businessName,
                                      @Size(max = 300) String tagline,
                                      @Size(max = 5000) String aboutText,
                                      @Size(max = 500) String address,
                                      @Size(max = 50) String contactPhone,
                                      @Email @Size(max = 255) String contactEmail,
                                      @Size(max = 2000) String openingHours,
                                      @Size(min = 3, max = 3) String currencyCode,
                                      @Size(max = 100) String taxLabel,
                                      @Size(max = 100) String taxNumber,
                                      @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal taxRatePercent,
                                      @Size(max = 2000) String invoiceFooter,
                                      @Size(max = 500) String facebookUrl,
                                      @Size(max = 500) String instagramUrl,
                                      @Size(max = 500) String youtubeUrl,
                                      Long logoMediaId,
                                      Long faviconMediaId) {
}
