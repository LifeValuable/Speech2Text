package com.transcriber.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.config.SecurityConfig;
import com.transcriber.model.Task;
import com.transcriber.security.JwtTokenProvider;
import com.transcriber.security.UserPrincipal;
import com.transcriber.service.TaskService;
import com.transcriber.service.YandexSpeechKitService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = TaskController.class)
@Import(SecurityConfig.class)
class TaskControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TaskService taskService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private YandexSpeechKitService yandexService;

    @Autowired
    private ObjectMapper objectMapper;

    private final UUID testUserId = UUID.randomUUID();
    private static final String TEST_EMAIL = "test@example.com";
    private Task testTask;

    @BeforeEach
    void setUp() {
        testTask = new Task();
        testTask.setId(UUID.randomUUID());
        testTask.setOriginalFilename("audio.mp3");
        testTask.setStatus("PROCESSING");

        UserPrincipal principal = new UserPrincipal(testUserId, TEST_EMAIL, "USER", null);
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(principal, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    void uploadFile_ShouldReturnTaskId() throws Exception {
        when(taskService.createTask(any(UUID.class), anyString(), anyString(), any())).thenReturn(testTask);

        MockMultipartFile file = new MockMultipartFile("file", "audio.mp3", "audio/mpeg", "test".getBytes());

        mockMvc.perform(multipart("/api/tasks").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskId").value(testTask.getId().toString()))
                .andExpect(jsonPath("$.status").value("PROCESSING"));
    }

    @Test
    void getTask_ShouldReturnTask() throws Exception {
        when(taskService.getTaskForUser(testTask.getId(), testUserId)).thenReturn(testTask);

        mockMvc.perform(get("/api/tasks/{taskId}", testTask.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskId").value(testTask.getId().toString()))
                .andExpect(jsonPath("$.status").value("PROCESSING"));
    }

    @Test
    void deleteTask_ShouldReturnOk() throws Exception {
        mockMvc.perform(delete("/api/tasks/{taskId}", testTask.getId()))
                .andExpect(status().isOk());
    }

    @Test
    void getAudio_ShouldReturnAudioFile() throws Exception {
        // Создаём реальный временный файл
        Path testFile = Path.of("uploads", testTask.getId().toString(), "test-audio.mp3");
        Files.createDirectories(testFile.getParent());
        Files.write(testFile, "fake audio".getBytes());

        // Путь в задаче должен совпадать с реальным расположением файла
        testTask.setAudioPath(testFile.toString());
        when(taskService.getTaskForUser(testTask.getId(), testUserId)).thenReturn(testTask);

        mockMvc.perform(get("/api/tasks/{taskId}/audio", testTask.getId()))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "audio/mpeg"));

        // Удаляем временный файл после проверки
        Files.deleteIfExists(testFile);
    }

    @Test
    void uploadFilePublic_ShouldReturnPendingAuthStatus_AndNotTriggerDeepgram() throws Exception {
        Task anonymousTask = new Task();
        anonymousTask.setId(UUID.randomUUID());
        anonymousTask.setStatus("PENDING_AUTH");
        when(taskService.createAnonymousTask(anyString(), anyString(), any())).thenReturn(anonymousTask);

        MockMultipartFile file = new MockMultipartFile("file", "audio.mp3", "audio/mpeg", "test".getBytes());

        mockMvc.perform(multipart("/api/tasks/public").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskId").value(anonymousTask.getId().toString()))
                .andExpect(jsonPath("$.status").value("PENDING_AUTH"));

        verify(yandexService, never()).transcribe(any(), anyString(), any());
    }

    @Test
    void getPublicTaskStatus_WithAuth_ShouldClaimAndStartDeepgram() throws Exception {
        Task pendingTask = new Task();
        pendingTask.setId(UUID.randomUUID());
        pendingTask.setStatus("PENDING_AUTH");
        pendingTask.setAudioPath("uploads/" + pendingTask.getId() + "/audio.mp3");

        when(taskService.claimAndGetTask(pendingTask.getId(), testUserId)).thenReturn(Optional.of(pendingTask));

        mockMvc.perform(get("/api/tasks/public/{taskId}", pendingTask.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PROCESSING"));

        verify(taskService).updateTaskStatus(pendingTask.getId(), "PROCESSING", null);
        verify(yandexService).transcribe(eq(pendingTask.getId()), anyString(), any());
    }

    @Test
    void getPublicTaskStatus_WithAuth_AlreadyProcessing_ShouldNotRetriggerDeepgram() throws Exception {
        Task processingTask = new Task();
        processingTask.setId(UUID.randomUUID());
        processingTask.setStatus("PROCESSING");

        when(taskService.claimAndGetTask(processingTask.getId(), testUserId)).thenReturn(Optional.of(processingTask));

        mockMvc.perform(get("/api/tasks/public/{taskId}", processingTask.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PROCESSING"));

        verify(yandexService, never()).transcribe(any(), anyString(), any());
    }

    @Test
    void getPublicTaskStatus_WithoutAuth_ShouldReturnAnonymousTask() throws Exception {
        SecurityContextHolder.clearContext();

        Task anonymousTask = new Task();
        anonymousTask.setId(UUID.randomUUID());
        anonymousTask.setStatus("PENDING_AUTH");
        when(taskService.getAnonymousTask(anonymousTask.getId())).thenReturn(Optional.of(anonymousTask));

        mockMvc.perform(get("/api/tasks/public/{taskId}", anonymousTask.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_AUTH"));

        verify(yandexService, never()).transcribe(any(), anyString(), any());
    }

    @Test
    void getExtension_ShouldReturnExtension() throws Exception {
        var method = TaskController.class.getDeclaredMethod("getExtension", String.class);
        method.setAccessible(true);
        TaskController controller = new TaskController(taskService, yandexService);

        assertThat(method.invoke(controller, "file.mp3")).isEqualTo(".mp3");
        assertThat(method.invoke(controller, "noextension")).isEqualTo("");
        assertThat(method.invoke(controller, (Object) null)).isEqualTo("");
    }
}