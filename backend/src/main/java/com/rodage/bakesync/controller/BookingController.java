package com.rodage.bakesync.controller;

import com.rodage.bakesync.dto.booking.BookingQuoteRequest;
import com.rodage.bakesync.dto.booking.BookingRequest;
import com.rodage.bakesync.dto.booking.BookingResponse;
import com.rodage.bakesync.dto.booking.BookingStatusRequest;
import com.rodage.bakesync.dto.media.MediaResponse;
import com.rodage.bakesync.enums.BookingStatus;
import com.rodage.bakesync.enums.MediaKind;
import com.rodage.bakesync.service.BookingService;
import com.rodage.bakesync.service.MediaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;
    private final MediaService mediaService;

    public BookingController(BookingService bookingService, MediaService mediaService) {
        this.bookingService = bookingService;
        this.mediaService = mediaService;
    }

    @PreAuthorize("hasAnyRole('CUSTOMER','ADMIN')")
    @PostMapping(value = "/bookings/reference-images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaResponse> uploadReferenceImage(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(mediaService.upload(file, MediaKind.CUSTOM_CAKE_REFERENCE, "Custom cake reference"));
    }

    @PreAuthorize("hasAnyRole('CUSTOMER','ADMIN')")
    @PostMapping("/bookings")
    public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.create(request));
    }

    @GetMapping("/bookings/my")
    public ResponseEntity<List<BookingResponse>> listMyBookings() {
        return ResponseEntity.ok(bookingService.listMine());
    }

    @GetMapping("/bookings/{id}")
    public ResponseEntity<BookingResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.get(id));
    }

    @PostMapping("/bookings/{id}/cancel")
    public ResponseEntity<BookingResponse> cancel(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.cancel(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/bookings")
    public ResponseEntity<List<BookingResponse>> adminList(
            @RequestParam(value = "status", required = false) BookingStatus status) {
        return ResponseEntity.ok(bookingService.adminList(status));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/bookings/{id}")
    public ResponseEntity<BookingResponse> adminGet(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.adminGet(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/bookings/{id}/quote")
    public ResponseEntity<BookingResponse> quote(@PathVariable Long id,
                                                 @Valid @RequestBody BookingQuoteRequest request) {
        return ResponseEntity.ok(bookingService.quote(id, request));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/bookings/{id}/status")
    public ResponseEntity<BookingResponse> updateStatus(@PathVariable Long id,
                                                        @Valid @RequestBody BookingStatusRequest request) {
        return ResponseEntity.ok(bookingService.updateStatus(id, request));
    }
}
