package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.content.BannerRequest;
import com.rodage.bakesync.dto.content.BannerResponse;
import com.rodage.bakesync.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    @GetMapping("/banners")
    public ResponseEntity<List<BannerResponse>> listPublic() {
        return ResponseEntity.ok(bannerService.listPublic());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/banners")
    public ResponseEntity<List<BannerResponse>> listAdmin() {
        return ResponseEntity.ok(bannerService.listAdmin());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/banners")
    public ResponseEntity<BannerResponse> create(@Valid @RequestBody BannerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bannerService.create(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/banners/{id}")
    public ResponseEntity<BannerResponse> update(@PathVariable Long id,
                                                 @Valid @RequestBody BannerRequest request) {
        return ResponseEntity.ok(bannerService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/banners/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        bannerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
