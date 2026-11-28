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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void broadcastCreatesOneNotificationPerActiveCustomer() {
        User first = user(1L, Role.CUSTOMER);
        User second = user(2L, Role.CUSTOMER);
        when(userRepository.findAllByActiveTrueAndRole(Role.CUSTOMER)).thenReturn(List.of(first, second));
        when(notificationRepository.saveAll(anyList())).thenAnswer(invocation -> {
            List<Notification> notifications = invocation.getArgument(0);
            for (int i = 0; i < notifications.size(); i++) {
                notifications.get(i).setId((long) (100 + i));
            }
            return notifications;
        });

        List<NotificationResponse> responses = notificationService.adminCreate(
                new NotificationRequest("Sale", "Cakes are discounted", NotificationType.INFO, null, null, null));

        assertEquals(2, responses.size());
        assertEquals(1L, responses.get(0).customerId());
        assertEquals(2L, responses.get(1).customerId());
        assertFalse(responses.get(0).isRead());
        assertFalse(responses.get(1).isRead());
        verify(userRepository).findAllByActiveTrueAndRole(Role.CUSTOMER);
        verify(notificationRepository).saveAll(anyList());
        verify(auditService).record("CREATE", "Notification", null, "recipients=2;type=INFO;title=Sale");
    }

    @Test
    void adminCreateRejectsDirectRecipientWhoIsNotCustomer() {
        User admin = user(3L, Role.ADMIN);
        when(userRepository.findById(3L)).thenReturn(Optional.of(admin));

        ApiException exception = assertThrows(ApiException.class, () -> notificationService.adminCreate(
                new NotificationRequest("Notice", "Admin only", NotificationType.WARNING, 3L, null, null)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        verify(notificationRepository, never()).saveAll(any());
    }

    @Test
    void markReadRejectsNotificationOwnedByAnotherUser() {
        Notification notification = notification(5L, user(2L, Role.CUSTOMER));
        when(notificationRepository.findById(5L)).thenReturn(Optional.of(notification));

        try (MockedStatic<SecurityUtil> security = mockStatic(SecurityUtil.class)) {
            security.when(SecurityUtil::getCurrentUserId).thenReturn(1L);

            ResourceNotFoundException exception = assertThrows(
                    ResourceNotFoundException.class,
                    () -> notificationService.markRead(5L));

            assertEquals(HttpStatus.NOT_FOUND, exception.getStatus());
        }

        assertTrue(notification.getIsRead() == null || !notification.getIsRead());
        verify(notificationRepository, never()).save(any(Notification.class));
    }

    private User user(Long id, Role role) {
        User user = new User();
        user.setId(id);
        user.setFullName("User " + id);
        user.setEmail("user" + id + "@example.com");
        user.setRole(role);
        user.setActive(true);
        return user;
    }

    private Notification notification(Long id, User customer) {
        Notification notification = new Notification();
        notification.setId(id);
        notification.setCustomer(customer);
        notification.setTitle("Notice");
        notification.setMessage("Message");
        notification.setType(NotificationType.INFO);
        notification.setIsRead(false);
        return notification;
    }
}
