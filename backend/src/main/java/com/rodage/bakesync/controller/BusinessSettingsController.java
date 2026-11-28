package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.settings.BusinessSettingsRequest;
import com.rodage.bakesync.dto.settings.BusinessSettingsResponse;
import com.rodage.bakesync.service.BusinessSettingsService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class BusinessSettingsController {

    private final BusinessSettingsService businessSettingsService;

    public BusinessSettingsController(BusinessSettingsService businessSettingsService) {
        this.businessSettingsService = businessSettingsService;
    }

    @GetMapping("/api/public/settings")
    public BusinessSettingsResponse getPublicSettings() {
        return businessSettingsService.getPublicSettings();
    }

    @GetMapping("/api/admin/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public BusinessSettingsResponse getAdminSettings() {
        return businessSettingsService.getAdminSettings();
    }

    @PutMapping("/api/admin/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public BusinessSettingsResponse updateSettings(@Valid @RequestBody BusinessSettingsRequest request) {
        return businessSettingsService.update(request);
    }
}
