package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.model.TranscriptionTask;
import com.transcriber.model.TranscriptionTask.*;
import com.transcriber.service.DeepgramService;
import com.transcriber.service.TaskStore;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import java.io.BufferedInputStream;
import java.io.InputStream;

@Slf4j
@RestController
@RequestMapping("/api")
@Tag(name = "Transcription API", description = "Endpoints for uploading audio and retrieving transcription results")
public class TaskController {

    private final TaskStore taskStore;
    private final DeepgramService deepgramService;
    private final Path uploadDir = Path.of("uploads");

    public TaskController(TaskStore taskStore, DeepgramService deepgramService) {
        this.taskStore = taskStore;
        this.deepgramService = deepgramService;
        try {
            Files.createDirectories(uploadDir);
            log.info("Upload directory created at {}", uploadDir.toAbsolutePath());
        } catch (IOException e) {
            log.error("Could not create upload directory", e);
            throw new RuntimeException("Could not create upload directory", e);
        }
    }

    @Operation(summary = "Upload an audio file for transcription", description = "Accepts a multipart file upload, creates a task, and starts asynchronous transcription.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task created successfully", content = @Content(mediaType = "application/json", schema = @Schema(implementation = UploadResponse.class))),
            @ApiResponse(responseCode = "400", description = "Invalid input (e.g., empty file or unsupported format)", content = @Content(mediaType = "application/json")),
            @ApiResponse(responseCode = "500", description = "Internal server error", content = @Content(mediaType = "application/json"))
    })
    @PostMapping("/tasks")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        log.info("Received upload request: fileName={}, size={}", file.getOriginalFilename(), file.getSize());

        if (file.isEmpty()) {
            log.warn("Upload request rejected: file is empty");
            return ResponseEntity.badRequest().body(error("File is empty"));
        }

        try {
            validateAudioFile(file);
        } catch (IOException e) {
            log.warn("Invalid audio file: {}", e.getMessage());
            return ResponseEntity.badRequest().body(error("Invalid audio file: " + e.getMessage()));
        }

        var taskId = UUID.randomUUID().toString();
        log.info("Generated taskId={}", taskId);

        var taskDir = uploadDir.resolve(taskId);
        try {
            Files.createDirectories(taskDir);
            log.info("Created task directory: {}", taskDir);
        } catch (IOException e) {
            log.error("Failed to create task directory {}: {}", taskDir, e.getMessage());
            return ResponseEntity.internalServerError().body(error("Could not create task directory"));
        }

        var originalFilename = file.getOriginalFilename();
        var extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        var storedFilename = "audio" + extension;
        var audioPath = taskDir.resolve(storedFilename);

        try (var inputStream = file.getInputStream()) {
            long bytes = Files.copy(inputStream, audioPath, StandardCopyOption.REPLACE_EXISTING);
            log.info("Saved file: path={}, bytes={}", audioPath, bytes);
        } catch (IOException e) {
            log.error("Failed to save file for task {}: {}", taskId, e.getMessage());
            return ResponseEntity.internalServerError().body(error("Failed to save file"));
        }

        var task = new TranscriptionTask(taskId, originalFilename, audioPath.toString());
        task.setStatus(new Processing(10));
        taskStore.add(task);
        log.info("Task {} added to store, initial status: processing (10%)", taskId);

        // Запуск асинхронной обработки
        deepgramService.transcribe(taskId, audioPath.toString(), taskStore);
        log.info("Async transcription started for task {}", taskId);

        log.info("Request completed: taskId={}, status=processing", taskId);
        return ResponseEntity.ok(Map.of("taskId", taskId, "status", "processing"));
    }

    @Operation(summary = "Get task status and result", description = "Returns the current status of the transcription task. If completed, the result field contains the transcript data.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task status retrieved", content = @Content(mediaType = "application/json")),
            @ApiResponse(responseCode = "404", description = "Task not found", content = @Content(mediaType = "application/json"))
    })
    @GetMapping("/tasks/{taskId}")
    public ResponseEntity<?> getTaskStatus(@PathVariable String taskId) {
        log.info("Status request for task {}", taskId);

        var taskOpt = taskStore.get(taskId);
        if (taskOpt.isEmpty()) {
            log.warn("Task {} not found", taskId);
            return ResponseEntity.notFound().build();
        }
        var task = taskOpt.get();

        var response = switch (task.getStatus()) {
            case Pending p -> new TaskStatusResponse(task.getTaskId(), "pending", 0);
            case Processing p -> {
                log.info("Task {} is processing: {}%", taskId, p.progressPercent());
                yield new TaskStatusResponse(task.getTaskId(), "processing", p.progressPercent());
            }
            case Completed c -> {
                Path path = Path.of(c.transcriptPath());
                try {
                    String json = Files.readString(path);
                    Object result = new ObjectMapper().readValue(json, Object.class);
                    log.info("Task {} completed, result size: {}", taskId, json.length());
                    yield new TaskStatusResponseWithResult(task.getTaskId(), "completed", 100, result);
                } catch (IOException e) {
                    log.error("Failed to read transcript file for task {}", taskId, e);
                    yield new TaskStatusResponse(task.getTaskId(), "completed", 100, "Transcript file read error");
                }
            }
            case Failed f -> {
                log.warn("Task {} failed: {}", taskId, f.errorMessage());
                yield new TaskStatusResponse(task.getTaskId(), "failed", 0, f.errorMessage());
            }
        };

        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Get the original audio file", description = "Streams the uploaded audio file for playback. Supports HTTP Range headers for seeking.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Audio file streamed", content = @Content(mediaType = "audio/mpeg")),
            @ApiResponse(responseCode = "404", description = "Task or audio file not found", content = @Content(mediaType = "application/json"))
    })
    @GetMapping("/tasks/{taskId}/audio")
    public ResponseEntity<Resource> getAudio(@PathVariable String taskId) throws IOException {
        log.info("Audio request for task {}", taskId);
        var taskOpt = taskStore.get(taskId);
        if (taskOpt.isEmpty()) {
            log.warn("Task {} not found for audio", taskId);
            return ResponseEntity.notFound().build();
        }
        var task = taskOpt.get();
        Path audioPath = Path.of(task.getAudioFilePath());
        if (!Files.exists(audioPath)) {
            log.warn("Audio file not found for task {}: {}", taskId, audioPath);
            return ResponseEntity.notFound().build();
        }
        FileSystemResource resource = new FileSystemResource(audioPath);
        log.info("Serving audio for task {}: {} ({} bytes)", taskId, audioPath, resource.contentLength());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("audio/mpeg"))
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .body(resource);
    }

    public record TaskStatusResponseWithResult(String taskId, String status, int progress, Object result) {}


    private void validateAudioFile(MultipartFile file) throws IOException {
        byte[] header = new byte[12];
        try (InputStream is = new BufferedInputStream(file.getInputStream())) {
            is.mark(12);
            int read = is.read(header);
            is.reset();
            if (read < 12) {
                throw new IOException("File too small to validate");
            }
        }
        // MP3: ID3 tag или sync bits
        boolean isMp3 = (header[0] == 'I' && header[1] == 'D' && header[2] == '3') ||
                ((header[0] & 0xFF) == 0xFF && (header[1] & 0xE0) == 0xE0);
        // WAV: RIFF
        boolean isWav = header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F';
        // M4A/MP4: ftyp
        boolean isMp4 = header[4] == 'f' && header[5] == 't' && header[6] == 'y' && header[7] == 'p';

        if (!(isMp3 || isWav || isMp4)) {
            throw new IOException("Unsupported audio format");
        }
    }

    private Map<String, String> error(String message) {
        return Map.of("error", message);
    }

    @Schema(description = "Response returned when a new transcription task is created")
    public record UploadResponse(
            @Schema(description = "Unique identifier of the task", example = "d2f335fa-0b4e-43ae-9836-447aa14cc418") String taskId,
            @Schema(description = "Current status of the task", example = "processing") String status
    ) {}

    @Schema(description = "Response with task status and optional result data")
    public record TaskStatusResponse(
            @Schema(description = "Unique identifier of the task") String taskId,
            @Schema(description = "Current status", example = "completed") String status,
            @Schema(description = "Processing progress (0-100)") int progress,
            @Schema(description = "Error message (only present if status is 'failed')", nullable = true) String error
    ) {
        public TaskStatusResponse(String taskId, String status, int progress) {
            this(taskId, status, progress, null);
        }
    }
}