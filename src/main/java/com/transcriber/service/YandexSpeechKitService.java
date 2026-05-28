package com.transcriber.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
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
import java.util.*;

/**
 * Transcription service backed by Yandex SpeechKit v2 Long-Running Recognition API.
 *
 * Authentication: set YANDEX_API_KEY (IAM API key) in the environment.
 * Docs: https://cloud.yandex.com/en/docs/speechkit/stt/api/transcribation
 *
 * For files larger than 1 MB configure Yandex Object Storage and pass the audio URI
 * via the YANDEX_AUDIO_STORAGE_URI env variable, otherwise audio bytes are base64-encoded
 * and sent inline (suitable for short demos / small files).
 */
@Slf4j
@Service
public class YandexSpeechKitService {

    static final String RECOGNIZE_URL =
            "https://transcribe.api.cloud.yandex.net/speech/stt/v2/longRunningRecognize";
    static final String OPERATION_URL =
            "https://operation.api.cloud.yandex.net/operations/";

    static final int POLL_INTERVAL_MS = 5_000;
    static final int MAX_POLL_ATTEMPTS = 120; // up to 10 minutes

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final TranscriptMapper transcriptMapper;
    private final TaskService taskService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @org.springframework.beans.factory.annotation.Autowired
    public YandexSpeechKitService(
            @Value("${YANDEX_API_KEY:}") String apiKey,
            TranscriptMapper transcriptMapper,
            TaskService taskService) {
        this.apiKey = apiKey;
        this.restTemplate = new RestTemplateBuilder()
                .setConnectTimeout(Duration.ofSeconds(10))
                .setReadTimeout(Duration.ofMinutes(2))
                .build();
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
        log.info("YandexSpeechKitService initialized");
    }

    // Package-private constructor for unit tests
    YandexSpeechKitService(String apiKey,
                           TranscriptMapper transcriptMapper,
                           TaskService taskService,
                           RestTemplate restTemplate) {
        this.apiKey = apiKey;
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
        this.restTemplate = restTemplate;
    }

    @Async
    public void transcribe(UUID taskId, String audioFilePath) {
        Path audioPath = Path.of(audioFilePath);
        log.info("[YSK][Task {}] Starting transcription. File: {} ({} bytes)",
                taskId, audioPath.getFileName(), getFileSize(audioPath));

        try {
            String operationId = submitRecognitionJob(audioPath);
            log.info("[YSK][Task {}] Operation created: {}", taskId, operationId);

            JsonNode result = pollUntilDone(taskId, operationId);
            if (result == null) {
                throw new RuntimeException("Operation timed out or failed");
            }

            TranscriptResult transcript = mapYandexResponse(result);
            if (transcript == null) {
                throw new RuntimeException("Failed to map Yandex response");
            }

            Double duration = estimateDuration(transcript);

            Path transcriptPath = audioPath.getParent().resolve("transcript.json");
            Files.writeString(transcriptPath, objectMapper.writeValueAsString(transcript));
            log.info("[YSK][Task {}] Transcript saved to {}", taskId, transcriptPath);

            taskService.updateTaskStatus(taskId, "COMPLETED", transcriptPath.toString(), duration);
            log.info("[YSK][Task {}] Status updated to COMPLETED", taskId);

        } catch (Exception e) {
            log.error("[YSK][Task {}] Transcription failed", taskId, e);
            taskService.updateTaskStatus(taskId, "FAILED", null);
        }
    }

    // ── Submission ──────────────────────────────────────────────────────────────

    String submitRecognitionJob(Path audioPath) throws IOException {
        byte[] audioBytes = Files.readAllBytes(audioPath);
        String base64Audio = Base64.getEncoder().encodeToString(audioBytes);

        ObjectNode audioNode = objectMapper.createObjectNode();
        audioNode.put("content", base64Audio);

        ObjectNode diarizationConfig = objectMapper.createObjectNode();
        ObjectNode speakerPartitioning = objectMapper.createObjectNode();
        speakerPartitioning.put("speakers", 10);
        diarizationConfig.set("speakerPartitioning", speakerPartitioning);

        ObjectNode specification = objectMapper.createObjectNode();
        specification.put("languageCode", "auto");
        specification.put("model", "general");
        specification.put("profanityFilter", false);
        specification.put("audioChannelCount", 1);
        specification.put("rawResults", false);
        specification.set("diarizationConfig", diarizationConfig);

        ObjectNode config = objectMapper.createObjectNode();
        config.set("specification", specification);

        ObjectNode requestBody = objectMapper.createObjectNode();
        requestBody.set("config", config);
        requestBody.set("audio", audioNode);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Api-Key " + apiKey);

        HttpEntity<String> entity = new HttpEntity<>(objectMapper.writeValueAsString(requestBody), headers);
        String response = restTemplate.postForObject(RECOGNIZE_URL, entity, String.class);

        if (response == null || response.isBlank()) {
            throw new RuntimeException("Empty response from Yandex SpeechKit on job submission");
        }

        JsonNode responseNode = objectMapper.readTree(response);
        String operationId = responseNode.path("id").asText();
        if (operationId.isBlank()) {
            throw new RuntimeException("No operation ID in Yandex response: " + response);
        }
        return operationId;
    }

    // ── Polling ─────────────────────────────────────────────────────────────────

    JsonNode pollUntilDone(UUID taskId, String operationId) throws InterruptedException {
        for (int attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
            Thread.sleep(POLL_INTERVAL_MS);

            String response = restTemplate.getForObject(OPERATION_URL + operationId, String.class);
            if (response == null) {
                log.warn("[YSK][Task {}] Null poll response (attempt {})", taskId, attempt + 1);
                continue;
            }

            JsonNode node;
            try {
                node = objectMapper.readTree(response);
            } catch (Exception e) {
                log.warn("[YSK][Task {}] Failed to parse poll response (attempt {}): {}", taskId, attempt + 1, e.getMessage());
                continue;
            }

            boolean done = node.path("done").asBoolean(false);
            log.info("[YSK][Task {}] Poll attempt {}: done={}", taskId, attempt + 1, done);

            if (done) {
                if (node.has("error")) {
                    throw new RuntimeException("Operation failed: " + node.get("error"));
                }
                return node.path("response");
            }
        }
        return null;
    }

    // ── Mapping ─────────────────────────────────────────────────────────────────

    /**
     * Maps Yandex LongRunningRecognitionResponse to TranscriptResult.
     *
     * Yandex returns chunks, each chunk has alternatives[0] with words.
     * Each word has speakerTag (string), startTime/endTime ("0.160s" format).
     * Consecutive words with the same speakerTag are grouped into one paragraph.
     */
    TranscriptResult mapYandexResponse(JsonNode response) {
        try {
            JsonNode chunks = response.path("chunks");
            if (!chunks.isArray() || chunks.isEmpty()) {
                return new TranscriptResult(List.of(), List.of());
            }

            // Flatten all words from all chunks (best alternative)
            record RawWord(String text, double start, double end, double confidence, String speakerTag) {}
            List<RawWord> allWords = new ArrayList<>();

            for (JsonNode chunk : chunks) {
                JsonNode alternatives = chunk.path("alternatives");
                if (!alternatives.isArray() || alternatives.isEmpty()) continue;

                JsonNode best = alternatives.get(0);
                JsonNode words = best.path("words");
                if (!words.isArray()) continue;

                for (JsonNode w : words) {
                    String text = w.path("word").asText();
                    double start = parseYandexTime(w.path("startTime").asText("0s"));
                    double end = parseYandexTime(w.path("endTime").asText("0s"));
                    double confidence = w.path("confidence").asDouble(1.0);
                    String speakerTag = w.path("speakerTag").asText("1");
                    allWords.add(new RawWord(text, start, end, confidence, speakerTag));
                }
            }

            if (allWords.isEmpty()) {
                return new TranscriptResult(List.of(), List.of());
            }

            // Build speaker label mapping (speakerTag → SPEAKER_N)
            Map<String, String> speakerLabelMap = new LinkedHashMap<>();
            int speakerIndex = 0;
            for (RawWord w : allWords) {
                if (!speakerLabelMap.containsKey(w.speakerTag())) {
                    speakerLabelMap.put(w.speakerTag(), "SPEAKER_" + speakerIndex++);
                }
            }

            // Group consecutive same-speaker words into paragraphs
            List<TranscriptResult.Paragraph> paragraphs = new ArrayList<>();
            List<TranscriptResult.Word> currentWords = new ArrayList<>();
            String currentSpeakerTag = allWords.get(0).speakerTag();

            for (RawWord raw : allWords) {
                if (!raw.speakerTag().equals(currentSpeakerTag) && !currentWords.isEmpty()) {
                    paragraphs.add(buildParagraph(speakerLabelMap.get(currentSpeakerTag), currentWords));
                    currentWords = new ArrayList<>();
                    currentSpeakerTag = raw.speakerTag();
                }
                currentWords.add(new TranscriptResult.Word(raw.text(), raw.start(), raw.end(), raw.confidence()));
            }
            if (!currentWords.isEmpty()) {
                paragraphs.add(buildParagraph(speakerLabelMap.get(currentSpeakerTag), currentWords));
            }

            List<String> speakers = new ArrayList<>(speakerLabelMap.values());
            return new TranscriptResult(speakers, paragraphs);

        } catch (Exception e) {
            log.error("[YSK] Error mapping Yandex response", e);
            return null;
        }
    }

    // ── Helpers ─────────────────────────────────────────────────────────────────

    /**
     * Parses Yandex time strings like "0.160s" or "2s" to double seconds.
     */
    static double parseYandexTime(String timeStr) {
        if (timeStr == null || timeStr.isBlank()) return 0.0;
        String trimmed = timeStr.trim();
        if (trimmed.endsWith("s")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        try {
            return Double.parseDouble(trimmed);
        } catch (NumberFormatException e) {
            return 0.0;
        }
    }

    private TranscriptResult.Paragraph buildParagraph(String speaker, List<TranscriptResult.Word> words) {
        double start = words.get(0).start();
        double end = words.get(words.size() - 1).end();
        return new TranscriptResult.Paragraph(speaker, start, end, words);
    }

    private Double estimateDuration(TranscriptResult transcript) {
        return transcript.paragraphs().stream()
                .mapToDouble(TranscriptResult.Paragraph::end)
                .max()
                .stream()
                .boxed()
                .findFirst()
                .orElse(null);
    }

    private long getFileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            return -1;
        }
    }
}
