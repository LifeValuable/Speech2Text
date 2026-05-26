package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import com.transcriber.service.TaskService;
import io.swagger.v3.oas.annotations.Parameter;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Subscription;
import com.transcriber.model.User;
import com.transcriber.security.UserPrincipal;
import com.transcriber.service.UserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/user")
@Tag(name = "User", description = "User profile, password management, and subscription details")
public class UserController {

    private final UserService userService;
    private final TaskService taskService;
    private final SubscriptionProperties subscriptionProperties;

    public UserController(UserService userService, TaskService taskService, SubscriptionProperties subscriptionProperties) {
        this.userService = userService;
        this.taskService = taskService;
        this.subscriptionProperties = subscriptionProperties;
    }

    @Operation(summary = "Get user profile", description = "Returns the authenticated user's profile information.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile data",
                    content = @Content(schema = @Schema(example = "{\"id\":\"uuid\",\"email\":\"user@example.com\",\"name\":\"John\",\"emailVerified\":true,\"plan\":\"FREE\",\"subscriptionStatus\":\"ACTIVE\",\"monthlyUsageCount\":3,\"monthlyLimit\":5}")))
    })
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();
        User user = userService.getUserById(userId);
        Subscription sub = user.getSubscription();
        String plan = sub != null ? sub.getPlan() : "FREE";
        long monthlyUsageCount = taskService.countMonthlyTasksForUser(userId);
        Integer monthlyLimit = "FREE".equals(plan) ? subscriptionProperties.freeMonthlyLimit() : null;

        Map<String, Object> profile = new HashMap<>();
        profile.put("id", user.getId());
        profile.put("email", user.getEmail());
        profile.put("name", user.getName() != null ? user.getName() : "");
        profile.put("emailVerified", user.isEmailVerified());
        profile.put("role", user.getRole());
        profile.put("isAdmin", "ADMIN".equals(user.getRole()));
        profile.put("plan", plan);
        profile.put("subscriptionStatus", sub != null ? sub.getStatus() : "INACTIVE");
        profile.put("monthlyUsageCount", monthlyUsageCount);
        profile.put("monthlyLimit", monthlyLimit);
        return ResponseEntity.ok(profile);
    }

    @Operation(summary = "Update profile", description = "Updates the authenticated user's profile name.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Updated name",
                    content = @Content(schema = @Schema(example = "{\"name\":\"New Name\"}")))
    })
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            @RequestBody @Schema(example = "{\"name\":\"New Name\"}") Map<String, String> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();
        String name = body.get("name");
        User updated = userService.updateProfile(userId, name);
        return ResponseEntity.ok(Map.of("name", updated.getName()));
    }

    @Operation(summary = "Change password", description = "Changes the authenticated user's password.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Password changed",
                    content = @Content(schema = @Schema(example = "{\"message\":\"Password changed successfully.\"}"))),
            @ApiResponse(responseCode = "400", description = "Current password is incorrect",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Current password is incorrect\"}")))
    })
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody @Schema(example = "{\"currentPassword\":\"old\",\"newPassword\":\"new\"}") Map<String, String> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();
        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");
        try {
            userService.changePassword(userId, currentPassword, newPassword);
            return ResponseEntity.ok(Map.of("message", "Password changed successfully."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Delete account", description = "Permanently deletes the authenticated user's account and all associated data (GDPR).")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Account deleted",
                    content = @Content(schema = @Schema(example = "{\"message\":\"Account deleted\"}")))
    })
    @DeleteMapping("/me")
    public ResponseEntity<?> deleteAccount(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        userService.deleteAccount(principal.userId());
        return ResponseEntity.ok(Map.of("message", "Account deleted"));
    }

    @Operation(summary = "Get subscription details", description = "Returns the authenticated user's subscription plan and status.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Subscription data",
                    content = @Content(schema = @Schema(example = "{\"plan\":\"FREE\",\"status\":\"ACTIVE\",\"currentPeriodEnd\":\"2026-06-30T23:59:59Z\"}")))
    })
    @GetMapping("/subscription")
    public ResponseEntity<?> getSubscription(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();
        User user = userService.getUserById(userId);
        Subscription sub = user.getSubscription();
        if (sub == null) {
            return ResponseEntity.ok(Map.of("plan", "FREE", "status", "INACTIVE"));
        }
        return ResponseEntity.ok(Map.of(
                "plan", sub.getPlan(),
                "status", sub.getStatus(),
                "currentPeriodEnd", sub.getCurrentPeriodEnd() != null ? sub.getCurrentPeriodEnd().toString() : "N/A"
        ));
    }

    @Operation(summary = "Get user transcription history", description = "Returns the authenticated user's transcription tasks with pagination.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Paged list of tasks")
    })
    @GetMapping("/transcriptions")
    public ResponseEntity<?> getTranscriptions(
            @Parameter(description = "Page number (0-based)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(taskService.getUserTasks(principal.userId(), page, size));
    }

    @Operation(summary = "Request email change", description = "Sends a verification link to the new email address.")
    @PostMapping("/change-email")
    public ResponseEntity<?> changeEmail(
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        String newEmail = body.get("email");
        if (newEmail == null || newEmail.isBlank() || !newEmail.contains("@")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid email"));
        }
        try {
            userService.requestEmailChange(principal.userId(), newEmail);
            return ResponseEntity.ok(Map.of("message", "Verification link sent to " + newEmail));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Confirm email change", description = "Confirms the email change using a token from the verification link. Does not require authentication.")
    @PostMapping("/confirm-email-change")
    public ResponseEntity<?> confirmEmailChange(
            @RequestBody Map<String, String> body) {
        String token = body.get("token");
        try {
            userService.confirmEmailChangeFromToken(token);
            return ResponseEntity.ok(Map.of("message", "Email changed successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Update notification preferences")
    @PutMapping("/notifications")
    public ResponseEntity<?> updateNotifications(
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        Object val = body.get("emailNotificationsEnabled");
        if (!(val instanceof Boolean)) {
            return ResponseEntity.badRequest().body(Map.of("error", "emailNotificationsEnabled must be boolean"));
        }
        userService.updateNotificationPreferences(principal.userId(), (Boolean) val);
        return ResponseEntity.ok(Map.of("emailNotificationsEnabled", val));
    }

    @Operation(summary = "Export personal data (GDPR)", description = "Returns all personal data stored for the authenticated user.")
    @GetMapping("/export")
    public ResponseEntity<?> exportData(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        Map<String, Object> data = userService.exportUserData(principal.userId());
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=\"my-data.json\"")
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .body(data);
    }

    @Operation(summary = "Get notification preferences")
    @GetMapping("/notifications")
    public ResponseEntity<?> getNotifications(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        com.transcriber.model.User user = userService.getUserById(principal.userId());
        return ResponseEntity.ok(Map.of("emailNotificationsEnabled", user.isEmailNotificationsEnabled()));
    }
}