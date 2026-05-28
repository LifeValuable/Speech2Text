package com.transcriber.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpEntity;
import org.springframework.web.client.RestTemplate;

import com.transcriber.model.TranscriptResult;

@ExtendWith(MockitoExtension.class)
class DeepgramServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @Mock
    private TranscriptMapper transcriptMapper;

    @Mock
    private TaskService taskService;

    @InjectMocks
    private DeepgramService deepgramService;

    @TempDir
    Path tempDir;

    private UUID taskId;
    private Path audioFile;

    @BeforeEach
    void setUp() throws Exception {
        taskId = UUID.randomUUID();
        audioFile = tempDir.resolve("test-audio.mp3");
        Files.write(audioFile, "fake audio data".getBytes());

        // Подменяем restTemplate, так как в конструкторе он создаётся через RestTemplateBuilder
        deepgramService = new DeepgramService("test-api-key", transcriptMapper, taskService);
        // Внедряем мок рефлексией (или можно создать конструктор с пакетным доступом)
        setField(deepgramService, "restTemplate", restTemplate);
    }

    @Test
    void shouldCompleteTranscriptionSuccessfully() throws Exception {
        String mockResponse = "{\"results\":{\"utterances\":[]}}";
        TranscriptResult mockTranscript = new TranscriptResult(List.of("Speaker A"), List.of());

        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(mockResponse);
        when(transcriptMapper.map(mockResponse)).thenReturn(mockTranscript);

        deepgramService.transcribe(taskId, audioFile.toString());

        // Ждём завершения асинхронного метода (в тесте он выполняется синхронно)
        Thread.sleep(100);

        verify(taskService).updateTaskStatus(eq(taskId), eq("COMPLETED"), eq(audioFile.getParent().resolve("transcript.json").toString()), any());
        verify(transcriptMapper).map(mockResponse);
    }

    @Test
    void shouldHandleEmptyResponse() throws Exception {
        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn("");

        deepgramService.transcribe(taskId, audioFile.toString());
        Thread.sleep(100);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void shouldHandleFailedMapping() throws Exception {
        String mockResponse = "{\"results\":{}}";
        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(mockResponse);
        when(transcriptMapper.map(mockResponse)).thenReturn(null);

        deepgramService.transcribe(taskId, audioFile.toString());
        Thread.sleep(100);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    @Test
    void shouldHandleException() throws Exception {
        when(restTemplate.postForObject(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenThrow(new RuntimeException("Network error"));

        deepgramService.transcribe(taskId, audioFile.toString());
        Thread.sleep(100);

        verify(taskService).updateTaskStatus(taskId, "FAILED", null);
    }

    // Вспомогательный метод для подмены поля (избегаем сложного конструктора)
    private void setField(Object target, String fieldName, Object value) {
        try {
            var field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}