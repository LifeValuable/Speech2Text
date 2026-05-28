package com.transcriber.controller;

import com.transcriber.security.UserPrincipal;
import com.transcriber.service.AuthService;
import com.transcriber.service.GoogleOAuth2Service;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.view.RedirectView;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "User registration, login, password management and email verification")
public class AuthController {

    private final AuthService authService;
    private final GoogleOAuth2Service googleOAuth2Service;
    private final String frontendUrl;

    public AuthController(AuthService authService,
                          GoogleOAuth2Service googleOAuth2Service,
                          @org.springframework.beans.factory.annotation.Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.authService = authService;
        this.googleOAuth2Service = googleOAuth2Service;
        this.frontendUrl = frontendUrl;
    }

    @Operation(summary = "Register a new user", description = "Creates a user account and sends a verification email.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Registration successful",
                    content = @Content(schema = @Schema(example = "{\"message\":\"User registered. Please check your email.\"}"))),
            @ApiResponse(responseCode = "400", description = "Email already exists",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Email already exists\"}")))
    })
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody @Schema(example = "{\"email\":\"user@example.com\",\"password\":\"secret123\"}") Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");
        try {
            authService.register(email, password);
            return ResponseEntity.ok(Map.of("message", "User registered. Please check your email."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Login", description = "Authenticates a user and returns JWT tokens.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Login successful",
                    content = @Content(schema = @Schema(example = "{\"accessToken\":\"eyJ...\",\"refreshToken\":\"eyJ...\"}"))),
            @ApiResponse(responseCode = "400", description = "Invalid credentials or email not verified",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Invalid password\"}")))
    })
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody @Schema(example = "{\"email\":\"user@example.com\",\"password\":\"secret123\"}") Map<String, String> body,
            HttpServletRequest request) {
        String email = body.get("email");
        String password = body.get("password");
        try {
            AuthService.AuthTokens tokens = authService.login(email, password, extractUserAgent(request), extractIpAddress(request));
            return ResponseEntity.ok(Map.of(
                    "accessToken", tokens.accessToken(),
                    "refreshToken", tokens.refreshToken()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Refresh tokens", description = "Issues a new pair of access and refresh tokens.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "New tokens issued",
                    content = @Content(schema = @Schema(example = "{\"accessToken\":\"eyJ...\",\"refreshToken\":\"eyJ...\"}"))),
            @ApiResponse(responseCode = "400", description = "Invalid or expired refresh token",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Refresh token expired\"}")))
    })
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @RequestBody @Schema(example = "{\"refreshToken\":\"eyJ...\"}") Map<String, String> body,
            HttpServletRequest request) {
        String refreshToken = body.get("refreshToken");
        try {
            AuthService.AuthTokens tokens = authService.refresh(refreshToken, extractUserAgent(request), extractIpAddress(request));
            return ResponseEntity.ok(Map.of(
                    "accessToken", tokens.accessToken(),
                    "refreshToken", tokens.refreshToken()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private String extractUserAgent(HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        return ua != null && ua.length() > 512 ? ua.substring(0, 512) : ua;
    }

    private String extractIpAddress(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    @Operation(summary = "Request password reset", description = "Sends a password reset link to the specified email if it exists in the system.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "If email exists, a reset link has been sent",
                    content = @Content(schema = @Schema(example = "{\"message\":\"If the email exists, a reset link has been sent.\"}")))
    })
    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @RequestBody @Schema(example = "{\"email\":\"user@example.com\"}") Map<String, String> body) {
        String email = body.get("email");
        authService.forgotPassword(email);
        return ResponseEntity.ok(Map.of("message", "If the email exists, a reset link has been sent."));
    }

    @Operation(summary = "Reset password", description = "Resets the user's password using a valid reset token.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Password reset successfully",
                    content = @Content(schema = @Schema(example = "{\"message\":\"Password has been reset successfully.\"}"))),
            @ApiResponse(responseCode = "400", description = "Invalid or expired token",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Invalid reset token\"}")))
    })
    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody @Schema(example = "{\"token\":\"eyJ...\",\"newPassword\":\"newSecret123\"}") Map<String, String> body) {
        String token = body.get("token");
        String newPassword = body.get("newPassword");
        try {
            authService.resetPassword(token, newPassword);
            return ResponseEntity.ok(Map.of("message", "Password has been reset successfully."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Verify email address", description = "Verifies a user's email address using a token from the verification link.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Email verified successfully",
                    content = @Content(schema = @Schema(example = "{\"message\":\"Email verified successfully.\"}"))),
            @ApiResponse(responseCode = "400", description = "Invalid or expired verification token",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Invalid verification token\"}")))
    })
    @GetMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(
            @Parameter(description = "Email verification token", example = "eyJ...") @RequestParam String token) {
        try {
            authService.verifyEmail(token);
            return ResponseEntity.ok(Map.of("message", "Email verified successfully."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Resend verification email", description = "Resends the verification email if the account exists and is not yet verified.")
    @PostMapping("/resend-verification")
    public ResponseEntity<?> resendVerification(
            @RequestBody @Schema(example = "{\"email\":\"user@example.com\"}") Map<String, String> body) {
        String email = body.get("email");
        authService.resendVerification(email);
        return ResponseEntity.ok(Map.of("message", "If the email exists and is not verified, a verification link has been sent."));
    }

    @Operation(summary = "Sign out all devices", description = "Revokes all refresh tokens for the authenticated user.")
    @PostMapping("/logout-all")
    public ResponseEntity<?> logoutAll(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        authService.logoutAll(principal.userId());
        return ResponseEntity.ok(Map.of("message", "Signed out from all devices."));
    }

    @Operation(summary = "Google OAuth2 login", description = "Redirects the user to the Google consent screen.")
    @GetMapping("/oauth2/google")
    public Object googleAuth() {
        if (!googleOAuth2Service.isConfigured()) {
            return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                    .body(Map.of("error", "Google OAuth2 is not configured"));
        }
        String url = googleOAuth2Service.buildAuthorizationUrl("login");
        return new RedirectView(url);
    }

    @Operation(summary = "Google OAuth2 callback", description = "Exchanges the authorization code for tokens and redirects back to the frontend.")
    @GetMapping("/oauth2/google/callback")
    public Object googleCallback(
            @Parameter(description = "Authorization code from Google") @RequestParam String code) {
        if (!googleOAuth2Service.isConfigured()) {
            return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
                    .body(Map.of("error", "Google OAuth2 is not configured"));
        }
        try {
            AuthService.AuthTokens tokens = googleOAuth2Service.handleCallback(code);
            String target = frontendUrl + "/auth/callback/google?accessToken="
                    + URLEncoder.encode(tokens.accessToken(), StandardCharsets.UTF_8)
                    + "&refreshToken=" + URLEncoder.encode(tokens.refreshToken(), StandardCharsets.UTF_8);
            return new RedirectView(target);
        } catch (Exception e) {
            log.error("Google OAuth2 callback failed", e);
            String target = frontendUrl + "/auth/callback/google?error="
                    + URLEncoder.encode("Google sign-in failed", StandardCharsets.UTF_8);
            return new RedirectView(target);
        }
    }
}