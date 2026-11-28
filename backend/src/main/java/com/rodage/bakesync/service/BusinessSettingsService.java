package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.settings.BusinessSettingsRequest;
import com.rodage.bakesync.dto.settings.BusinessSettingsResponse;
import com.rodage.bakesync.entity.BusinessSetting;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BusinessSettingRepository;
import com.rodage.bakesync.repository.MediaAssetRepository;
import java.math.BigDecimal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BusinessSettingsService {

    private static final String DEFAULT_BUSINESS_NAME = "The Rodage's Golden Bakery";
    private static final String DEFAULT_CURRENCY_CODE = "USD";
    private static final BigDecimal DEFAULT_TAX_RATE_PERCENT = BigDecimal.ZERO;

    private final BusinessSettingRepository repository;
    private final MediaAssetRepository mediaAssetRepository;

    public BusinessSettingsService(BusinessSettingRepository repository, MediaAssetRepository mediaAssetRepository) {
        this.repository = repository;
        this.mediaAssetRepository = mediaAssetRepository;
    }

    @Transactional
    public BusinessSettingsResponse getPublicSettings() {
        return BusinessSettingsResponse.from(getOrCreateSingleton());
    }

    @Transactional
    public BusinessSettingsResponse getAdminSettings() {
        return BusinessSettingsResponse.from(getOrCreateSingleton());
    }

    @Transactional
    public BusinessSettingsResponse update(BusinessSettingsRequest request) {
        BusinessSetting setting = getOrCreateSingleton();

        setting.setBusinessName(request.businessName().trim());
        setting.setTagline(trimToNull(request.tagline()));
        setting.setAboutText(trimToNull(request.aboutText()));
        setting.setAddress(trimToNull(request.address()));
        setting.setContactPhone(trimToNull(request.contactPhone()));
        setting.setContactEmail(trimToNull(request.contactEmail()));
        setting.setOpeningHours(trimToNull(request.openingHours()));
        setting.setCurrencyCode(defaultIfBlank(request.currencyCode(), defaultIfBlank(setting.getCurrencyCode(), DEFAULT_CURRENCY_CODE)));
        setting.setTaxLabel(trimToNull(request.taxLabel()));
        setting.setTaxNumber(trimToNull(request.taxNumber()));
        setting.setTaxRatePercent(request.taxRatePercent() == null ? defaultTaxRate(setting.getTaxRatePercent()) : request.taxRatePercent());
        setting.setInvoiceFooter(trimToNull(request.invoiceFooter()));
        setting.setFacebookUrl(trimToNull(request.facebookUrl()));
        setting.setInstagramUrl(trimToNull(request.instagramUrl()));
        setting.setYoutubeUrl(trimToNull(request.youtubeUrl()));
        if (request.logoMediaId() != null) {
            setting.setLogoMedia(getMedia(request.logoMediaId()));
        }
        if (request.faviconMediaId() != null) {
            setting.setFaviconMedia(getMedia(request.faviconMediaId()));
        }

        return BusinessSettingsResponse.from(repository.save(setting));
    }

    private BusinessSetting getOrCreateSingleton() {
        return repository.findAll().stream().findFirst().orElseGet(() -> {
            BusinessSetting setting = new BusinessSetting();
            setting.setId(1L);
            setting.setBusinessName(DEFAULT_BUSINESS_NAME);
            setting.setCurrencyCode(DEFAULT_CURRENCY_CODE);
            setting.setTaxRatePercent(DEFAULT_TAX_RATE_PERCENT);
            return repository.save(setting);
        });
    }

    private MediaAsset getMedia(Long id) {
        return mediaAssetRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Media not found"));
    }

    private String defaultIfBlank(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private BigDecimal defaultTaxRate(BigDecimal value) {
        return value == null ? DEFAULT_TAX_RATE_PERCENT : value;
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
