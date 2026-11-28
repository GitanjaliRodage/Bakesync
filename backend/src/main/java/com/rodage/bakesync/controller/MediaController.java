package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.media.MediaResponse;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.MediaKind;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.UnauthorizedException;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.service.AuditService;
import com.rodage.bakesync.service.MediaService;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api")
public class MediaController {

    private final MediaService mediaService;
    private final AuditService auditService;
    private final UserRepository userRepository;

    public MediaController(MediaService mediaService, AuditService auditService, UserRepository userRepository) {
        this.mediaService = mediaService;
        this.auditService = auditService;
        this.userRepository = userRepository;
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping(value = "/admin/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("kind") MediaKind kind,
            @RequestParam(value = "altText", required = false) String altText
    ) {
        MediaResponse response = mediaService.upload(file, kind, altText);
        auditService.record("UPLOAD", "MediaAsset", response.id(), "kind=" + kind);
        return ResponseEntity.ok(response);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/media")
    public ResponseEntity<List<MediaResponse>> list(@RequestParam(value = "kind", required = false) MediaKind kind) {
        return ResponseEntity.ok(mediaService.list(kind));
    }

    @GetMapping("/media/{id}/file")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        MediaAsset asset = mediaService.getEntity(id);
        if (asset.getKind() == MediaKind.CUSTOM_CAKE_REFERENCE && !isAdminRequest()) {
            User creator = asset.getCreatedBy();
            User currentUser = SecurityUtil.getCurrentUser(userRepository);
            if (creator == null || !creator.getId().equals(currentUser.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "You are not allowed to access this media");
            }
        }
        Resource resource = mediaService.downloadResource(id);
        String contentType = asset.getContentType() != null ? asset.getContentType() : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(asset.getOriginalFilename() != null ? asset.getOriginalFilename() : "file", StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(resource);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping(value = "/admin/media/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaResponse> replace(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        MediaResponse response = mediaService.replace(id, file);
        auditService.record("REPLACE", "MediaAsset", id, "replaced file");
        return ResponseEntity.ok(response);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/media/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        mediaService.delete(id);
        auditService.record("DELETE", "MediaAsset", id, "deleted");
        return ResponseEntity.noContent().build();
    }

    private boolean isAdminRequest() {
        try {
            if (SecurityUtil.isAdmin()) {
                return true;
            }
        } catch (UnauthorizedException ignored) {
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null
                && authentication.isAuthenticated()
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}
