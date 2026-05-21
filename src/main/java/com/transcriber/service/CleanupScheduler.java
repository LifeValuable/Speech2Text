package com.transcriber.service;

import com.transcriber.model.TranscriptionTask;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;

@Slf4j
@Component
@EnableScheduling
public class CleanupScheduler {

    private final TaskStore taskStore;

    public CleanupScheduler(TaskStore taskStore) {
        this.taskStore = taskStore;
    }

    @Scheduled(fixedRate = 3600000) // каждый час
    public void cleanupOldTasks() {
        Instant cutoff = Instant.now().minus(24, ChronoUnit.HOURS);
        for (Map.Entry<String, TranscriptionTask> entry : taskStore.getAll().entrySet()) {
            TranscriptionTask task = entry.getValue();
            if (task.getCreatedAt().isBefore(cutoff)) {
                // Удаляем файлы
                Path taskDir = Path.of(task.getAudioFilePath()).getParent();
                try {
                    Files.walk(taskDir)
                            .sorted(java.util.Comparator.reverseOrder())
                            .forEach(path -> {
                                try {
                                    Files.deleteIfExists(path);
                                } catch (IOException ignored) {}
                            });
                    log.info("Cleaned up task {} directory: {}", task.getTaskId(), taskDir);
                } catch (IOException e) {
                    log.error("Failed to clean task {} directory", task.getTaskId(), e);
                }
                taskStore.remove(task.getTaskId());
            }
        }
    }
}