package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.content.GalleryRequest;
import com.rodage.bakesync.dto.content.GalleryResponse;
import com.rodage.bakesync.service.GalleryService;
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
public class GalleryController {

    private final GalleryService galleryService;

    public GalleryController(GalleryService galleryService) {
        this.galleryService = galleryService;
    }

    @GetMapping("/gallery")
    public ResponseEntity<List<GalleryResponse>> listPublic() {
        return ResponseEntity.ok(galleryService.listPublic());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/gallery")
    public ResponseEntity<List<GalleryResponse>> listAdmin() {
        return ResponseEntity.ok(galleryService.listAdmin());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/gallery")
    public ResponseEntity<GalleryResponse> create(@Valid @RequestBody GalleryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(galleryService.create(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/gallery/{id}")
    public ResponseEntity<GalleryResponse> update(@PathVariable Long id,
                                                  @Valid @RequestBody GalleryRequest request) {
        return ResponseEntity.ok(galleryService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/gallery/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        galleryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
