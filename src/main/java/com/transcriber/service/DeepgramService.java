package com.transcriber.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.model.Task;
import com.transcriber.model.TranscriptResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;

@Slf4j
@Service
public class DeepgramService {

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final TranscriptMapper transcriptMapper;
    private final TaskService taskService;

    @org.springframework.beans.factory.annotation.Autowired
    public DeepgramService(@Value("${DEEPGRAM_API_KEY:}") String apiKey,
                           TranscriptMapper transcriptMapper,
                           TaskService taskService) {
        this.apiKey = apiKey;
        this.restTemplate = new RestTemplateBuilder()
                .rootUri("https://api.deepgram.com/v1")
                .defaultHeader("Authorization", "Token " + apiKey)
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofMinutes(10))
                .build();
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
        log.info("DeepgramService initialized (RestTemplate)");
    }

    // Пакетный доступ для тестирования
    DeepgramService(String apiKey, TranscriptMapper transcriptMapper, TaskService taskService, RestTemplate restTemplate) {
        this.apiKey = apiKey;
        this.restTemplate = restTemplate;
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
    }

    @Async
    public void transcribe(UUID taskId, String audioFilePath) {
        Path audioPath = Path.of(audioFilePath);
        log.info("[Task {}] Starting transcription. File: {} (size: {} bytes)",
                taskId, audioPath.getFileName(), getFileSize(audioPath));

        try {
            String mimeType = Files.probeContentType(audioPath);
            if (mimeType == null) {
                mimeType = "audio/mpeg";
            }
            log.info("[Task {}] MIME type: {}", taskId, mimeType);

            String params = "model=nova-3" +
                    "&detect_language=true" +
                    "&diarize=true" +
                    "&punctuate=true" +
                    "&utterances=true" +
                    "&timestamps=true" +
                    "&smart_format=true";
            log.info("[Task {}] Deepgram request params: {}", taskId, params);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(mimeType));
            HttpEntity<byte[]> requestEntity = new HttpEntity<>(Files.readAllBytes(audioPath), headers);

            long start = System.currentTimeMillis();
            String responseJson = restTemplate.postForObject(
                    "/listen?" + params,
                    requestEntity,
                    String.class);
            long elapsed = System.currentTimeMillis() - start;

            log.info("[Task {}] Deepgram response received in {} ms, JSON length: {}",
                    taskId, elapsed, responseJson != null ? responseJson.length() : 0);

            if (responseJson == null || responseJson.isBlank()) {
                throw new RuntimeException("Empty response from Deepgram");
            }

            ObjectMapper objectMapper = new ObjectMapper();
            Double audioDuration = extractDuration(objectMapper, responseJson);
            log.info("[Task {}] Audio duration from Deepgram: {} sec", taskId, audioDuration);

            TranscriptResult transcript = transcriptMapper.map(responseJson);
            if (transcript == null) {
                throw new RuntimeException("Failed to map transcript");
            }

            Path transcriptPath = audioPath.getParent().resolve("transcript.json");
            String transcriptJson = objectMapper.writeValueAsString(transcript);
            Files.writeString(transcriptPath, transcriptJson);
            log.info("[Task {}] Transcript saved to {}", taskId, transcriptPath);

            taskService.updateTaskStatus(taskId, "COMPLETED", transcriptPath.toString(), audioDuration);
            log.info("[Task {}] Status updated to COMPLETED", taskId);

        } catch (Exception e) {
            log.error("[Task {}] Transcription failed", taskId, e);
            taskService.updateTaskStatus(taskId, "FAILED", null);
        }
    }

    private Double extractDuration(ObjectMapper objectMapper, String responseJson) {
        try {
            JsonNode dur = objectMapper.readTree(responseJson).path("metadata").path("duration");
            return dur.isMissingNode() || dur.isNull() ? null : dur.asDouble();
        } catch (Exception e) {
            log.warn("Could not extract duration from Deepgram response", e);
            return null;
        }
    }

    private long getFileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            return -1;
        }
    }
}