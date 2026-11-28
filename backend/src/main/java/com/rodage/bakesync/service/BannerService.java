package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.BannerRequest;
import com.rodage.bakesync.dto.content.BannerResponse;
import com.rodage.bakesync.entity.Banner;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.BannerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class BannerService {

    private final BannerRepository bannerRepository;
    private final MediaService mediaService;
    private final AuditService auditService;

    public BannerService(BannerRepository bannerRepository,
                         MediaService mediaService,
                         AuditService auditService) {
        this.bannerRepository = bannerRepository;
        this.mediaService = mediaService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<BannerResponse> listPublic() {
        return bannerRepository.findAllByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BannerResponse> listAdmin() {
        return sortedByDisplayOrder(bannerRepository.findAll()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BannerResponse create(BannerRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Banner details are required");
        }
        Banner banner = new Banner();
        applyRequest(banner, request);
        Banner saved = bannerRepository.save(banner);
        auditService.record("CREATE", "Banner", saved.getId(),
                "mediaId=" + request.mediaId() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public BannerResponse update(Long id, BannerRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Banner details are required");
        }
        Banner banner = findEntity(id);
        applyRequest(banner, request);
        Banner saved = bannerRepository.save(banner);
        auditService.record("UPDATE", "Banner", saved.getId(),
                "mediaId=" + request.mediaId() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public BannerResponse toggle(Long id) {
        Banner banner = findEntity(id);
        banner.setActive(!banner.isActive());
        Banner saved = bannerRepository.save(banner);
        auditService.record("TOGGLE", "Banner", saved.getId(), "active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Banner banner = findEntity(id);
        bannerRepository.delete(banner);
        auditService.record("DELETE", "Banner", id, "title=" + banner.getTitle());
    }

    private Banner findEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Banner not found");
        }
        return bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Banner not found"));
    }

    private void applyRequest(Banner banner, BannerRequest request) {
        banner.setTitle(requireText(request.title(), "Title is required"));
        banner.setSubtitle(trimToNull(request.subtitle()));
        banner.setCtaLabel(trimToNull(request.ctaLabel()));
        banner.setCtaLink(trimToNull(request.ctaLink()));
        banner.setMedia(request.mediaId() == null ? null : mediaService.getEntity(request.mediaId()));
        banner.setActive(request.active());
        banner.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
    }

    private String requireText(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private List<Banner> sortedByDisplayOrder(List<Banner> banners) {
        List<Banner> sorted = new ArrayList<>(banners);
        Comparator<Integer> displayOrder = Comparator.nullsLast(Comparator.<Integer>naturalOrder());
        Comparator<Long> idOrder = Comparator.nullsLast(Comparator.<Long>naturalOrder());
        sorted.sort(Comparator.comparing(Banner::getDisplayOrder, displayOrder)
                .thenComparing(Banner::getId, idOrder));
        return sorted;
    }

    private BannerResponse toResponse(Banner banner) {
        MediaAsset media = banner.getMedia();
        return new BannerResponse(
                banner.getId(),
                banner.getTitle(),
                banner.getSubtitle(),
                banner.getCtaLabel(),
                banner.getCtaLink(),
                media == null ? null : media.getId(),
                media == null ? null : media.getPublicUrl(),
                banner.isActive(),
                banner.getDisplayOrder());
    }
}
