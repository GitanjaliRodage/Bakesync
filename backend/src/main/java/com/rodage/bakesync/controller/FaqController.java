package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.content.FaqRequest;
import com.rodage.bakesync.dto.content.FaqResponse;
import com.rodage.bakesync.service.FaqService;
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
public class FaqController {

    private final FaqService faqService;

    public FaqController(FaqService faqService) {
        this.faqService = faqService;
    }

    @GetMapping("/faqs")
    public ResponseEntity<List<FaqResponse>> listPublic() {
        return ResponseEntity.ok(faqService.listPublic());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/faqs")
    public ResponseEntity<List<FaqResponse>> listAdmin() {
        return ResponseEntity.ok(faqService.listAdmin());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/faqs")
    public ResponseEntity<FaqResponse> create(@Valid @RequestBody FaqRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(faqService.create(request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/admin/faqs/{id}")
    public ResponseEntity<FaqResponse> update(@PathVariable Long id,
                                              @Valid @RequestBody FaqRequest request) {
        return ResponseEntity.ok(faqService.update(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/faqs/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        faqService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
