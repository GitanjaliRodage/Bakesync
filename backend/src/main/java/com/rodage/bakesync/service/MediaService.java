package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.media.MediaResponse;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.MediaKind;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.MediaAssetRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.storage.LocalFileStorageService;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class MediaService {

    private final MediaAssetRepository mediaAssetRepository;
    private final LocalFileStorageService storageService;
    private final UserRepository userRepository;

    public MediaService(MediaAssetRepository mediaAssetRepository, LocalFileStorageService storageService, UserRepository userRepository) {
        this.mediaAssetRepository = mediaAssetRepository;
        this.storageService = storageService;
        this.userRepository = userRepository;
    }

    @Transactional
    public MediaResponse upload(MultipartFile file, MediaKind kind, String altText) {
        LocalFileStorageService.StoredFile stored = storageService.store(file, kind);
        MediaAsset asset = new MediaAsset();
        asset.setOriginalFilename(stored.originalFilename());
        asset.setStoredFilename(stored.storedFilename());
        asset.setContentType(stored.contentType());
        asset.setSizeBytes(stored.sizeBytes());
        asset.setKind(kind);
        asset.setAltText(altText);
        try {
            User user = SecurityUtil.getCurrentUser(userRepository);
            asset.setCreatedBy(user);
        } catch (Exception ignored) {
            asset.setCreatedBy(null);
        }
        asset.setPublicUrl(null);
        asset = mediaAssetRepository.save(asset);
        asset.setPublicUrl("/api/media/" + asset.getId() + "/file");
        asset = mediaAssetRepository.save(asset);
        return toResponse(asset);
    }

    @Transactional
    public MediaResponse replace(Long id, MultipartFile file) {
        MediaAsset asset = mediaAssetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Media not found"));
        storageService.replaceFile(asset.getStoredFilename(), asset.getKind(), file);
        asset.setOriginalFilename(file.getOriginalFilename() == null ? asset.getOriginalFilename() : file.getOriginalFilename());
        asset.setContentType(file.getContentType() == null ? asset.getContentType() : file.getContentType());
        asset.setSizeBytes(file.getSize());
        asset = mediaAssetRepository.save(asset);
        return toResponse(asset);
    }

    @Transactional(readOnly = true)
    public Resource downloadResource(Long id) {
        MediaAsset asset = mediaAssetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Media not found"));
        return storageService.loadAsResource(asset.getStoredFilename(), asset.getKind());
    }

    @Transactional(readOnly = true)
    public MediaAsset getEntity(Long id) {
        return mediaAssetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Media not found"));
    }

    @Transactional(readOnly = true)
    public List<MediaResponse> list(MediaKind kind) {
        List<MediaAsset> all = mediaAssetRepository.findAll();
        return all.stream()
                .filter(a -> kind == null || a.getKind() == kind)
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void delete(Long id) {
        MediaAsset asset = mediaAssetRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Media not found"));
        storageService.deleteFile(asset.getStoredFilename(), asset.getKind());
        mediaAssetRepository.delete(asset);
    }

    private MediaResponse toResponse(MediaAsset asset) {
        Long createdById = asset.getCreatedBy() == null ? null : asset.getCreatedBy().getId();
        return new MediaResponse(
                asset.getId(),
                asset.getOriginalFilename(),
                asset.getStoredFilename(),
                asset.getContentType(),
                asset.getSizeBytes(),
                asset.getKind(),
                asset.getAltText(),
                asset.getPublicUrl(),
                createdById
        );
    }
}
