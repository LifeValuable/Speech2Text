package com.transcriber.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.transcriber.model.TranscriptResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.web.client.RestTemplate;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.spy;

@ExtendWith(MockitoExtension.class)
class YandexSpeechKitServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private TranscriptMapper transcriptMapper;

    @Mock
    private TaskService taskService;

    @Mock
    private YandexStorageService storageService;

    @TempDir
    Path tempDir;

    private YandexSpeechKitService service;
    private UUID taskId;
    private Path audioFile;
    private final ObjectMapper objectMapper = new ObjectMapper();

    static final String TEST_AUDIO_URI = "https://storage.yandexcloud.net/test-bucket/audio/test.mp3";

    @BeforeEach
    void setUp() throws Exception {
        service = new YandexSpeechKitService("test-api-key", transcriptMapper, taskService, storageService, restTemplate);
        taskId = UUID.randomUUID();
        audioFile = tempDir.resolve("test.mp3");
        Files.write(audioFile, "fake audio".getBytes());
    }

    // ── submitRecognitionJob ────────────────────────────────────────────────────

    @Test
    void submitRecognitionJob_returnsOperationId() throws Exception {
        String submitResponse = "{\"id\":\"op-abc123\",\"description\":\"STT v2 async recognition\"}";
        when(restTemplate.postForObject(eq(YandexSpeechKitService.RECOGNIZE_URL), any(HttpEntity.class), eq(String.class)))
                .thenReturn(submitResponse);

        String opId = service.submitRecognitionJob(TEST_AUDIO_URI, "MP3", null);

        assertThat(opId).isEqualTo("op-abc123");
    }

    @Test
    void submitRecognitionJob_requestBodyContainsV3Fields() throws Exception {
        String submitResponse = "{\"id\":\"op-v3\"}";
        var captor = org.mockito.ArgumentCaptor.forClass(HttpEntity.class);
        when(restTemplate.postForObject(eq(YandexSpeechKitService.RECOGNIZE_URL), captor.capture(), eq(String.class)))
                .thenReturn(submitResponse);

        service.submitRecognitionJob(TEST_AUDIO_URI, "MP3", null);

        String body = (String) captor.getValue().getBody();
        assertThat(body).contains("recognitionModel");
        assertThat(body).contains("containerAudioType");
        assertThat(body).contains("speakerLabeling");
        assertThat(body).contains("TEXT_NORMALIZATION_ENABLED");
        assertThat(body).doesNotContain("languageRestriction");
    }

    @Test
    void submitRecognitionJob_requestBodyContainsLanguageRestriction() throws Exception {
        String submitResponse = "{\"id\":\"op-lang\"}";
        var captor = org.mockito.ArgumentCaptor.forClass(HttpEntity.class);
        when(restTemplate.postForObject(eq(YandexSpeechKitService.RECOGNIZE_URL), captor.capture(), eq(String.class)))
                .thenReturn(submitResponse);

        service.submitRecognitionJob(TEST_AUDIO_URI, "MP3", "ru-RU");

        String body = (String) captor.getValue().getBody();
        assertThat(body).contains("languageRestriction");
        assertThat(body).contains("ru-RU");
        assertThat(body).contains("\"literatureText\":true");
    }

    @Test
    void submitRecognitionJob_throwsOnEmptyResponse() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("");

        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class,
                () -> service.submitRecognitionJob(TEST_AUDIO_URI, "MP3", null));
    }

    @Test
    void submitRecognitionJob_throwsOnMissingId() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("{}");

        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class,
                () -> service.submitRecognitionJob(TEST_AUDIO_URI, "MP3", null));
    }

    // ── pollUntilDone ───────────────────────────────────────────────────────────

    @Test
    void pollUntilDone_returnsResponseWhenDone() throws Exception {
        String doneResponse = buildOperationResponse(true, buildYandexChunks());
        when(restTemplate.exchange(anyString(), eq(org.springframework.http.HttpMethod.GET),
                any(HttpEntity.class), eq(String.class)))
                .thenReturn(org.springframework.http.ResponseEntity.ok(doneResponse));

        var result = service.pollUntilDone(taskId, "op-123");

        assertThat(result).isNotNull();
        assertThat(result.has("chunks")).isTrue();
    }

    @Test
    void pollUntilDone_throwsWhenOperationHasError() throws Exception {
        String errorResp = "{\"done\":true,\"error\":{\"code\":3,\"message\":\"Quota exceeded\"}}";
        when(restTemplate.exchange(anyString(), eq(org.springframework.http.HttpMethod.GET),
                any(HttpEntity.class), eq(String.class)))
                .thenReturn(org.springframework.http.ResponseEntity.ok(errorResp));

        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class,
                () -> service.pollUntilDone(taskId, "op-error"));
    }

    // ── mapYandexResponse ───────────────────────────────────────────────────────

    @Test
    void mapYandexResponse_mapsChunksToTranscript() throws Exception {
        ObjectNode response = buildYandexChunks();

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result).isNotNull();
        assertThat(result.speakers()).containsExactlyInAnyOrder("SPEAKER_0", "SPEAKER_1");
        assertThat(result.paragraphs()).hasSize(2);
    }

    @Test
    void mapYandexResponse_singleSpeakerGroupedIntoOneParagraph() throws Exception {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");

        ObjectNode chunk = chunks.addObject();
        chunk.put("speakerTag", "1");
        ArrayNode alternatives = chunk.putArray("alternatives");
        ObjectNode best = alternatives.addObject();
        best.put("confidence", 0.99);
        ArrayNode words = best.putArray("words");

        addWord(words, "hello", "0s", "0.5s");
        addWord(words, "world", "0.5s", "1s");

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result.paragraphs()).hasSize(1);
        assertThat(result.paragraphs().get(0).words()).hasSize(2);
        assertThat(result.speakers()).containsExactly("SPEAKER_0");
    }

    @Test
    void mapYandexResponse_returnsEmptyResultForEmptyChunks() throws Exception {
        ObjectNode response = objectMapper.createObjectNode();
        response.putArray("chunks");

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result.paragraphs()).isEmpty();
        assertThat(result.speakers()).isEmpty();
    }

    @Test
    void mapYandexResponse_separatesConsecutiveSpeakerSwitches() throws Exception {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");

        // v3: each chunk is one speaker segment
        for (String[] seg : new String[][]{{"1","0s","1s","hi"}, {"2","1s","2s","bye"}, {"1","2s","3s","again"}}) {
            ObjectNode chunk = chunks.addObject();
            chunk.put("speakerTag", seg[0]);
            ObjectNode best = chunk.putArray("alternatives").addObject();
            best.put("confidence", 0.99);
            addWord(best.putArray("words"), seg[3], seg[1], seg[2]);
        }

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result.paragraphs()).hasSize(3);
    }

    @Test
    void mapYandexResponse_setsCorrectTimestamps() throws Exception {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");
        ObjectNode chunk = chunks.addObject();
        chunk.put("speakerTag", "1");
        ObjectNode best = chunk.putArray("alternatives").addObject();
        best.put("confidence", 0.99);
        addWord(best.putArray("words"), "test", "0.160s", "0.500s");

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result.paragraphs()).hasSize(1);
        TranscriptResult.Word word = result.paragraphs().get(0).words().get(0);
        assertThat(word.word()).isEqualTo("test");
        assertThat(word.start()).isEqualTo(0.16, org.assertj.core.api.Assertions.within(0.001));
        assertThat(word.end()).isEqualTo(0.5, org.assertj.core.api.Assertions.within(0.001));
    }

    // ── parseYandexTime ─────────────────────────────────────────────────────────

    @Test
    void parseYandexTime_parsesIntegerSeconds() {
        assertThat(YandexSpeechKitService.parseYandexTime("2s")).isEqualTo(2.0);
    }

    @Test
    void parseYandexTime_parsesDecimalSeconds() {
        assertThat(YandexSpeechKitService.parseYandexTime("0.160s"))
                .isEqualTo(0.16, org.assertj.core.api.Assertions.within(0.001));
    }

    @Test
    void parseYandexTime_returnsZeroForNull() {
        assertThat(YandexSpeechKitService.parseYandexTime(null)).isEqualTo(0.0);
    }

    @Test
    void parseYandexTime_returnsZeroForBlank() {
        assertThat(YandexSpeechKitService.parseYandexTime("")).isEqualTo(0.0);
    }

    @Test
    void parseYandexTime_returnsZeroForInvalidFormat() {
        assertThat(YandexSpeechKitService.parseYandexTime("invalid")).isEqualTo(0.0);
    }

    // ── transcribe (integration) ────────────────────────────────────────────────
    // Use spy to short-circuit the 5-second polling sleep in unit tests.

    @Test
    void transcribe_completesSuccessfully() throws Exception {
        YandexSpeechKitService spyService = spy(service);
        String submitResp = "{\"id\":\"op-1\"}";
        ObjectNode fakeResult = objectMapper.createObjectNode();
        fakeResult.set("chunks", buildYandexChunks().get("chunks"));

        when(storageService.upload(any(Path.class))).thenReturn(TEST_AUDIO_URI);
        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(submitResp);
        // pollUntilDone must return non-null to avoid "timed out" check
        doReturn(objectMapper.createObjectNode()).when(spyService).pollUntilDone(eq(taskId), eq("op-1"));
        doReturn(fakeResult).when(spyService).fetchRecognitionResult(eq(taskId), eq("op-1"));

        spyService.transcribe(taskId, audioFile.toString(), null);

        verify(taskService).updateTaskStatus(
                eq(taskId),
                eq("COMPLETED"),
                eq(audioFile.getParent().resolve("transcript.json").toString()),
                any());
        verify(storageService).deleteByUri(TEST_AUDIO_URI);
    }

    @Test
    void transcribe_failsOnSubmissionError() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class)))
                .thenThrow(new RuntimeException("Connection refused"));

        service.transcribe(taskId, audioFile.toString(), null);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsOnEmptySubmitResponse() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("");

        service.transcribe(taskId, audioFile.toString(), null);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsWhenPollingReturnsNull() throws Exception {
        YandexSpeechKitService spyService = spy(service);
        String submitResp = "{\"id\":\"op-timeout\"}";

        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn(submitResp);
        doReturn(null).when(spyService).pollUntilDone(eq(taskId), eq("op-timeout"));

        spyService.transcribe(taskId, audioFile.toString(), null);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsWhenPollingThrows() throws Exception {
        YandexSpeechKitService spyService = spy(service);
        String submitResp = "{\"id\":\"op-err\"}";

        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn(submitResp);
        doThrow(new RuntimeException("Operation failed: Quota exceeded"))
                .when(spyService).pollUntilDone(eq(taskId), eq("op-err"));

        spyService.transcribe(taskId, audioFile.toString(), null);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    // ── detectContainerAudioType ────────────────────────────────────────────────

    @Test
    void detectContainerAudioType_mp3() {
        assertThat(YandexSpeechKitService.detectContainerAudioType(Path.of("audio.mp3"))).isEqualTo("MP3");
    }

    @Test
    void detectContainerAudioType_wav() {
        assertThat(YandexSpeechKitService.detectContainerAudioType(Path.of("audio.wav"))).isEqualTo("WAV");
    }

    @Test
    void detectContainerAudioType_ogg() {
        assertThat(YandexSpeechKitService.detectContainerAudioType(Path.of("audio.ogg"))).isEqualTo("OGG_OPUS");
    }

    @Test
    void detectContainerAudioType_flacFallsBackToMp3() {
        assertThat(YandexSpeechKitService.detectContainerAudioType(Path.of("audio.flac"))).isEqualTo("MP3");
    }

    @Test
    void detectContainerAudioType_unknownFallsBackToMp3() {
        assertThat(YandexSpeechKitService.detectContainerAudioType(Path.of("audio.m4a"))).isEqualTo("MP3");
    }

    // ── helpers ──────────────────────────────────────────────────────────────────

    // v3 format: speakerTag at chunk level, words use "text" field, confidence at alternative level
    private ObjectNode buildYandexChunks() {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");

        // Chunk 1: speaker 1
        ObjectNode chunk1 = chunks.addObject();
        chunk1.put("speakerTag", "1");
        ArrayNode alts1 = chunk1.putArray("alternatives");
        ObjectNode best1 = alts1.addObject();
        best1.put("confidence", 0.99);
        ArrayNode words1 = best1.putArray("words");
        addWord(words1, "hello", "0s", "1s");
        addWord(words1, "world", "1s", "2s");

        // Chunk 2: speaker 2
        ObjectNode chunk2 = chunks.addObject();
        chunk2.put("speakerTag", "2");
        ArrayNode alts2 = chunk2.putArray("alternatives");
        ObjectNode best2 = alts2.addObject();
        best2.put("confidence", 0.99);
        ArrayNode words2 = best2.putArray("words");
        addWord(words2, "bye", "2s", "3s");

        return response;
    }

    private String buildOperationResponse(boolean done, ObjectNode responsePayload) throws Exception {
        ObjectNode op = objectMapper.createObjectNode();
        op.put("done", done);
        op.set("response", responsePayload);
        return objectMapper.writeValueAsString(op);
    }

    private void addWord(ArrayNode words, String text, String start, String end) {
        ObjectNode word = words.addObject();
        word.put("text", text);
        word.put("startTime", start);
        word.put("endTime", end);
    }
}
