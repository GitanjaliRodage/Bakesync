package com.rodage.bakesync.service;

import com.rodage.bakesync.entity.AuditLog;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.repository.AuditLogRepository;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void record(String action, String entityType, Long entityId, String details) {
        record(action, entityType, entityId, details, null);
    }

    @Transactional
    public void record(String action, String entityType, Long entityId, String details, String ipAddress) {
        try {
            User actor = null;
            String actorEmail = "system";
            try {
                actorEmail = SecurityUtil.getCurrentUserEmail();
            } catch (Exception ignored) {
                actorEmail = "system";
            }
            if (actorEmail == null || actorEmail.isBlank()) {
                actorEmail = "system";
            }
            try {
                actor = SecurityUtil.getCurrentUser(userRepository);
            } catch (Exception ignored) {
                actor = null;
            }
            AuditLog log = new AuditLog();
            log.setActor(actor);
            log.setActorEmail(actorEmail);
            log.setAction(action);
            log.setEntityType(entityType);
            log.setEntityId(entityId);
            log.setDetails(details);
            log.setIpAddress(ipAddress);
            auditLogRepository.save(log);
        } catch (Exception ignored) {
        }
    }
}
