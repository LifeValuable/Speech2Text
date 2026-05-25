package com.transcriber.service;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final SubscriptionProperties props;
    private final EmailService emailService;

    public TaskService(TaskRepository taskRepository,
                    UserRepository userRepository,
                    SubscriptionProperties props,
                    EmailService emailService) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.props = props;
        this.emailService = emailService;
    }

    @Transactional
    public Task createTask(UUID userId, String originalFilename, String audioPath) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Проверяем лимит только для бесплатного плана
        Subscription sub = user.getSubscription();
        String plan = (sub != null) ? sub.getPlan() : "FREE";
        if ("FREE".equals(plan)) {
            Instant startOfMonth = YearMonth.now().atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            long count = taskRepository.countByUserIdAndCreatedAtAfter(userId, startOfMonth);
            if (count >= props.freeMonthlyLimit()) {
                throw new IllegalStateException("Monthly limit exceeded. Upgrade your plan.");
            }
        }

        Task task = new Task();
        task.setUser(user);
        task.setOriginalFilename(originalFilename);
        task.setAudioPath(audioPath);
        task.setStatus("PROCESSING");
        return taskRepository.save(task);
    }

    @Transactional
    public Task createAnonymousTask(String originalFilename, String audioPath) {
        Task task = new Task();
        task.setUser(null);
        task.setOriginalFilename(originalFilename);
        task.setAudioPath(audioPath);
        task.setStatus("PENDING_AUTH");
        return taskRepository.save(task);
    }

    @Transactional
    public Optional<Task> claimAndGetTask(UUID taskId, UUID userId) {
        return taskRepository.findById(taskId)
                .filter(t -> t.getDeletedAt() == null)
                .map(task -> {
                    if (task.getUser() == null) {
                        User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("User not found"));
                        task.setUser(user);
                        task.setUpdatedAt(Instant.now());
                        return taskRepository.save(task);
                    } else if (task.getUser().getId().equals(userId)) {
                        return task;
                    }
                    return null; // owned by another user
                });
    }

    public Task getTaskById(UUID taskId, UUID userId) {
        return taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
    }

    public Page<Task> getUserTasks(UUID userId, int page, int size) {
        return taskRepository.findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
    }

    @Transactional
    public void deleteTask(UUID taskId, UUID userId) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        task.setDeletedAt(Instant.now());
        task.setUpdatedAt(Instant.now());
        taskRepository.save(task);
    }

    @Transactional
    public void updateTaskStatus(UUID taskId, String status, String transcriptPath) {
        taskRepository.findById(taskId).ifPresent(task -> {
            boolean wasCompleted = "COMPLETED".equals(task.getStatus());
            task.setStatus(status);
            if (transcriptPath != null) {
                task.setTranscriptPath(transcriptPath);
            }
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);

            if ("COMPLETED".equals(status) && !wasCompleted && task.getUser() != null) {
                try {
                    emailService.sendTranscriptionCompleteEmail(
                            task.getUser().getEmail(), task.getOriginalFilename());
                } catch (Exception e) {
                    // не блокируем завершение задачи из-за ошибки почты
                }
            }
        });
    }

    public Optional<Task> getAnonymousTask(UUID taskId) {
        return taskRepository.findById(taskId)
                .filter(t -> t.getUser() == null && t.getDeletedAt() == null);
    }

    // Finds task owned by user OR anonymous (user_id = null)
    public Task getTaskForUser(UUID taskId, UUID userId) {
        return taskRepository.findById(taskId)
                .filter(t -> t.getDeletedAt() == null)
                .filter(t -> t.getUser() == null || t.getUser().getId().equals(userId))
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
    }

    public List<Task> getAllTasksOlderThan(Instant cutoff) {
        return taskRepository.findByCreatedAtBefore(cutoff);
    }

    public List<Task> getAnonymousTasksOlderThan(Instant cutoff) {
        return taskRepository.findByUserIsNullAndCreatedAtBefore(cutoff);
    }

    public List<Task> getAuthenticatedTasksWithAudioOlderThan(Instant cutoff) {
        return taskRepository.findByUserIsNotNullAndCreatedAtBeforeAndAudioDeletedAtIsNull(cutoff);
    }

    @Transactional
    public void markAudioDeleted(UUID taskId) {
        taskRepository.findById(taskId).ifPresent(task -> {
            task.setAudioPath(null);
            task.setAudioDeletedAt(Instant.now());
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);
        });
    }

    @Transactional
    public void deleteTaskSilently(UUID taskId) {
        taskRepository.deleteById(taskId);
    }

    public long countMonthlyTasksForUser(UUID userId) {
        Instant startOfMonth = YearMonth.now().atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        return taskRepository.countByUserIdAndCreatedAtAfter(userId, startOfMonth);
    }
}   