package com.rodage.bakesync.service;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.rodage.bakesync.dto.auth.UserResponse;
import com.rodage.bakesync.entity.User;
import com.rodage.bakesync.exception.ApiException;
import com.rodage.bakesync.exception.ResourceNotFoundException;
import com.rodage.bakesync.repository.UserRepository;
import com.rodage.bakesync.util.SecurityUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser() {
        return UserResponse.from(getCurrentUserEntity());
    }

    @Transactional
    public UserResponse updateCurrentProfile(Map<String, Object> updates) {
        User user = getCurrentUserEntity();

        if (updates != null && updates.containsKey("fullName")) {
            String fullName = requireString(updates.get("fullName"), "fullName");
            if (fullName.isBlank()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "fullName must not be blank");
            }
            user.setFullName(fullName.trim());
        }

        if (updates != null && updates.containsKey("phone")) {
            Object phone = updates.get("phone");
            user.setPhone(phone == null ? null : trimToNull(requireString(phone, "phone")));
        }
        if (updates != null && updates.containsKey("addressLine1")) {
            Object value = updates.get("addressLine1");
            user.setAddressLine1(value == null ? null : trimToNull(requireString(value, "addressLine1")));
        }
        if (updates != null && updates.containsKey("addressLine2")) {
            Object value = updates.get("addressLine2");
            user.setAddressLine2(value == null ? null : trimToNull(requireString(value, "addressLine2")));
        }
        if (updates != null && updates.containsKey("city")) {
            Object value = updates.get("city");
            user.setCity(value == null ? null : trimToNull(requireString(value, "city")));
        }
        if (updates != null && updates.containsKey("state")) {
            Object value = updates.get("state");
            user.setState(value == null ? null : trimToNull(requireString(value, "state")));
        }
        if (updates != null && updates.containsKey("postalCode")) {
            Object value = updates.get("postalCode");
            user.setPostalCode(value == null ? null : trimToNull(requireString(value, "postalCode")));
        }
        if (updates != null && updates.containsKey("country")) {
            Object value = updates.get("country");
            user.setCountry(value == null ? null : trimToNull(requireString(value, "country")));
        }

        return UserResponse.from(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listUsers() {
        return userRepository.findAll().stream()
            .map(UserResponse::from)
            .toList();
    }

    @Transactional
    public UserResponse setActive(Long id, Boolean activeParam, Map<String, Object> body) {
        Boolean active = resolveActive(activeParam, body);
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setActive(active);
        return UserResponse.from(userRepository.save(user));
    }

    private User getCurrentUserEntity() {
        String email = SecurityUtil.getCurrentUserEmail().toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Boolean resolveActive(Boolean activeParam, Map<String, Object> body) {
        if (activeParam != null) {
            return activeParam;
        }

        if (body == null || !body.containsKey("active")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "active is required");
        }

        Object value = body.get("active");
        if (value instanceof Boolean bool) {
            return bool;
        }
        if (value instanceof String text) {
            if ("true".equalsIgnoreCase(text.trim())) {
                return true;
            }
            if ("false".equalsIgnoreCase(text.trim())) {
                return false;
            }
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "active must be a boolean");
    }

    private String requireString(Object value, String field) {
        if (!(value instanceof String text)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field + " must be a string");
        }
        return text;
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
