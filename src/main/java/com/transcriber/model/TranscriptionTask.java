package com.transcriber.model;

import lombok.Getter;
import lombok.extern.slf4j.Slf4j;

import java.time.Instant;

@Getter
@Slf4j
public class TranscriptionTask {

    public sealed interface TaskStatus
            permits Pending, Processing, Completed, Failed {}

    public enum Pending implements TaskStatus { INSTANCE }
    public record Processing(int progressPercent) implements TaskStatus {}
    public record Completed(String transcriptPath) implements TaskStatus {}
    public record Failed(String errorMessage) implements TaskStatus {}

    private final String taskId;
    private volatile TaskStatus status;
    private final String originalFilename;
    private final String audioFilePath;
    private final Instant createdAt;

    public TranscriptionTask(String taskId, String originalFilename, String audioFilePath) {
        this.taskId = taskId;
        this.status = new Processing(10);   // начальный прогресс 10%
        this.originalFilename = originalFilename;
        this.audioFilePath = audioFilePath;
        this.createdAt = Instant.now();
        log.info("Task created: id={}, file={}", taskId, originalFilename);
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
        log.debug("Task {} status changed to {}", taskId, status.getClass().getSimpleName());
    }
}