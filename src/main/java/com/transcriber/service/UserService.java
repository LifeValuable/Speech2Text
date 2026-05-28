package com.transcriber.service;

import com.transcriber.model.DeletedAccount;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.DeletedAccountRepository;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.security.JwtTokenProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;
import java.util.stream.Stream;

@Slf4j
@Service
public class UserService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final DeletedAccountRepository deletedAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final JwtTokenProvider jwtTokenProvider;

    public UserService(UserRepository userRepository,
                       TaskRepository taskRepository,
                       DeletedAccountRepository deletedAccountRepository,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService,
                       JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.deletedAccountRepository = deletedAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public User getUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    @Transactional
    public User updateProfile(UUID userId, String name) {
        User user = getUserById(userId);
        user.setName(name);
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        User user = getUserById(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (passwordEncoder.matches(newPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("New password must be different from the current password");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public void requestEmailChange(UUID userId, String newEmail) {
        if (userRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already in use");
        }
        User user = getUserById(userId);
        // Token encodes userId|newEmail — JwtTokenProvider wraps subject as userId
        String token = jwtTokenProvider.generateEmailChangeToken(user.getId(), newEmail);
        emailService.sendEmailChangeVerificationEmail(newEmail, token);
    }

    @Transactional
    public void confirmEmailChange(UUID userId, String token) {
        if (!jwtTokenProvider.validateToken(token)) {
            throw new IllegalArgumentException("Invalid or expired token");
        }
        String newEmail = jwtTokenProvider.getEmailChangeTarget(token);
        UUID tokenUserId = jwtTokenProvider.getUserIdFromToken(token);
        if (!tokenUserId.equals(userId)) {
            throw new IllegalArgumentException("Token does not match user");
        }
        if (userRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already in use");
        }
        User user = getUserById(userId);
        user.setEmail(newEmail);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }

    @Transactional
    public void confirmEmailChangeFromToken(String token) {
        if (!jwtTokenProvider.validateToken(token)) {
            throw new IllegalArgumentException("Invalid or expired token");
        }
        String newEmail = jwtTokenProvider.getEmailChangeTarget(token);
        if (newEmail == null) {
            throw new IllegalArgumentException("Invalid token type");
        }
        UUID tokenUserId = jwtTokenProvider.getUserIdFromToken(token);
        if (userRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already in use");
        }
        User user = getUserById(tokenUserId);
        user.setEmail(newEmail);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }

    @Transactional
    public void updateNotificationPreferences(UUID userId, boolean emailNotificationsEnabled) {
        User user = getUserById(userId);
        user.setEmailNotificationsEnabled(emailNotificationsEnabled);
        userRepository.save(user);
    }

    public Map<String, Object> exportUserData(UUID userId) {
        User user = getUserById(userId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", user.getId());
        data.put("email", user.getEmail());
        data.put("name", user.getName());
        data.put("emailVerified", user.isEmailVerified());
        data.put("authProvider", user.getAuthProvider());
        data.put("role", user.getRole());
        data.put("emailNotificationsEnabled", user.isEmailNotificationsEnabled());
        data.put("createdAt", user.getCreatedAt());

        var sub = user.getSubscription();
        if (sub != null) {
            Map<String, Object> subMap = new LinkedHashMap<>();
            subMap.put("plan", sub.getPlan());
            subMap.put("status", sub.getStatus());
            subMap.put("currentPeriodEnd", sub.getCurrentPeriodEnd());
            data.put("subscription", subMap);
        }

        List<Map<String, Object>> tasks = taskRepository.findTop200ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(t -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", t.getId());
                    m.put("originalFilename", t.getOriginalFilename());
                    m.put("displayName", t.getDisplayName());
                    m.put("status", t.getStatus());
                    m.put("duration", t.getDuration());
                    m.put("createdAt", t.getCreatedAt());
                    return m;
                })
                .toList();
        data.put("tasks", tasks);
        return data;
    }

    @Transactional
    public void deleteAccount(UUID userId) {
        User user = getUserById(userId);
        String email = user.getEmail();

        List<Task> tasks = taskRepository.findByUserId(userId);
        long lifetimeTaskCount = tasks.size();
        String previousPlan = user.getSubscription() != null ? user.getSubscription().getPlan() : "FREE";

        // Record the deletion so the email cannot be used to re-register and reset quota
        deletedAccountRepository.findByEmail(email).ifPresentOrElse(
            existing -> {
                existing.setDeletedAt(Instant.now());
                existing.setLifetimeTaskCount(lifetimeTaskCount);
                existing.setPreviousPlan(previousPlan);
                deletedAccountRepository.save(existing);
            },
            () -> {
                DeletedAccount da = new DeletedAccount();
                da.setEmail(email);
                da.setPreviousPlan(previousPlan);
                da.setLifetimeTaskCount(lifetimeTaskCount);
                deletedAccountRepository.save(da);
            }
        );

        for (Task task : tasks) {
            deleteTaskFiles(task);
        }

        taskRepository.deleteAll(tasks);
        userRepository.delete(user);

        try {
            emailService.sendAccountDeletionEmail(email);
        } catch (Exception e) {
            log.warn("Failed to send account deletion email to {}", email);
        }
    }

    private void deleteTaskFiles(Task task) {
        String audioPath = task.getAudioPath();
        Path dir = null;
        if (audioPath != null) {
            dir = Path.of(audioPath).getParent();
        } else if (task.getTranscriptPath() != null) {
            dir = Path.of(task.getTranscriptPath()).getParent();
        }
        if (dir == null || !Files.exists(dir)) {
            return;
        }
        try (Stream<Path> paths = Files.walk(dir)) {
            paths.sorted((a, b) -> b.getNameCount() - a.getNameCount())
                    .forEach(p -> {
                        try {
                            Files.deleteIfExists(p);
                        } catch (IOException e) {
                            log.warn("Could not delete {}", p);
                        }
                    });
        } catch (IOException e) {
            log.warn("Could not walk task directory {}", dir);
        }
    }
}
