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
            if (e.getMessage().startsWith("Cannot")) {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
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
            if (e.getMessage().startsWith("Cannot")) {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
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

    @Operation(summary = "Block or unblock user")
    @PutMapping("/users/{userId}/blocked")
    public ResponseEntity<?> setBlocked(@PathVariable UUID userId, @RequestBody Map<String, Object> body) {
        Object val = body.get("blocked");
        if (!(val instanceof Boolean)) {
            return ResponseEntity.badRequest().body(Map.of("error", "blocked must be boolean"));
        }
        try {
            adminService.setBlocked(userId, (Boolean) val);
            return ResponseEntity.ok(Map.of("blocked", val));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Override monthly limit for a user (null = use plan default)")
    @PutMapping("/users/{userId}/limit")
    public ResponseEntity<?> overrideLimit(@PathVariable UUID userId, @RequestBody Map<String, Object> body) {
        Object val = body.get("monthlyLimitOverride");
        Integer limit = null;
        if (val != null) {
            if (!(val instanceof Number)) {
                return ResponseEntity.badRequest().body(Map.of("error", "monthlyLimitOverride must be integer or null"));
            }
            limit = ((Number) val).intValue();
            if (limit < 0) return ResponseEntity.badRequest().body(Map.of("error", "limit must be >= 0"));
        }
        try {
            adminService.overrideMonthlyLimit(userId, limit);
            return ResponseEntity.ok(Map.of("monthlyLimitOverride", val == null ? "null" : val));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "List tasks")
    @GetMapping("/tasks")
    public ResponseEntity<?> listTasks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(adminService.listTasks(page, size, status));
    }

    @Operation(summary = "Retry a failed task")
    @PostMapping("/tasks/{taskId}/retry")
    public ResponseEntity<?> retryTask(@PathVariable UUID taskId) {
        try {
            adminService.retryTask(taskId);
            return ResponseEntity.ok(Map.of("message", "Task requeued"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Force-cancel a task")
    @PostMapping("/tasks/{taskId}/cancel")
    public ResponseEntity<?> cancelTask(@PathVariable UUID taskId) {
        try {
            adminService.cancelTask(taskId);
            return ResponseEntity.ok(Map.of("message", "Task cancelled"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Get runtime config")
    @GetMapping("/config")
    public ResponseEntity<?> getConfig() {
        return ResponseEntity.ok(adminService.getConfig());
    }

    @Operation(summary = "Update runtime config")
    @PutMapping("/config")
    public ResponseEntity<?> updateConfig(@RequestBody Map<String, Object> body) {
        adminService.updateConfig(body);
        return ResponseEntity.ok(adminService.getConfig());
    }

    // ─── Plan config ──────────────────────────────────────────────────────────

    @Operation(summary = "List plan configurations")
    @GetMapping("/plans")
    public ResponseEntity<?> getPlans() {
        return ResponseEntity.ok(adminService.listPlanConfigs());
    }

    @Operation(summary = "Update plan configuration")
    @PutMapping("/plans/{planId}")
    public ResponseEntity<?> updatePlan(@PathVariable String planId, @RequestBody Map<String, Object> body) {
        try {
            return ResponseEntity.ok(adminService.updatePlanConfig(planId, body));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ─── Deleted / banned accounts ────────────────────────────────────────────

    @Operation(summary = "List soft-deleted and banned accounts")
    @GetMapping("/deleted-users")
    public ResponseEntity<?> listDeletedUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(adminService.listDeletedUsers(page, size, search));
    }

    @Operation(summary = "Restore a deleted account — removes the email restriction so the user can re-register")
    @PostMapping("/deleted-users/restore")
    public ResponseEntity<?> restoreDeletedUser(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "email is required"));
        }
        try {
            adminService.restoreDeletedUser(email.trim());
            return ResponseEntity.ok(Map.of("message", "Account restored — " + email + " can now re-register"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Permanently ban an email address — blocks all future registrations")
    @PostMapping("/deleted-users/ban")
    public ResponseEntity<?> banEmail(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "email is required"));
        }
        String reason = body.get("reason");
        adminService.banEmail(email.trim(), reason);
        return ResponseEntity.ok(Map.of("message", email + " has been permanently banned"));
    }

    @Operation(summary = "Remove permanent ban from an email (account stays in deleted list)")
    @DeleteMapping("/deleted-users/ban/{email}")
    public ResponseEntity<?> removeEmailBan(@PathVariable String email) {
        try {
            adminService.removeEmailBan(email);
            return ResponseEntity.ok(Map.of("message", "Ban removed for " + email));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
