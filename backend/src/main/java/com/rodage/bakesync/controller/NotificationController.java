package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.notification.NotificationRequest;
import com.rodage.bakesync.dto.notification.NotificationResponse;
import com.rodage.bakesync.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/notifications/my")
    public ResponseEntity<List<NotificationResponse>> listMine() {
        return ResponseEntity.ok(notificationService.listMine());
    }

    @PostMapping("/notifications/my/{id}/read")
    public ResponseEntity<NotificationResponse> markRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(id));
    }

    @PostMapping("/notifications/my/read-all")
    public ResponseEntity<Integer> markAllRead() {
        return ResponseEntity.ok(notificationService.markAllRead());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/notifications")
    public ResponseEntity<List<NotificationResponse>> adminList() {
        return ResponseEntity.ok(notificationService.adminList());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/notifications")
    public ResponseEntity<List<NotificationResponse>> create(@Valid @RequestBody NotificationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.adminCreate(request));
    }
}
