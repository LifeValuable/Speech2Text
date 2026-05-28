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

    @TempDir
    Path tempDir;

    private YandexSpeechKitService service;
    private UUID taskId;
    private Path audioFile;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() throws Exception {
        service = new YandexSpeechKitService("test-api-key", transcriptMapper, taskService, restTemplate);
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

        String opId = service.submitRecognitionJob(audioFile);

        assertThat(opId).isEqualTo("op-abc123");
    }

    @Test
    void submitRecognitionJob_throwsOnEmptyResponse() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("");

        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class,
                () -> service.submitRecognitionJob(audioFile));
    }

    @Test
    void submitRecognitionJob_throwsOnMissingId() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("{}");

        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class,
                () -> service.submitRecognitionJob(audioFile));
    }

    // ── pollUntilDone ───────────────────────────────────────────────────────────

    @Test
    void pollUntilDone_returnsResponseWhenDone() throws Exception {
        String doneResponse = buildOperationResponse(true, buildYandexChunks());
        when(restTemplate.getForObject(anyString(), eq(String.class))).thenReturn(doneResponse);

        var result = service.pollUntilDone(taskId, "op-123");

        assertThat(result).isNotNull();
        assertThat(result.has("chunks")).isTrue();
    }

    @Test
    void pollUntilDone_throwsWhenOperationHasError() throws Exception {
        String errorResp = "{\"done\":true,\"error\":{\"code\":3,\"message\":\"Quota exceeded\"}}";
        when(restTemplate.getForObject(anyString(), eq(String.class))).thenReturn(errorResp);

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
        ArrayNode alternatives = chunk.putArray("alternatives");
        ObjectNode best = alternatives.addObject();
        ArrayNode words = best.putArray("words");

        addWord(words, "hello", "0s", "0.5s", "1");
        addWord(words, "world", "0.5s", "1s", "1");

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
        ObjectNode chunk = chunks.addObject();
        ArrayNode alternatives = chunk.putArray("alternatives");
        ObjectNode best = alternatives.addObject();
        ArrayNode words = best.putArray("words");

        // A B A — three speaker switches → three paragraphs
        addWord(words, "hi", "0s", "1s", "1");
        addWord(words, "bye", "1s", "2s", "2");
        addWord(words, "again", "2s", "3s", "1");

        TranscriptResult result = service.mapYandexResponse(response);

        assertThat(result.paragraphs()).hasSize(3);
    }

    @Test
    void mapYandexResponse_setsCorrectTimestamps() throws Exception {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");
        ObjectNode chunk = chunks.addObject();
        ArrayNode alternatives = chunk.putArray("alternatives");
        ObjectNode best = alternatives.addObject();
        ArrayNode words = best.putArray("words");

        addWord(words, "test", "0.160s", "0.500s", "1");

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

        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(submitResp);
        doReturn(buildYandexChunks()).when(spyService).pollUntilDone(eq(taskId), eq("op-1"));

        spyService.transcribe(taskId, audioFile.toString());

        verify(taskService).updateTaskStatus(
                eq(taskId),
                eq("COMPLETED"),
                eq(audioFile.getParent().resolve("transcript.json").toString()),
                any());
    }

    @Test
    void transcribe_failsOnSubmissionError() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class)))
                .thenThrow(new RuntimeException("Connection refused"));

        service.transcribe(taskId, audioFile.toString());

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsOnEmptySubmitResponse() throws Exception {
        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn("");

        service.transcribe(taskId, audioFile.toString());

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsWhenPollingReturnsNull() throws Exception {
        YandexSpeechKitService spyService = spy(service);
        String submitResp = "{\"id\":\"op-timeout\"}";

        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn(submitResp);
        doReturn(null).when(spyService).pollUntilDone(eq(taskId), eq("op-timeout"));

        spyService.transcribe(taskId, audioFile.toString());

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void transcribe_failsWhenPollingThrows() throws Exception {
        YandexSpeechKitService spyService = spy(service);
        String submitResp = "{\"id\":\"op-err\"}";

        when(restTemplate.postForObject(anyString(), any(), eq(String.class))).thenReturn(submitResp);
        doThrow(new RuntimeException("Operation failed: Quota exceeded"))
                .when(spyService).pollUntilDone(eq(taskId), eq("op-err"));

        spyService.transcribe(taskId, audioFile.toString());

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    // ── helpers ──────────────────────────────────────────────────────────────────

    private ObjectNode buildYandexChunks() {
        ObjectNode response = objectMapper.createObjectNode();
        ArrayNode chunks = response.putArray("chunks");

        // Chunk 1: speaker 1
        ObjectNode chunk1 = chunks.addObject();
        ArrayNode alts1 = chunk1.putArray("alternatives");
        ObjectNode best1 = alts1.addObject();
        ArrayNode words1 = best1.putArray("words");
        addWord(words1, "hello", "0s", "1s", "1");
        addWord(words1, "world", "1s", "2s", "1");

        // Chunk 2: speaker 2
        ObjectNode chunk2 = chunks.addObject();
        ArrayNode alts2 = chunk2.putArray("alternatives");
        ObjectNode best2 = alts2.addObject();
        ArrayNode words2 = best2.putArray("words");
        addWord(words2, "bye", "2s", "3s", "2");

        return response;
    }

    private String buildOperationResponse(boolean done, ObjectNode responsePayload) throws Exception {
        ObjectNode op = objectMapper.createObjectNode();
        op.put("done", done);
        op.set("response", responsePayload);
        return objectMapper.writeValueAsString(op);
    }

    private void addWord(ArrayNode words, String text, String start, String end, String speakerTag) {
        ObjectNode word = words.addObject();
        word.put("word", text);
        word.put("startTime", start);
        word.put("endTime", end);
        word.put("confidence", 0.99);
        word.put("speakerTag", speakerTag);
    }
}
