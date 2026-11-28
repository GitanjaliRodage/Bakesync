package com.rodage.bakesync.controller;

import java.util.List;
import java.util.Map;

import com.rodage.bakesync.dto.auth.UserResponse;
import com.rodage.bakesync.service.UserService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PutMapping("/users/me")
    public UserResponse updateMe(@RequestBody(required = false) Map<String, Object> updates) {
        return userService.updateCurrentProfile(updates);
    }

    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserResponse> listUsers() {
        return userService.listUsers();
    }

    @PatchMapping("/admin/users/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse setActive(@PathVariable Long id,
                                  @RequestParam(value = "active", required = false) Boolean active,
                                  @RequestBody(required = false) Map<String, Object> body) {
        return userService.setActive(id, active, body);
    }
}
