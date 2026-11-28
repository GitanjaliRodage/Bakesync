package com.rodage.bakesync.dto.settings;

import java.math.BigDecimal;

import com.rodage.bakesync.entity.BusinessSetting;

public record BusinessSettingsResponse(Long id,
                                       String businessName,
                                       String tagline,
                                       String aboutText,
                                       String address,
                                       String contactPhone,
                                       String contactEmail,
                                       String openingHours,
                                       String currencyCode,
                                       String taxLabel,
                                       String taxNumber,
                                       BigDecimal taxRatePercent,
                                       String invoiceFooter,
                                       String facebookUrl,
                                       String instagramUrl,
                                       String youtubeUrl,
                                       Long logoMediaId,
                                       String logoUrl,
                                       Long faviconMediaId,
                                       String faviconUrl) {

    public static BusinessSettingsResponse from(BusinessSetting setting) {
        var logoMedia = setting.getLogoMedia();
        var faviconMedia = setting.getFaviconMedia();
        return new BusinessSettingsResponse(
            setting.getId(),
            setting.getBusinessName(),
            setting.getTagline(),
            setting.getAboutText(),
            setting.getAddress(),
            setting.getContactPhone(),
            setting.getContactEmail(),
            setting.getOpeningHours(),
            setting.getCurrencyCode(),
            setting.getTaxLabel(),
            setting.getTaxNumber(),
            setting.getTaxRatePercent(),
            setting.getInvoiceFooter(),
            setting.getFacebookUrl(),
            setting.getInstagramUrl(),
            setting.getYoutubeUrl(),
            logoMedia == null ? null : logoMedia.getId(),
            logoMedia == null ? null : logoMedia.getPublicUrl(),
            faviconMedia == null ? null : faviconMedia.getId(),
            faviconMedia == null ? null : faviconMedia.getPublicUrl()
        );
    }
}
