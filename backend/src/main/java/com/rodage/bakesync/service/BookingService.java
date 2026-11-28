package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.booking.BookingQuoteRequest;
import com.rodage.bakesync.dto.booking.BookingRequest;
import com.rodage.bakesync.dto.booking.BookingResponse;
import com.rodage.bakesync.dto.booking.BookingStatusRequest;
import com.rodage.bakesync.entity.CustomCakeBooking;
import com.rodage.bakesync.entity.MediaAsset;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.BookingStatus;
import com.rodage.bakesync.enums.MediaKind;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.exception.UnauthorizedException;
import com.rodage.bakesync.repository.CustomCakeBookingRepository;
import com.rodage.bakesync.repository.MediaAssetRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

@Service
public class BookingService {

    private final CustomCakeBookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final MediaAssetRepository mediaAssetRepository;
    private final AuditService auditService;

    public BookingService(CustomCakeBookingRepository bookingRepository,
                          UserRepository userRepository,
                          MediaAssetRepository mediaAssetRepository,
                          AuditService auditService) {
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.mediaAssetRepository = mediaAssetRepository;
        this.auditService = auditService;
    }

    @Transactional
    public BookingResponse create(BookingRequest request) {
        if (request == null
                || request.flavour() == null || request.flavour().isBlank()
                || request.weightLabel() == null || request.weightLabel().isBlank()
                || request.shapeDesign() == null || request.shapeDesign().isBlank()
                || request.pickupDate() == null
                || request.pickupTime() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Booking details are required");
        }
        if (isPastPickup(request.pickupDate(), request.pickupTime())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pickup date and time must be in the future");
        }

        User customer = userRepository.findById(SecurityUtil.getCurrentUserId())
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found"));

        MediaAsset referenceMedia = null;
        if (request.referenceMediaId() != null) {
            referenceMedia = mediaAssetRepository.findById(request.referenceMediaId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Reference media not found"));
            if (referenceMedia.getKind() != MediaKind.CUSTOM_CAKE_REFERENCE) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid reference media kind");
            }
            User creator = referenceMedia.getCreatedBy();
            boolean ownedByCurrentUser = creator != null && creator.getId().equals(customer.getId());
            if (!ownedByCurrentUser && !SecurityUtil.isAdmin()) {
                throw new ApiException(HttpStatus.FORBIDDEN, "You are not allowed to use this reference media");
            }
        }

        CustomCakeBooking booking = new CustomCakeBooking();
        booking.setCustomer(customer);
        booking.setFlavour(request.flavour().trim());
        booking.setWeightLabel(request.weightLabel().trim());
        booking.setShapeDesign(request.shapeDesign().trim());
        booking.setTheme(trimToNull(request.theme()));
        booking.setReferenceMedia(referenceMedia);
        booking.setCustomMessage(trimToNull(request.customMessage()));
        booking.setPickupDate(request.pickupDate());
        booking.setPickupTime(request.pickupTime());
        booking.setSpecialInstructions(trimToNull(request.specialInstructions()));
        booking.setStatus(BookingStatus.PENDING);

        CustomCakeBooking saved = bookingRepository.save(booking);
        auditService.record("CREATE", "CustomCakeBooking", saved.getId(),
                "status=PENDING;pickupDate=" + saved.getPickupDate() + ";pickupTime=" + saved.getPickupTime());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listMine() {
        return bookingRepository.findByCustomerIdOrderByCreatedAtDesc(SecurityUtil.getCurrentUserId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse get(Long id) {
        CustomCakeBooking booking = findBooking(id);
        if (!isOwner(booking) && !SecurityUtil.isAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not allowed to view this booking");
        }
        return toResponse(booking);
    }

    @Transactional
    public BookingResponse cancel(Long id) {
        CustomCakeBooking booking = findBooking(id);
        if (!isOwner(booking)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not allowed to cancel this booking");
        }

        BookingStatus previous = booking.getStatus();
        if (previous != BookingStatus.PENDING
                && previous != BookingStatus.QUOTED
                && previous != BookingStatus.APPROVED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Booking cannot be cancelled from status " + previous);
        }

        booking.setStatus(BookingStatus.CANCELLED);
        CustomCakeBooking saved = bookingRepository.save(booking);
        auditService.record("CANCEL", "CustomCakeBooking", id, previous + "->CANCELLED");
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> adminList(BookingStatus status) {
        List<CustomCakeBooking> bookings = status == null
                ? bookingRepository.findAllByOrderByCreatedAtDesc()
                : bookingRepository.findByStatusOrderByCreatedAtDesc(status);
        return bookings.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse adminGet(Long id) {
        return toResponse(findBooking(id));
    }

    @Transactional
    public BookingResponse quote(Long id, BookingQuoteRequest request) {
        if (request == null || request.quotedPrice() == null
                || request.quotedPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A non-negative quotedPrice is required");
        }
        CustomCakeBooking booking = findBooking(id);
        BookingStatus previous = booking.getStatus();
        if (previous != BookingStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only pending bookings can be quoted");
        }

        booking.setQuotedPrice(request.quotedPrice());
        booking.setAdminNotes(trimToNull(request.adminNotes()));
        booking.setStatus(BookingStatus.QUOTED);
        CustomCakeBooking saved = bookingRepository.save(booking);
        auditService.record("QUOTE", "CustomCakeBooking", id,
                previous + "->QUOTED;quotedPrice=" + request.quotedPrice());
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse updateStatus(Long id, BookingStatusRequest request) {
        if (request == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status request is required");
        }
        CustomCakeBooking booking = findBooking(id);
        BookingStatus previous = booking.getStatus();
        BookingStatus target = request.status();
        if (!isAllowedTransition(previous, target)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Invalid booking status transition: " + previous + "->" + target);
        }

        booking.setStatus(target);
        booking.setAdminNotes(trimToNull(request.adminNotes()));
        CustomCakeBooking saved = bookingRepository.save(booking);
        auditService.record("STATUS_CHANGE", "CustomCakeBooking", id, previous + "->" + target);
        return toResponse(saved);
    }

    private CustomCakeBooking findBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private boolean isOwner(CustomCakeBooking booking) {
        User customer = booking.getCustomer();
        return customer != null
                && customer.getId() != null
                && customer.getId().equals(SecurityUtil.getCurrentUserId());
    }

    private boolean isAllowedTransition(BookingStatus from, BookingStatus to) {
        if (from == null || to == null) {
            return false;
        }
        return switch (from) {
            case PENDING -> to == BookingStatus.QUOTED
                    || to == BookingStatus.REJECTED
                    || to == BookingStatus.CANCELLED;
            case QUOTED -> to == BookingStatus.APPROVED
                    || to == BookingStatus.REJECTED
                    || to == BookingStatus.CANCELLED;
            case APPROVED -> to == BookingStatus.CANCELLED;
            case REJECTED, CANCELLED -> false;
        };
    }

    private boolean isPastPickup(LocalDate pickupDate, LocalTime pickupTime) {
        LocalDate today = LocalDate.now();
        if (pickupDate.isBefore(today)) {
            return true;
        }
        if (pickupDate.isAfter(today)) {
            return false;
        }
        return pickupTime.isBefore(LocalTime.now());
    }

    private BookingResponse toResponse(CustomCakeBooking booking) {
        User customer = booking.getCustomer();
        MediaAsset referenceMedia = booking.getReferenceMedia();
        return new BookingResponse(
                booking.getId(),
                customer == null ? null : customer.getId(),
                customer == null ? null : customer.getFullName(),
                booking.getFlavour(),
                booking.getWeightLabel(),
                booking.getShapeDesign(),
                booking.getTheme(),
                referenceMedia == null ? null : referenceMedia.getId(),
                referenceMedia == null ? null : referenceMedia.getPublicUrl(),
                booking.getCustomMessage(),
                booking.getPickupDate(),
                booking.getPickupTime(),
                booking.getSpecialInstructions(),
                booking.getStatus(),
                booking.getQuotedPrice(),
                booking.getAdminNotes(),
                booking.getCreatedAt()
        );
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
