package com.rodage.bakesync.service;

import com.rodage.bakesync.dto.notification.NotificationRequest;
import com.rodage.bakesync.dto.notification.NotificationResponse;
import com.rodage.bakesync.entity.Notification;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.enums.NotificationType;
import com.rodage.bakesync.enums.Role;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.NotificationRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository,
                               AuditService auditService) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> listMine() {
        return notificationRepository.findByCustomerIdOrderByIsReadAscCreatedAtDesc(SecurityUtil.getCurrentUserId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public NotificationResponse markRead(Long id) {
        Notification notification = findOwned(id);
        notification.setIsRead(true);
        Notification saved = notificationRepository.save(notification);
        auditService.record("MARK_READ", "Notification", id, "isRead=true");
        return toResponse(saved);
    }

    @Transactional
    public int markAllRead() {
        List<Notification> unread = notificationRepository.findByCustomerIdAndIsReadFalse(SecurityUtil.getCurrentUserId());
        unread.forEach(notification -> notification.setIsRead(true));
        notificationRepository.saveAll(unread);
        auditService.record("MARK_ALL_READ", "Notification", null, "count=" + unread.size());
        return unread.size();
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> adminList() {
        return notificationRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<NotificationResponse> adminCreate(NotificationRequest request) {
        if (request == null || isBlank(request.title()) || isBlank(request.message())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Title and message are required");
        }

        List<User> recipients;
        if (request.customerId() == null) {
            recipients = userRepository.findAllByActiveTrueAndRole(Role.CUSTOMER);
        } else {
            User customer = userRepository.findById(request.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
            if (customer.getRole() != Role.CUSTOMER) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Notifications can only be sent to customers");
            }
            recipients = List.of(customer);
        }

        String title = request.title().trim();
        String message = request.message().trim();
        NotificationType type = request.type() == null ? NotificationType.INFO : request.type();
        String relatedType = isBlank(request.relatedType()) ? null : request.relatedType().trim();

        List<Notification> notifications = recipients.stream()
                .map(recipient -> buildNotification(recipient, title, message, type, relatedType, request.relatedId()))
                .toList();
        List<Notification> saved = notificationRepository.saveAll(notifications);
        auditService.record("CREATE", "Notification", null,
                "recipients=" + saved.size() + ";type=" + type + ";title=" + title);
        return saved.stream().map(this::toResponse).toList();
    }

    private Notification buildNotification(User customer, String title, String message,
                                           NotificationType type, String relatedType, Long relatedId) {
        Notification notification = new Notification();
        notification.setCustomer(customer);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setIsRead(false);
        notification.setRelatedType(relatedType);
        notification.setRelatedId(relatedId);
        return notification;
    }

    private Notification findOwned(Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        User customer = notification.getCustomer();
        if (customer == null || !SecurityUtil.getCurrentUserId().equals(customer.getId())) {
            throw new ResourceNotFoundException("Notification not found");
        }
        return notification;
    }

    private NotificationResponse toResponse(Notification notification) {
        User customer = notification.getCustomer();
        return new NotificationResponse(
                notification.getId(),
                customer == null ? null : customer.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                Boolean.TRUE.equals(notification.getIsRead()),
                notification.getRelatedType(),
                notification.getRelatedId(),
                notification.getCreatedAt() == null
                        ? null
                        : DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(notification.getCreatedAt()));
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
