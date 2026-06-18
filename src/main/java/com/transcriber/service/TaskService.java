package com.transcriber.service;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Subscription;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.service.PlanConfigService;
import com.transcriber.model.TranscriptEditHistory;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.repository.TranscriptEditHistoryRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final SubscriptionProperties props;
    private final EmailService emailService;
    private final TranscriptEditHistoryRepository historyRepository;
    private final PlanConfigService planConfigService;

    public TaskService(TaskRepository taskRepository,
                UserRepository userRepository,
                SubscriptionProperties props,
                EmailService emailService,
                TranscriptEditHistoryRepository historyRepository,
                PlanConfigService planConfigService) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.props = props;
        this.emailService = emailService;
        this.historyRepository = historyRepository;
        this.planConfigService = planConfigService;
    }

    @Transactional
    public Task createTask(UUID userId, String originalFilename, String audioPath, String language) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        int minuteLimit = planConfigService.getEffectiveMinutesLimit(user);
        if (minuteLimit > 0) {
            Instant startOfMonth = YearMonth.now().atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            Double minutesUsedRaw = taskRepository.sumCompletedDurationMinutesByUserIdSince(userId, startOfMonth);
            double minutesUsed = minutesUsedRaw != null ? minutesUsedRaw : 0.0;
            if (minutesUsed >= minuteLimit) {
                throw new IllegalStateException("Monthly minutes limit reached. Upgrade your plan to continue transcribing.");
            }
        }

        Task task = new Task();
        task.setUser(user);
        task.setOriginalFilename(originalFilename);
        task.setAudioPath(audioPath);
        task.setLanguage(normalizeLanguage(language));
        task.setStatus("PROCESSING");
        return taskRepository.save(task);
    }

    @Transactional
    public Task createAnonymousTask(String originalFilename, String audioPath, String language) {
        Task task = new Task();
        task.setUser(null);
        task.setOriginalFilename(originalFilename);
        task.setAudioPath(audioPath);
        task.setLanguage(normalizeLanguage(language));
        task.setStatus("PENDING_AUTH");
        return taskRepository.save(task);
    }

    private static String normalizeLanguage(String language) {
        if (language == null || language.isBlank() || "auto".equalsIgnoreCase(language)) return null;
        return language.trim();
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
                    return null;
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
        updateTaskStatus(taskId, status, transcriptPath, null);
    }

    @Transactional
    public void updateTaskStatus(UUID taskId, String status, String transcriptPath, Double duration) {
        taskRepository.findById(taskId).ifPresent(task -> {
            boolean wasCompleted = "COMPLETED".equals(task.getStatus());
            task.setStatus(status);
            if (transcriptPath != null) {
                task.setTranscriptPath(transcriptPath);
            }
            if (duration != null) {
                task.setDuration(duration);
            }
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);

            if ("COMPLETED".equals(status) && !wasCompleted && task.getUser() != null
                    && task.getUser().isEmailNotificationsEnabled()) {
                try {
                    emailService.sendTranscriptionCompleteEmail(
                            task.getUser().getEmail(), task.getOriginalFilename());
                } catch (Exception ignored) {}
            }
        });
    }

    public Optional<Task> getAnonymousTask(UUID taskId) {
        return taskRepository.findById(taskId)
                .filter(t -> t.getUser() == null && t.getDeletedAt() == null);
    }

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

    public int getMonthlyMinutesUsed(UUID userId) {
        Instant startOfMonth = YearMonth.now().atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        Double raw = taskRepository.sumCompletedDurationMinutesByUserIdSince(userId, startOfMonth);
        return raw != null ? (int) Math.ceil(raw) : 0;
    }

    @Transactional
    public String createOrGetShareToken(UUID taskId, UUID userId) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        if (!"COMPLETED".equals(task.getStatus())) {
            throw new IllegalStateException("Task is not completed yet");
        }
        if (task.getShareToken() == null) {
            task.setShareToken(UUID.randomUUID().toString().replace("-", ""));
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);
        }
        return task.getShareToken();
    }

    @Transactional
    public void revokeShareToken(UUID taskId, UUID userId) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        task.setShareToken(null);
        task.setUpdatedAt(Instant.now());
        taskRepository.save(task);
    }

    public Optional<Task> getTaskByShareToken(String shareToken) {
        return taskRepository.findByShareToken(shareToken)
                .filter(t -> t.getDeletedAt() == null && "COMPLETED".equals(t.getStatus()));
    }

    @Transactional
    public Task renameTask(UUID taskId, UUID userId, String displayName) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        task.setDisplayName(displayName != null && !displayName.isBlank() ? displayName.trim() : null);
        task.setUpdatedAt(Instant.now());
        return taskRepository.save(task);
    }

    public void saveTranscript(UUID taskId, UUID userId, String json, String actionName) {
        log.info("[TaskService.saveTranscript] taskId={} userId={} actionName={}", taskId, userId, actionName);
        
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        
        log.info("[TaskService.saveTranscript] task found, status={} transcriptPath={}", 
                task.getStatus(), task.getTranscriptPath());
        
        if (!"COMPLETED".equals(task.getStatus())) {
            throw new IllegalStateException("Task is not completed");
        }
        if (task.getTranscriptPath() == null) {
            throw new IllegalStateException("Transcript path is not set");
        }
        
        // Сохраняем файл транскрипта
        try {
            Files.writeString(Path.of(task.getTranscriptPath()), json);
            log.info("[TaskService.saveTranscript] transcript file written successfully");
        } catch (IOException e) {
            log.error("[TaskService.saveTranscript] failed to write transcript file", e);
            throw new RuntimeException("Failed to save transcript", e);
        }
        
        // Сохраняем в историю редактирования
        int nextVersion = historyRepository.findMaxVersionIndexByTaskId(taskId) + 1;
        log.info("[TaskService.saveTranscript] nextVersion={}", nextVersion);
        
        // Ограничиваем историю 50 версиями
        if (nextVersion >= 50) {
            log.info("[TaskService.saveTranscript] history limit reached, clearing old versions");
            historyRepository.deleteByTaskIdAndVersionIndexGreaterThan(taskId, -1);
            nextVersion = 0;
        }
        
        TranscriptEditHistory history = new TranscriptEditHistory(
            taskId, 
            nextVersion, 
            actionName != null ? actionName : "Save",
            json
        );
        historyRepository.save(history);
        log.info("[TaskService.saveTranscript] history saved, version={}", nextVersion);
        
        // Обновляем updated_at у задачи
        task.setUpdatedAt(Instant.now());
        taskRepository.save(task);
    }

    // Перегруженный метод для обратной совместимости (если actionName не передан)
    public void saveTranscript(UUID taskId, UUID userId, String json) {
        saveTranscript(taskId, userId, json, "Save");
    }

    // Получить историю редактирования
    public List<Map<String, Object>> getEditHistory(UUID taskId, UUID userId) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        
        return historyRepository.findByTaskIdOrderByVersionIndexAsc(taskId).stream()
                .map(h -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("versionIndex", h.getVersionIndex());
                    m.put("actionName", h.getActionName());
                    m.put("createdAt", h.getCreatedAt());
                    return m;
                })
                .toList();
    }

    // Получить конкретную версию
    public String getEditHistoryVersion(UUID taskId, UUID userId, int versionIndex) {
        Task task = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found"));
        
        TranscriptEditHistory history = historyRepository
                .findByTaskIdAndVersionIndex(taskId, versionIndex)
                .orElseThrow(() -> new IllegalArgumentException("Version not found"));
        
        return history.getStateJson();
    }
}
