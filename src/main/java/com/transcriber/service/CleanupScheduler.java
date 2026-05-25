package com.transcriber.service;

import com.transcriber.model.Task;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;

@Slf4j
@Component
@EnableScheduling
public class CleanupScheduler {

    private final TaskService taskService;

    public CleanupScheduler(TaskService taskService) {
        this.taskService = taskService;
    }

    @Scheduled(fixedRate = 3600000)
    public void cleanupOldTasks() {
        Instant cutoff = Instant.now().minus(24, ChronoUnit.HOURS);
        deleteAnonymousTasks(cutoff);
        deleteAudioForAuthenticatedTasks(cutoff);
    }

    private void deleteAnonymousTasks(Instant cutoff) {
        List<Task> tasks = taskService.getAnonymousTasksOlderThan(cutoff);
        for (Task task : tasks) {
            if (task.getAudioPath() != null) {
                deleteDirectory(Path.of(task.getAudioPath()).getParent(), task.getId().toString());
            }
            taskService.deleteTaskSilently(task.getId());
            log.info("Deleted anonymous task {}", task.getId());
        }
    }

    private void deleteAudioForAuthenticatedTasks(Instant cutoff) {
        List<Task> tasks = taskService.getAuthenticatedTasksWithAudioOlderThan(cutoff);
        for (Task task : tasks) {
            if (task.getAudioPath() != null) {
                deleteAudioOnly(task);
            }
            taskService.markAudioDeleted(task.getId());
            log.info("Deleted audio for task {}", task.getId());
        }
    }

    private void deleteAudioOnly(Task task) {
        try {
            Files.deleteIfExists(Path.of(task.getAudioPath()));
        } catch (IOException e) {
            log.error("Failed to delete audio for task {}", task.getId(), e);
        }
    }

    private void deleteDirectory(Path dir, String taskId) {
        if (dir == null) return;
        try {
            Files.walk(dir)
                    .sorted(Comparator.reverseOrder())
                    .forEach(path -> {
                        try {
                            Files.deleteIfExists(path);
                        } catch (IOException ignored) {}
                    });
        } catch (IOException e) {
            log.error("Failed to delete directory for task {}", taskId, e);
        }
    }
}
