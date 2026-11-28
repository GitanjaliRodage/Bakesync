package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.content.GalleryRequest;
import com.rodage.bakesync.dto.content.GalleryResponse;
import com.rodage.bakesync.entity.GalleryImage;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.GalleryImageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class GalleryService {

    private final GalleryImageRepository galleryImageRepository;
    private final MediaService mediaService;
    private final AuditService auditService;

    public GalleryService(GalleryImageRepository galleryImageRepository,
                          MediaService mediaService,
                          AuditService auditService) {
        this.galleryImageRepository = galleryImageRepository;
        this.mediaService = mediaService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<GalleryResponse> listPublic() {
        return galleryImageRepository.findAllByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<GalleryResponse> listAdmin() {
        return sortedByDisplayOrder(galleryImageRepository.findAll()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public GalleryResponse create(GalleryRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Gallery details are required");
        }
        GalleryImage image = new GalleryImage();
        applyRequest(image, request);
        GalleryImage saved = galleryImageRepository.save(image);
        auditService.record("CREATE", "GalleryImage", saved.getId(),
                "mediaId=" + request.mediaId() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public GalleryResponse update(Long id, GalleryRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Gallery details are required");
        }
        GalleryImage image = findEntity(id);
        applyRequest(image, request);
        GalleryImage saved = galleryImageRepository.save(image);
        auditService.record("UPDATE", "GalleryImage", saved.getId(),
                "mediaId=" + request.mediaId() + ";active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public GalleryResponse toggle(Long id) {
        GalleryImage image = findEntity(id);
        image.setActive(!image.isActive());
        GalleryImage saved = galleryImageRepository.save(image);
        auditService.record("TOGGLE", "GalleryImage", saved.getId(), "active=" + saved.isActive());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        GalleryImage image = findEntity(id);
        galleryImageRepository.delete(image);
        auditService.record("DELETE", "GalleryImage", id, "title=" + image.getTitle());
    }

    private GalleryImage findEntity(Long id) {
        if (id == null) {
            throw new ResourceNotFoundException("Gallery image not found");
        }
        return galleryImageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Gallery image not found"));
    }

    private void applyRequest(GalleryImage image, GalleryRequest request) {
        if (request.mediaId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Media is required");
        }
        MediaAsset media = mediaService.getEntity(request.mediaId());
        image.setMedia(media);
        image.setTitle(trimToNull(request.title()));
        image.setDescription(trimToNull(request.description()));
        image.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        image.setActive(request.active());
    }

    private List<GalleryImage> sortedByDisplayOrder(List<GalleryImage> images) {
        List<GalleryImage> sorted = new ArrayList<>(images);
        Comparator<Integer> displayOrder = Comparator.nullsLast(Comparator.<Integer>naturalOrder());
        Comparator<Long> idOrder = Comparator.nullsLast(Comparator.<Long>naturalOrder());
        sorted.sort(Comparator.comparing(GalleryImage::getDisplayOrder, displayOrder)
                .thenComparing(GalleryImage::getId, idOrder));
        return sorted;
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private GalleryResponse toResponse(GalleryImage image) {
        MediaAsset media = image.getMedia();
        return new GalleryResponse(
                image.getId(),
                media == null ? null : media.getId(),
                media == null ? null : media.getPublicUrl(),
                image.getTitle(),
                image.getDescription(),
                image.getDisplayOrder(),
                image.isActive());
    }
}
