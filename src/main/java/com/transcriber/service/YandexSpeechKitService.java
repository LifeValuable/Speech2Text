package com.transcriber.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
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
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Transcription service backed by Yandex SpeechKit v2 Long-Running Recognition API.
 *
 * Flow: upload audio to Yandex Object Storage → submit job with audio.uri → poll → map result → cleanup storage.
 * Authentication: YANDEX_API_KEY for SpeechKit; YANDEX_STORAGE_ACCESS_KEY/SECRET_KEY for Object Storage.
 */
@Slf4j
@Service
public class YandexSpeechKitService {

    static final String RECOGNIZE_URL =
            "https://stt.api.cloud.yandex.net/stt/v3/recognizeFileAsync";
    static final String GET_RECOGNITION_URL =
            "https://stt.api.cloud.yandex.net/stt/v3/getRecognition";
    static final String OPERATION_URL =
            "https://operation.api.cloud.yandex.net/operations/";

    static final int POLL_INTERVAL_MS = 5_000;
    static final int MAX_POLL_ATTEMPTS = 120; // up to 10 minutes

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final TranscriptMapper transcriptMapper;
    private final TaskService taskService;
    private final YandexStorageService storageService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @org.springframework.beans.factory.annotation.Autowired
    public YandexSpeechKitService(
            @Value("${YANDEX_API_KEY:}") String apiKey,
            TranscriptMapper transcriptMapper,
            TaskService taskService,
            YandexStorageService storageService) {
        this.apiKey = apiKey;
        this.restTemplate = new RestTemplateBuilder()
                .setConnectTimeout(Duration.ofSeconds(10))
                .setReadTimeout(Duration.ofMinutes(2))
                .build();
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
        this.storageService = storageService;
        log.info("YandexSpeechKitService initialized");
    }

    // Package-private constructor for unit tests
    YandexSpeechKitService(String apiKey,
                           TranscriptMapper transcriptMapper,
                           TaskService taskService,
                           YandexStorageService storageService,
                           RestTemplate restTemplate) {
        this.apiKey = apiKey;
        this.transcriptMapper = transcriptMapper;
        this.taskService = taskService;
        this.storageService = storageService;
        this.restTemplate = restTemplate;
    }

    @Async
    public void transcribe(UUID taskId, String audioFilePath, String language) {
        Path audioPath = Path.of(audioFilePath);
        log.info("[YSK][Task {}] Starting transcription. File: {} ({} bytes), language: {}",
                taskId, audioPath.getFileName(), getFileSize(audioPath),
                language != null ? language : "auto");

        String audioUri = null;
        try {
            audioUri = storageService.upload(audioPath);
            log.info("[YSK][Task {}] Audio uploaded to storage", taskId);

            String containerAudioType = detectContainerAudioType(audioPath);
            log.info("[YSK][Task {}] Detected format: {}", taskId, containerAudioType);

            String operationId = submitRecognitionJob(audioUri, containerAudioType, language);
            log.info("[YSK][Task {}] Operation created: {}", taskId, operationId);

            // pollUntilDone waits for done=true; v3 result is not in the operation response
            JsonNode pollResult = pollUntilDone(taskId, operationId);
            if (pollResult == null) {
                throw new RuntimeException("Operation timed out or failed");
            }

            // v3: fetch actual transcript from separate getRecognition endpoint
            JsonNode result = fetchRecognitionResult(taskId, operationId);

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
        } finally {
            if (audioUri != null) {
                storageService.deleteByUri(audioUri);
            }
        }
    }

    // ── Submission ──────────────────────────────────────────────────────────────

    String submitRecognitionJob(String audioUri, String containerAudioType, String language) throws IOException {
        boolean hasLanguage = language != null && !language.isBlank();

        ObjectNode containerAudio = objectMapper.createObjectNode();
        containerAudio.put("containerAudioType", containerAudioType);

        ObjectNode audioFormat = objectMapper.createObjectNode();
        audioFormat.set("containerAudio", containerAudio);

        ObjectNode textNormalization = objectMapper.createObjectNode();
        textNormalization.put("textNormalization", "TEXT_NORMALIZATION_ENABLED");
        textNormalization.put("profanityFilter", false);
        // literatureText improves punctuation but requires a known language
        textNormalization.put("literatureText", hasLanguage);

        ObjectNode recognitionModel = objectMapper.createObjectNode();
        recognitionModel.put("model", "general");
        recognitionModel.set("audioFormat", audioFormat);
        if (hasLanguage) {
            ObjectNode langRestriction = objectMapper.createObjectNode();
            langRestriction.put("restrictionType", "WHITELIST");
            langRestriction.putArray("languageCode").add(language);
            recognitionModel.set("languageRestriction", langRestriction);
        }
        recognitionModel.set("textNormalization", textNormalization);

        ObjectNode speakerLabelingNode = objectMapper.createObjectNode();
        speakerLabelingNode.put("speakerLabeling", "SPEAKER_LABELING_ENABLED");

        ObjectNode requestBody = objectMapper.createObjectNode();
        requestBody.put("uri", audioUri);
        requestBody.set("recognitionModel", recognitionModel);
        requestBody.set("speakerLabeling", speakerLabelingNode);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Api-Key " + apiKey);

        String requestBodyStr = objectMapper.writeValueAsString(requestBody);
        log.debug("[YSK] submitRecognitionJob request body:\n{}", requestBodyStr);
        HttpEntity<String> entity = new HttpEntity<>(requestBodyStr, headers);
        String response = restTemplate.postForObject(RECOGNIZE_URL, entity, String.class);
        log.debug("[YSK] submitRecognitionJob response: {}", response);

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

    // ── Fetch result (v3) ───────────────────────────────────────────────────────

    /**
     * Fetches the NDJSON stream from getRecognition and builds a synthetic JsonNode
     * with a "chunks" array that mapYandexResponse can process.
     *
     * v3 NDJSON lines contain:
     *  - "final"           — raw segment with speakerTag
     *  - "finalRefinement" — normalized text with punctuation (preferred)
     *  - "eouUpdate", sessionUuid, etc. — ignored
     *
     * Words use startTimeMs/endTimeMs (ms strings); we normalize to "Xs" format.
     */
    JsonNode fetchRecognitionResult(UUID taskId, String operationId) throws IOException {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Api-Key " + apiKey);
        var entity = new HttpEntity<>(headers);
        var resp = restTemplate.exchange(
                GET_RECOGNITION_URL + "?operationId=" + operationId,
                org.springframework.http.HttpMethod.GET,
                entity, String.class);

        String body = resp.getBody();
        if (body == null || body.isBlank()) {
            log.warn("[YSK][Task {}] Empty getRecognition response", taskId);
            return objectMapper.createObjectNode();
        }
        log.debug("[YSK][Task {}] Raw getRecognition NDJSON ({} chars):\n{}", taskId, body.length(), body);

        // finalIndex is per-channel — use (channelTag, finalIndex) as composite key to avoid collisions
        record SegKey(String channel, int finalIndex) {}

        Map<SegKey, JsonNode> normalizedAlts = new java.util.LinkedHashMap<>();
        Map<SegKey, JsonNode> rawAlts        = new java.util.LinkedHashMap<>();
        Map<SegKey, String>   speakers       = new java.util.LinkedHashMap<>();
        Map<SegKey, Long>     segStartMs     = new java.util.LinkedHashMap<>();

        for (String line : body.split("\n")) {
            line = line.trim();
            if (line.isEmpty()) continue;
            try {
                JsonNode r = objectMapper.readTree(line).path("result");
                String channel = r.path("channelTag").asText("0");
                // speakerTag: present for mono diarization; absent for stereo (fall back to channelTag)
                String speaker = r.path("speakerTag").asText(null);
                if (speaker == null || speaker.isBlank()) speaker = channel;

                if (r.has("finalRefinement")) {
                    int idx = r.path("finalRefinement").path("finalIndex").asInt(0);
                    SegKey key = new SegKey(channel, idx);
                    JsonNode alts = r.path("finalRefinement").path("normalizedText").path("alternatives");
                    if (alts.isArray() && !alts.isEmpty()) {
                        normalizedAlts.put(key, alts);
                        speakers.putIfAbsent(key, speaker);
                        segStartMs.putIfAbsent(key, firstWordStartMs(alts));
                    }
                }
                if (r.has("final")) {
                    int idx = r.path("audioCursors").path("finalIndex").asInt(0);
                    SegKey key = new SegKey(channel, idx);
                    JsonNode alts = r.path("final").path("alternatives");
                    if (alts.isArray() && !alts.isEmpty()) {
                        rawAlts.put(key, alts);
                        speakers.putIfAbsent(key, speaker);
                        segStartMs.putIfAbsent(key, firstWordStartMs(alts));
                    }
                }
            } catch (Exception e) {
                log.warn("[YSK][Task {}] NDJSON parse error: {}", taskId, e.getMessage());
            }
        }

        // Merge keys from both maps, prefer normalizedAlts, sort by first-word startTimeMs
        java.util.Set<SegKey> allKeys = new java.util.LinkedHashSet<>();
        allKeys.addAll(normalizedAlts.keySet());
        allKeys.addAll(rawAlts.keySet());

        List<SegKey> sortedKeys = allKeys.stream()
                .sorted(java.util.Comparator.comparingLong(k -> segStartMs.getOrDefault(k, 0L)))
                .collect(java.util.stream.Collectors.toList());

        ArrayNode chunksArray = objectMapper.createArrayNode();
        for (SegKey key : sortedKeys) {
            JsonNode alts = normalizedAlts.containsKey(key) ? normalizedAlts.get(key) : rawAlts.get(key);
            if (alts == null) continue;

            ArrayNode normalizedAltsArray = objectMapper.createArrayNode();
            for (JsonNode alt : alts) {
                ObjectNode normAlt = objectMapper.createObjectNode();
                normAlt.put("confidence", alt.path("confidence").asDouble(1.0));

                ArrayNode normWords = objectMapper.createArrayNode();
                for (JsonNode w : alt.path("words")) {
                    ObjectNode nw = objectMapper.createObjectNode();
                    nw.put("text", w.path("text").asText());
                    nw.put("startTime", msToSeconds(w.path("startTimeMs").asLong(0)));
                    nw.put("endTime",   msToSeconds(w.path("endTimeMs").asLong(0)));
                    normWords.add(nw);
                }
                normAlt.set("words", normWords);
                normalizedAltsArray.add(normAlt);
            }

            ObjectNode chunk = objectMapper.createObjectNode();
            chunk.put("speakerTag", speakers.getOrDefault(key, key.channel()));
            chunk.set("alternatives", normalizedAltsArray);
            chunksArray.add(chunk);
        }

        log.info("[YSK][Task {}] Parsed {} segments from getRecognition", taskId, chunksArray.size());
        ObjectNode result = objectMapper.createObjectNode();
        result.set("chunks", chunksArray);
        return result;
    }

    private static String msToSeconds(long ms) {
        return (ms / 1000.0) + "s";
    }

    private static long firstWordStartMs(JsonNode alts) {
        try {
            return alts.get(0).path("words").get(0).path("startTimeMs").asLong(0);
        } catch (Exception e) {
            return 0L;
        }
    }

    // ── Polling ─────────────────────────────────────────────────────────────────

    JsonNode pollUntilDone(UUID taskId, String operationId) throws InterruptedException {
        for (int attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
            Thread.sleep(POLL_INTERVAL_MS);

            HttpHeaders pollHeaders = new HttpHeaders();
            pollHeaders.set("Authorization", "Api-Key " + apiKey);
            var pollEntity = new HttpEntity<>(pollHeaders);
            var pollResp = restTemplate.exchange(
                    OPERATION_URL + operationId,
                    org.springframework.http.HttpMethod.GET,
                    pollEntity, String.class);
            String response = pollResp.getBody();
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
                JsonNode responseNode = node.path("response");
                log.debug("[YSK][Task {}] Raw response keys: {}", taskId, responseNode);
                return responseNode;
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
    /**
     * Maps Yandex SpeechKit v3 RecognizeFileResponse to TranscriptResult.
     *
     * In v3: speakerTag is at chunk level (not word level); words use "text" field;
     * confidence is at alternative level. Each chunk maps directly to one paragraph.
     */
    TranscriptResult mapYandexResponse(JsonNode response) {
        try {
            JsonNode chunks = response.path("chunks");
            if (!chunks.isArray() || chunks.isEmpty()) {
                return new TranscriptResult(List.of(), List.of());
            }

            Map<String, String> speakerLabelMap = new LinkedHashMap<>();
            int speakerIndex = 0;
            List<TranscriptResult.Paragraph> paragraphs = new ArrayList<>();

            for (JsonNode chunk : chunks) {
                // v3: speakerTag is on the chunk, not individual words
                String speakerTag = chunk.path("speakerTag").asText("1");
                if (!speakerLabelMap.containsKey(speakerTag)) {
                    speakerLabelMap.put(speakerTag, "SPEAKER_" + speakerIndex++);
                }

                JsonNode alternatives = chunk.path("alternatives");
                if (!alternatives.isArray() || alternatives.isEmpty()) continue;

                JsonNode best = alternatives.get(0);
                // v3: confidence is at alternative level
                double confidence = best.path("confidence").asDouble(1.0);
                JsonNode words = best.path("words");
                if (!words.isArray() || words.isEmpty()) continue;

                List<TranscriptResult.Word> wordList = new ArrayList<>();
                for (JsonNode w : words) {
                    // v3: word text field is "text" (v2 used "word")
                    String text = w.path("text").asText();
                    double start = parseYandexTime(w.path("startTime").asText("0s"));
                    double end = parseYandexTime(w.path("endTime").asText("0s"));
                    wordList.add(new TranscriptResult.Word(text, start, end, confidence));
                }

                paragraphs.add(buildParagraph(speakerLabelMap.get(speakerTag), wordList));
            }

            if (paragraphs.isEmpty()) {
                return new TranscriptResult(List.of(), List.of());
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

    static String detectContainerAudioType(Path path) {
        String name = path.getFileName().toString().toLowerCase();
        if (name.endsWith(".mp3"))  return "MP3";
        if (name.endsWith(".wav"))  return "WAV";
        if (name.endsWith(".ogg") || name.endsWith(".opus")) return "OGG_OPUS";
        // v3 containerAudio supports only MP3, WAV, OGG_OPUS; FLAC falls back to MP3
        return "MP3";
    }

    private long getFileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            return -1;
        }
    }
}
