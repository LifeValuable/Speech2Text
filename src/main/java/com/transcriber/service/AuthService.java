package com.transcriber.service;

import com.transcriber.model.DeletedAccount;
import com.transcriber.model.RefreshToken;
import com.transcriber.model.User;
import com.transcriber.repository.DeletedAccountRepository;
import com.transcriber.repository.RefreshTokenRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.JwtTokenProvider;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final DeletedAccountRepository deletedAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EmailService emailService;
    private final AdminService adminService;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       DeletedAccountRepository deletedAccountRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       EmailService emailService,
                       @Lazy AdminService adminService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.deletedAccountRepository = deletedAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.emailService = emailService;
        this.adminService = adminService;
    }

    public record AuthTokens(String accessToken, String refreshToken, UUID sessionId) {}

    @Transactional
    public void register(String email, String password) {
        if (!adminService.isRegistrationEnabled()) {
            throw new IllegalStateException("Registration is currently disabled");
        }
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already exists");
        }
        deletedAccountRepository.findByEmail(email).ifPresent(da -> {
            if (da.isPermanentlyBanned()) {
                throw new IllegalStateException("This email address has been permanently banned. Contact support if you believe this is an error.");
            }
            throw new IllegalStateException("This email address is not available for registration. Contact support if you believe this is an error.");
        });
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user = userRepository.save(user);

        String verificationToken = jwtTokenProvider.generateAccessToken(user.getId(), email);
        emailService.sendVerificationEmail(email, verificationToken);
    }

    @Transactional
    public AuthTokens login(String email, String password, String userAgent, String ipAddress) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid password");
        }
        if (!user.isEmailVerified()) {
            throw new IllegalStateException("Email not verified");
        }
        if (user.isBlocked()) {
            throw new IllegalStateException("Account is suspended. Please contact support.");
        }
        refreshTokenRepository.deleteByUser(user);
        return issueTokens(user, UUID.randomUUID(), userAgent, ipAddress);
    }

    @Transactional
    public AuthTokens refresh(String rawRefreshToken, String userAgent, String ipAddress) {
        String hashed = hashToken(rawRefreshToken);
        RefreshToken storedToken = refreshTokenRepository.findByTokenHash(hashed)
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));
        if (storedToken.getExpiresAt().isBefore(Instant.now())) {
            refreshTokenRepository.delete(storedToken);
            throw new IllegalArgumentException("Refresh token expired");
        }
        UUID sessionId = storedToken.getSessionId();
        refreshTokenRepository.delete(storedToken);
        return issueTokens(storedToken.getUser(), sessionId, userAgent, ipAddress);
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId) {
        refreshTokenRepository.findBySessionId(sessionId).ifPresent(rt -> {
            if (rt.getUser().getId().equals(userId)) {
                refreshTokenRepository.delete(rt);
            }
        });
    }

    @Transactional
    public void revokeAllOtherSessions(UUID userId, UUID currentSessionId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (currentSessionId != null) {
            refreshTokenRepository.deleteByUserAndSessionIdNot(user, currentSessionId);
        } else {
            refreshTokenRepository.deleteByUser(user);
        }
    }

    public void forgotPassword(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            String resetToken = jwtTokenProvider.generateAccessToken(user.getId(), email);
            emailService.sendPasswordResetEmail(email, resetToken);
        });
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        if (!jwtTokenProvider.validateToken(token)) {
            throw new IllegalArgumentException("Invalid reset token");
        }
        UUID userId = jwtTokenProvider.getUserIdFromToken(token);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public void verifyEmail(String token) {
        if (!jwtTokenProvider.validateToken(token)) {
            throw new IllegalArgumentException("Invalid verification token");
        }
        UUID userId = jwtTokenProvider.getUserIdFromToken(token);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            userRepository.save(user);
            try {
                emailService.sendWelcomeEmail(user.getEmail(), user.getName());
            } catch (Exception ignored) {}
        } else {
            userRepository.save(user);
        }
    }

    @Transactional
    public void resendVerification(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            if (user.isEmailVerified()) {
                return;
            }
            String verificationToken = jwtTokenProvider.generateAccessToken(user.getId(), email, user.getRole());
            emailService.sendVerificationEmail(email, verificationToken);
        });
    }

    @Transactional
    public void logoutAll(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        refreshTokenRepository.deleteByUser(user);
    }

    @Transactional
    public AuthTokens issueTokensFor(User user) {
        return issueTokens(user, UUID.randomUUID(), null, null);
    }

    private AuthTokens issueTokens(User user, UUID sessionId, String userAgent, String ipAddress) {
        refreshTokenRepository.deleteExpiredByUser(user, Instant.now());
        String accessToken = jwtTokenProvider.generateAccessToken(user.getId(), user.getEmail(), user.getRole(), sessionId);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getId());
        saveRefreshToken(user, refreshToken, sessionId, userAgent, ipAddress);
        return new AuthTokens(accessToken, refreshToken, sessionId);
    }

    private void saveRefreshToken(User user, String rawToken, UUID sessionId, String userAgent, String ipAddress) {
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(hashToken(rawToken));
        rt.setExpiresAt(Instant.now().plusSeconds(30L * 24 * 3600));
        rt.setSessionId(sessionId);
        rt.setUserAgent(userAgent);
        rt.setIpAddress(ipAddress);
        rt.setLastActiveAt(Instant.now());
        refreshTokenRepository.save(rt);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}