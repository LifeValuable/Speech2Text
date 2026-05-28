package com.transcriber.service;

import com.transcriber.model.RefreshToken;
import com.transcriber.model.User;
import com.transcriber.repository.DeletedAccountRepository;
import com.transcriber.repository.RefreshTokenRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.JwtTokenProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @Mock
    private EmailService emailService;

    @Mock
    private DeletedAccountRepository deletedAccountRepository;

    @Mock
    private AdminService adminService;

    @InjectMocks
    private AuthService authService;

    private final UUID userId = UUID.randomUUID();
    private final String email = "test@example.com";
    private final String rawPassword = "password123";
    private final String hashedPassword = "$2a$10$hashedpassword";
    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(userId);
        user.setEmail(email);
        user.setPasswordHash(hashedPassword);
        user.setEmailVerified(false);
        user.setAuthProvider("local");

        lenient().when(adminService.isRegistrationEnabled()).thenReturn(true);
    }

    // ---------- register ----------
    @Test
    void register_ShouldSaveUserAndSendEmail_WhenEmailNotExists() {
        when(userRepository.existsByEmail(email)).thenReturn(false);
        when(passwordEncoder.encode(rawPassword)).thenReturn(hashedPassword);
        when(userRepository.save(any(User.class))).thenReturn(user);
        when(jwtTokenProvider.generateAccessToken(any(UUID.class), anyString()))
                .thenReturn("mock-token");
        authService.register(email, rawPassword);

        verify(userRepository).save(any(User.class));
        verify(emailService).sendVerificationEmail(eq(email), anyString());
    }

    @Test
    void register_ShouldThrow_WhenEmailAlreadyExists() {
        when(userRepository.existsByEmail(email)).thenReturn(true);

        assertThatThrownBy(() -> authService.register(email, rawPassword))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Email already exists");
        verify(userRepository, never()).save(any());
        verify(emailService, never()).sendVerificationEmail(any(), any());
    }

    // ---------- login ----------
    @Test
    void login_ShouldReturnTokens_WhenCredentialsValidAndEmailVerified() {
        user.setEmailVerified(true);
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(rawPassword, hashedPassword)).thenReturn(true);
        when(jwtTokenProvider.generateAccessToken(eq(userId), eq(email), eq("USER"), any(UUID.class))).thenReturn("access-token");
        when(jwtTokenProvider.generateRefreshToken(userId)).thenReturn("refresh-token");

        AuthService.AuthTokens tokens = authService.login(email, rawPassword, null, null);

        assertThat(tokens.accessToken()).isEqualTo("access-token");
        assertThat(tokens.refreshToken()).isEqualTo("refresh-token");
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void login_ShouldThrow_WhenEmailNotVerified() {
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(rawPassword, hashedPassword)).thenReturn(true);

        assertThatThrownBy(() -> authService.login(email, rawPassword, null, null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Email not verified");
    }

    @Test
    void login_ShouldThrow_WhenPasswordIncorrect() {
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(rawPassword, hashedPassword)).thenReturn(false);

        assertThatThrownBy(() -> authService.login(email, rawPassword, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid password");
    }

    // ---------- refresh ----------
    @Test
    void refresh_ShouldReturnNewTokens_WhenRefreshTokenValid() {
        String rawRefreshToken = "raw-refresh-token";
        String hashed = "hashed-refresh-token";
        RefreshToken storedToken = new RefreshToken();
        storedToken.setUser(user);
        storedToken.setTokenHash(hashed);
        storedToken.setExpiresAt(Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(storedToken));
        when(jwtTokenProvider.generateAccessToken(eq(userId), eq(email), eq("USER"), any(UUID.class))).thenReturn("new-access");
        when(jwtTokenProvider.generateRefreshToken(userId)).thenReturn("new-refresh");

        AuthService.AuthTokens tokens = authService.refresh(rawRefreshToken, null, null);

        assertThat(tokens.accessToken()).isEqualTo("new-access");
        assertThat(tokens.refreshToken()).isEqualTo("new-refresh");
        verify(refreshTokenRepository).delete(storedToken);
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void refresh_ShouldThrow_WhenTokenNotFound() {
        when(refreshTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.refresh("invalid", null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid refresh token");
    }

    @Test
    void refresh_ShouldThrow_WhenTokenExpired() {
        RefreshToken storedToken = new RefreshToken();
        storedToken.setUser(user);
        storedToken.setTokenHash("hash");
        storedToken.setExpiresAt(Instant.now().minusSeconds(1)); // истёк

        when(refreshTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.of(storedToken));

        assertThatThrownBy(() -> authService.refresh("some-token", null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Refresh token expired");
    }

    // ---------- forgot password ----------
    @Test
    void forgotPassword_ShouldSendEmail_WhenUserExists() {
        when(userRepository.findByEmail(email)).thenReturn(Optional.of(user));
        when(jwtTokenProvider.generateAccessToken(any(UUID.class), anyString()))
                .thenReturn("mock-token");

        authService.forgotPassword(email);

        verify(emailService).sendPasswordResetEmail(eq(email), anyString());
    }

    @Test
    void forgotPassword_ShouldDoNothing_WhenUserNotFound() {
        when(userRepository.findByEmail(email)).thenReturn(Optional.empty());

        authService.forgotPassword(email);

        verify(emailService, never()).sendPasswordResetEmail(any(), any());
    }

    // ---------- reset password ----------
    @Test
    void resetPassword_ShouldUpdatePassword_WhenTokenValid() {
        String resetToken = "valid-reset-token";
        when(jwtTokenProvider.validateToken(resetToken)).thenReturn(true);
        when(jwtTokenProvider.getUserIdFromToken(resetToken)).thenReturn(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newPassword")).thenReturn("new-hash");

        authService.resetPassword(resetToken, "newPassword");

        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        verify(userRepository).save(user);
    }

    @Test
    void resetPassword_ShouldThrow_WhenTokenInvalid() {
        when(jwtTokenProvider.validateToken("invalid")).thenReturn(false);

        assertThatThrownBy(() -> authService.resetPassword("invalid", "newPass"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid reset token");
    }

    // ---------- verify email ----------
    @Test
    void verifyEmail_ShouldSetVerifiedTrue_WhenTokenValid() {
        String verifyToken = "valid-verify-token";
        when(jwtTokenProvider.validateToken(verifyToken)).thenReturn(true);
        when(jwtTokenProvider.getUserIdFromToken(verifyToken)).thenReturn(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        authService.verifyEmail(verifyToken);

        assertThat(user.isEmailVerified()).isTrue();
        verify(userRepository).save(user);
    }

    @Test
    void verifyEmail_ShouldThrow_WhenTokenInvalid() {
        when(jwtTokenProvider.validateToken("invalid")).thenReturn(false);

        assertThatThrownBy(() -> authService.verifyEmail("invalid"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid verification token");
    }
}