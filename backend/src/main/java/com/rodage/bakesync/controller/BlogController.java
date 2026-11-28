package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.content.BlogRequest;
import com.rodage.bakesync.dto.content.BlogResponse;
import com.rodage.bakesync.service.BlogService;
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
public class BlogController {

    private final BlogService blogService;

    public BlogController(BlogService blogService) {
        this.blogService = blogService;
    }

    @GetMapping("/blog")
    public ResponseEntity<List<BlogResponse>> listPublic() {
        return ResponseEntity.ok(blogService.listPublic());
    }

    @GetMapping("/blog/slug/{slug}")
    public ResponseEntity<BlogResponse> getPublicBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(blogService.getPublicBySlug(slug));
    }

    @GetMapping("/blog/{id}")
    public ResponseEntity<BlogResponse> getPublic(@PathVariable Long id) {
        return ResponseEntity.ok(blogService.getPublic(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/blog")
    public ResponseEntity<List<BlogResponse>> listAdmin() {
        return ResponseEntity.ok(blogService.listAdmin());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/blog")
    public ResponseEntity<BlogResponse> create(@Valid @RequestBody BlogRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(blogService.create(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/blog/{id}")
    public ResponseEntity<BlogResponse> update(@PathVariable Long id,
                                               @Valid @RequestBody BlogRequest request) {
        return ResponseEntity.ok(blogService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/blog/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        blogService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
