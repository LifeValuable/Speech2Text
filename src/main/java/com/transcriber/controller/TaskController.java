package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.transcriber.model.Task;
import com.transcriber.security.UserPrincipal;
import com.transcriber.service.TaskService;
import com.transcriber.service.YandexSpeechKitService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.extern.slf4j.Slf4j;

import java.util.Set;

@Slf4j
@RestController
@RequestMapping("/api")
@Tag(name = "Transcription API", description = "Endpoints for uploading audio and retrieving transcription results")
public class TaskController {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
        ".mp3", ".wav", ".ogg", ".webm", ".m4a", ".mp4", ".flac", ".aac", ".wma", ".mkv", ".avi", ".mov", ".wmv"
    );
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
        "audio/mpeg", "audio/wav", "audio/wave", "audio/x-wav", "audio/ogg", "audio/webm",
        "audio/mp4", "audio/m4a", "audio/x-m4a", "audio/flac", "audio/aac", "audio/x-aac",
        "audio/x-ms-wma", "video/mp4", "video/webm", "video/mpeg", "video/ogg",
        "video/x-msvideo", "video/quicktime", "video/x-matroska", "application/octet-stream"
    );

    private final TaskService taskService;
    private final YandexSpeechKitService yandexService;
    private final Path uploadDir = Path.of("uploads");

    public TaskController(TaskService taskService, YandexSpeechKitService yandexService) {
        this.taskService = taskService;
        this.yandexService = yandexService;
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory", e);
        }
    }

    @Operation(summary = "Upload an audio file for transcription", description = "Accepts a multipart file upload, creates a task, and starts asynchronous transcription.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task created successfully",
                    content = @Content(schema = @Schema(example = "{\"taskId\":\"d2f335fa-0b4e-43ae-9836-447aa14cc418\",\"status\":\"PROCESSING\"}"))),
            @ApiResponse(responseCode = "400", description = "Invalid input (e.g., empty file or unsupported format)"),
            @ApiResponse(responseCode = "403", description = "Monthly limit exceeded",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Monthly limit exceeded. Upgrade your plan.\"}"))),
            @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PostMapping("/tasks")
    public ResponseEntity<?> uploadFile(
            @Parameter(description = "Audio file to transcribe") @RequestParam("file") MultipartFile file,
            @RequestParam(value = "language", required = false) String language,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        UUID userId = principal.userId();

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "File is empty"));
        }
        String originalFilename = file.getOriginalFilename();
        String ext = getExtension(originalFilename).toLowerCase();
        String contentType = file.getContentType();
        if (!ALLOWED_EXTENSIONS.contains(ext) || (contentType != null && !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase()))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Unsupported file format"));
        }

        String taskId = UUID.randomUUID().toString();
        Path taskDir = uploadDir.resolve(taskId);
        try {
            Files.createDirectories(taskDir);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Could not create task directory"));
        }

        Path audioPath = taskDir.resolve("audio" + ext);
        try {
            Files.copy(file.getInputStream(), audioPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to save file"));
        }

        try {
            Task task = taskService.createTask(userId, originalFilename, audioPath.toString(), language);
            yandexService.transcribe(task.getId(), audioPath.toString(), task.getLanguage());
            return ResponseEntity.ok(Map.of("taskId", task.getId().toString(), "status", task.getStatus()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Upload an audio file anonymously", description = "Public endpoint for uploading audio without authentication. The task is not linked to any user.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task created successfully",
                    content = @Content(schema = @Schema(example = "{\"taskId\":\"d2f335fa-0b4e-43ae-9836-447aa14cc418\",\"status\":\"PROCESSING\"}"))),
            @ApiResponse(responseCode = "500", description = "Internal server error")
    })
    @PostMapping("/tasks/public")
    public ResponseEntity<?> uploadFilePublic(
            @Parameter(description = "Audio file to transcribe") @RequestParam("file") MultipartFile file,
            @RequestParam(value = "language", required = false) String language) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "File is empty"));
        }
        String originalFilename = file.getOriginalFilename();
        String ext = getExtension(originalFilename).toLowerCase();
        String contentType = file.getContentType();
        if (!ALLOWED_EXTENSIONS.contains(ext) || (contentType != null && !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase()))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Unsupported file format"));
        }

        String taskId = UUID.randomUUID().toString();
        Path taskDir = uploadDir.resolve(taskId);
        try {
            Files.createDirectories(taskDir);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Could not create task directory"));
        }

        Path audioPath = taskDir.resolve("audio" + ext);
        try {
            Files.copy(file.getInputStream(), audioPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to save file"));
        }

        Task task = taskService.createAnonymousTask(originalFilename, audioPath.toString(), language);
        return ResponseEntity.ok(Map.of("taskId", task.getId().toString(), "status", task.getStatus()));
    }

    @Operation(summary = "Get anonymous task status", description = "Returns status and transcript for anonymous tasks (no auth required).")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task status and optional transcript"),
            @ApiResponse(responseCode = "404", description = "Task not found or belongs to a user")
    })
    @GetMapping("/tasks/public/{taskId}")
    public ResponseEntity<?> getPublicTaskStatus(@PathVariable UUID taskId, Authentication authentication) {
        Optional<Task> taskOpt;

        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal) {
            taskOpt = taskService.claimAndGetTask(taskId, principal.userId());
            if (taskOpt.isPresent() && "PENDING_AUTH".equals(taskOpt.get().getStatus())) {
                Task task = taskOpt.get();
                taskService.updateTaskStatus(task.getId(), "PROCESSING", null);
                task.setStatus("PROCESSING");
                yandexService.transcribe(task.getId(), task.getAudioPath(), task.getLanguage());
            }
        } else {
            taskOpt = taskService.getAnonymousTask(taskId);
        }

        return taskOpt
                .map(task -> {
                    Map<String, Object> response = new LinkedHashMap<>();
                    response.put("taskId", task.getId().toString());
                    response.put("status", task.getStatus());
                    response.put("progress", task.getProgress());
                    if ("COMPLETED".equals(task.getStatus()) && task.getTranscriptPath() != null) {
                        try {
                            String json = Files.readString(Path.of(task.getTranscriptPath()));
                            response.put("result", new ObjectMapper().readValue(json, Object.class));
                        } catch (Exception e) {
                            log.warn("Could not read transcript for task {}", taskId);
                        }
                    }
                    return ResponseEntity.ok(response);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Operation(summary = "Get task status and result", description = "Returns the current status of the transcription task. If completed, the result field contains the transcript data.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task status retrieved"),
            @ApiResponse(responseCode = "404", description = "Task not found or not owned by the current user")
    })
    @GetMapping("/tasks/{taskId}")
    public ResponseEntity<?> getTask(
            @Parameter(description = "Task UUID") @PathVariable UUID taskId,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            Task task = taskService.getTaskForUser(taskId, principal.userId());
            return ResponseEntity.ok(Map.of(
                    "taskId", task.getId().toString(),
                    "status", task.getStatus(),
                    "progress", task.getProgress(),
                    "originalFilename", task.getOriginalFilename()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Delete a task", description = "Deletes the transcription task. Only the owner can delete it.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Task deleted",
                    content = @Content(schema = @Schema(example = "{\"message\":\"Task deleted\"}"))),
            @ApiResponse(responseCode = "404", description = "Task not found or not owned by the current user")
    })
    @DeleteMapping("/tasks/{taskId}")
    public ResponseEntity<?> deleteTask(
            @Parameter(description = "Task UUID") @PathVariable UUID taskId,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        log.info("[DELETE] taskId={} userId={}", taskId, principal.userId());
        try {
            taskService.deleteTask(taskId, principal.userId());
            log.info("[DELETE] success taskId={}", taskId);
            return ResponseEntity.ok(Map.of("message", "Task deleted"));
        } catch (IllegalArgumentException e) {
            log.warn("[DELETE] not found taskId={} userId={}", taskId, principal.userId());
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Get transcript data", description = "Returns the transcript JSON for a completed task.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Transcript JSON"),
            @ApiResponse(responseCode = "404", description = "Task not found, not owned, or not yet completed")
    })
    @GetMapping("/tasks/{taskId}/transcript")
    public ResponseEntity<?> getTranscript(
            @PathVariable UUID taskId,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            Task task = taskService.getTaskForUser(taskId, principal.userId());
            if (!"COMPLETED".equals(task.getStatus()) || task.getTranscriptPath() == null) {
                return ResponseEntity.notFound().build();
            }
            Path transcriptPath = Path.of(task.getTranscriptPath());
            if (!Files.exists(transcriptPath)) {
                return ResponseEntity.notFound().build();
            }
            String json = Files.readString(transcriptPath);
            return ResponseEntity.ok()
                    .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                    .body(new ObjectMapper().readValue(json, Object.class));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error reading transcript for task {}", taskId, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @Operation(summary = "Get the original audio file", description = "Streams the uploaded audio file for playback. Supports HTTP Range headers for seeking.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Audio file streamed",
                    content = @Content(mediaType = "audio/mpeg")),
            @ApiResponse(responseCode = "404", description = "Task or audio file not found"),
            @ApiResponse(responseCode = "410", description = "Audio was deleted after 24h retention period",
                    content = @Content(schema = @Schema(example = "{\"error\":\"Audio has been deleted\",\"deletedAt\":\"2026-05-21T12:00:00Z\"}")))
    })
    @GetMapping("/tasks/{taskId}/audio")
    public ResponseEntity<?> getAudio(
            @Parameter(description = "Task UUID") @PathVariable UUID taskId,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            Task task = taskService.getTaskForUser(taskId, principal.userId());
            if (task.getAudioDeletedAt() != null) {
                return ResponseEntity.status(HttpStatus.GONE)
                        .body(Map.of("error", "Audio has been deleted", "deletedAt", task.getAudioDeletedAt().toString()));
            }
            if (task.getAudioPath() == null) {
                return ResponseEntity.notFound().build();
            }
            Path audioPath = Path.of(task.getAudioPath());
            if (!Files.exists(audioPath)) {
                return ResponseEntity.notFound().build();
            }
            FileSystemResource resource = new FileSystemResource(audioPath);
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("audio/mpeg"))
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(resource);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Create or get share link", description = "Generates a public share token for a completed task.")
    @PostMapping("/tasks/{taskId}/share")
    public ResponseEntity<?> shareTask(@PathVariable UUID taskId, Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            String token = taskService.createOrGetShareToken(taskId, principal.userId());
            return ResponseEntity.ok(Map.of("shareToken", token));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @Operation(summary = "Revoke share link")
    @DeleteMapping("/tasks/{taskId}/share")
    public ResponseEntity<?> revokeShare(@PathVariable UUID taskId, Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            taskService.revokeShareToken(taskId, principal.userId());
            return ResponseEntity.ok(Map.of("message", "Share link revoked"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Get shared transcript", description = "Public endpoint — returns transcript for a shared task token.")
    @GetMapping("/tasks/shared/{shareToken}")
    public ResponseEntity<?> getSharedTask(@PathVariable String shareToken) {
        return taskService.getTaskByShareToken(shareToken)
                .map(task -> {
                    Map<String, Object> response = new LinkedHashMap<>();
                    response.put("taskId", task.getId().toString());
                    response.put("displayName", task.getDisplayName() != null
                            ? task.getDisplayName() : task.getOriginalFilename());
                    response.put("originalFilename", task.getOriginalFilename());
                    response.put("status", task.getStatus());
                    response.put("duration", task.getDuration());
                    if (task.getTranscriptPath() != null) {
                        try {
                            String json = Files.readString(Path.of(task.getTranscriptPath()));
                            response.put("result", new ObjectMapper().readValue(json, Object.class));
                        } catch (Exception e) {
                            log.warn("Could not read transcript for shared task {}", task.getId());
                        }
                    }
                    return ResponseEntity.ok(response);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Operation(summary = "Rename task", description = "Sets a display name for the task.")
    @PatchMapping("/tasks/{taskId}/rename")
    public ResponseEntity<?> renameTask(
            @PathVariable UUID taskId,
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        String name = body.get("displayName");
        try {
            Task task = taskService.renameTask(taskId, principal.userId(), name);
            return ResponseEntity.ok(Map.of(
                    "displayName", task.getDisplayName() != null ? task.getDisplayName() : "",
                    "originalFilename", task.getOriginalFilename()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Save edited transcript", description = "Overwrites the transcript on disk with the edited version from the editor.")
    @PutMapping(value = "/tasks/{taskId}/transcript", consumes = "application/json")
    public ResponseEntity<?> saveTranscript(
            @PathVariable UUID taskId,
            @RequestBody String body,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            // Извлекаем actionName из JSON
            String actionName = "Save";
            String transcriptJson = body;
            try {
                JsonNode root = new ObjectMapper().readTree(body);
                if (root.has("actionName")) {
                    actionName = root.get("actionName").asText().replaceAll("[\r\n\t]", "_");
                    // Убираем actionName из JSON перед сохранением в файл
                    var cleaned = new ObjectMapper().createObjectNode();
                    cleaned.put("speakers", root.get("speakers"));
                    cleaned.put("paragraphs", root.get("paragraphs"));
                    transcriptJson = new ObjectMapper().writeValueAsString(cleaned);
                }
            } catch (Exception e) {
                log.warn("Could not parse actionName from transcript save request", e);
            }
            
            log.info("[SAVE] taskId={} userId={} actionName={} jsonLength={}", 
                    taskId, principal.userId(), actionName, transcriptJson.length());
            taskService.saveTranscript(taskId, principal.userId(), transcriptJson, actionName);
            return ResponseEntity.ok(Map.of("saved", true));
        } catch (IllegalArgumentException e) {
            log.warn("[SAVE] not found taskId={} userId={}", taskId, principal.userId());
            return ResponseEntity.notFound().build();
        } catch (RuntimeException e) {
            log.error("[SAVE] error taskId={} userId={}", taskId, principal.userId(), e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private String getExtension(String filename) {
        if (filename != null && filename.contains(".")) {
            return filename.substring(filename.lastIndexOf("."));
        }
        return "";
    }

    @Operation(summary = "Get transcript edit history", description = "Returns the list of edit history entries (undo/redo versions) for a task.")
    @GetMapping("/tasks/{taskId}/history")
    public ResponseEntity<?> getEditHistory(
            @PathVariable UUID taskId,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            List<Map<String, Object>> history = taskService.getEditHistory(taskId, principal.userId());
            return ResponseEntity.ok(Map.of("history", history));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @Operation(summary = "Get transcript version", description = "Returns the transcript JSON at a specific version from edit history.")
    @GetMapping("/tasks/{taskId}/history/{versionIndex}")
    public ResponseEntity<?> getEditHistoryVersion(
            @PathVariable UUID taskId,
            @PathVariable int versionIndex,
            Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        try {
            String stateJson = taskService.getEditHistoryVersion(taskId, principal.userId(), versionIndex);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(new ObjectMapper().readValue(stateJson, Object.class));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("Error reading history version for task {}", taskId, e);
            return ResponseEntity.internalServerError().build();
        }
    }
}