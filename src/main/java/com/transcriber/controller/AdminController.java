package com.transcriber.controller;

import com.transcriber.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Administrative endpoints for managing users, tasks and viewing metrics")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @Operation(summary = "List users", description = "Paginated list of users with optional search.")
    @GetMapping("/users")
    public ResponseEntity<?> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(adminService.listUsers(page, size, search));
    }

    @Operation(summary = "Get user detail")
    @GetMapping("/users/{userId}")
    public ResponseEntity<?> getUser(@PathVariable UUID userId) {
        try {
            return ResponseEntity.ok(adminService.getUserDetail(userId));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Change user role")
    @PutMapping("/users/{userId}/role")
    public ResponseEntity<?> updateRole(@PathVariable UUID userId, @RequestBody Map<String, String> body) {
        String role = body.get("role");
        if (role == null || (!role.equals("USER") && !role.equals("ADMIN"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid role"));
        }
        try {
            adminService.updateRole(userId, role);
            return ResponseEntity.ok(Map.of("message", "Role updated", "role", role));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Change user plan")
    @PutMapping("/users/{userId}/plan")
    public ResponseEntity<?> updatePlan(@PathVariable UUID userId, @RequestBody Map<String, String> body) {
        String plan = body.get("plan");
        if (plan == null || plan.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid plan"));
        }
        try {
            adminService.updatePlan(userId, plan);
            return ResponseEntity.ok(Map.of("message", "Plan updated", "plan", plan));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Delete user")
    @DeleteMapping("/users/{userId}")
    public ResponseEntity<?> deleteUser(@PathVariable UUID userId) {
        try {
            adminService.deleteUser(userId);
            return ResponseEntity.ok(Map.of("message", "User deleted"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Get platform metrics")
    @GetMapping("/metrics")
    public ResponseEntity<?> getMetrics() {
        return ResponseEntity.ok(adminService.getMetrics());
    }

    @Operation(summary = "Daily stats (registrations, tasks, failed) for last N days")
    @GetMapping("/metrics/daily")
    public ResponseEntity<?> getDailyStats(@RequestParam(defaultValue = "30") int days) {
        if (days < 1 || days > 365) days = 30;
        return ResponseEntity.ok(adminService.getDailyStats(days));
    }

    @Operation(summary = "Top users by task count this month")
    @GetMapping("/metrics/top-users")
    public ResponseEntity<?> getTopUsers(@RequestParam(defaultValue = "10") int limit) {
        if (limit < 1 || limit > 50) limit = 10;
        return ResponseEntity.ok(adminService.getTopUsers(limit));
    }

    @Operation(summary = "FREE users who used 4+ transcriptions this month (near limit)")
    @GetMapping("/metrics/near-limit")
    public ResponseEntity<?> getNearLimitUsers() {
        return ResponseEntity.ok(adminService.getNearLimitUsers());
    }

    @Operation(summary = "List tasks")
    @GetMapping("/tasks")
    public ResponseEntity<?> listTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(adminService.listTasks(page, size, status));
    }
}
