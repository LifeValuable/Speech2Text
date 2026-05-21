package com.transcriber.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.model.TranscriptResult;
import com.transcriber.model.TranscriptionTask;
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

@Slf4j
@Service
public class DeepgramService {

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final TranscriptMapper transcriptMapper;


    public DeepgramService(@Value("${DEEPGRAM_API_KEY}") String apiKey, TranscriptMapper transcriptMapper) {
        this.apiKey = apiKey;
        this.restTemplate = new RestTemplateBuilder()
                .rootUri("https://api.deepgram.com/v1")
                .defaultHeader("Authorization", "Token " + apiKey)
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofMinutes(10))
                .build();
        this.transcriptMapper = transcriptMapper;
        log.info("DeepgramService initialized (RestTemplate)");
    }

    @Async
    public void transcribe(String taskId, String audioFilePath, TaskStore taskStore) {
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

            // Преобразуем сырой ответ в структуру для редактора
            TranscriptResult transcript = transcriptMapper.map(responseJson);
            if (transcript == null) {
                throw new RuntimeException("Failed to map transcript");
            }

            // Сохраняем преобразованный результат
            Path transcriptPath = audioPath.getParent().resolve("transcript.json");
            String transcriptJson = new ObjectMapper().writeValueAsString(transcript);
            Files.writeString(transcriptPath, transcriptJson);
            log.info("[Task {}] Transcript saved to {}", taskId, transcriptPath);

            // Обновляем статус задачи
            taskStore.get(taskId).ifPresent(task -> {
                task.setStatus(new TranscriptionTask.Completed(transcriptPath.toString()));
                log.info("[Task {}] Status updated to COMPLETED", taskId);
            });

        } catch (Exception e) {
            log.error("[Task {}] Transcription failed", taskId, e);


            taskStore.get(taskId).ifPresent(task -> {
                task.setStatus(new TranscriptionTask.Failed(e.getMessage()));
            });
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