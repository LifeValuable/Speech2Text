package com.transcriber.service;

import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

@Slf4j
@Service
public class UserService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public UserService(UserRepository userRepository,
                       TaskRepository taskRepository,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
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
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public void deleteAccount(UUID userId) {
        User user = getUserById(userId);
        String email = user.getEmail();

        // Удаляем файлы всех задач пользователя с диска
        List<Task> tasks = taskRepository.findByUserId(userId);
        for (Task task : tasks) {
            deleteTaskFiles(task);
        }

        // Каскадно удаляет subscription, refresh_tokens; tasks.user_id -> SET NULL,
        // поэтому удаляем задачи явно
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
