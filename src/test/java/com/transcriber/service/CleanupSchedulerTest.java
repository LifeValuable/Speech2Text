package com.transcriber.service;

import com.transcriber.model.Task;
import com.transcriber.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CleanupSchedulerTest {

    @Mock
    private TaskService taskService;

    @InjectMocks
    private CleanupScheduler scheduler;

    private Task anonymousTask;
    private Task authenticatedTask;

    @BeforeEach
    void setUp() {
        anonymousTask = new Task();
        anonymousTask.setId(UUID.randomUUID());
        anonymousTask.setAudioPath("/tmp/uploads/" + anonymousTask.getId() + "/audio.mp3");

        User user = new User();
        user.setId(UUID.randomUUID());

        authenticatedTask = new Task();
        authenticatedTask.setId(UUID.randomUUID());
        authenticatedTask.setAudioPath("/tmp/uploads/" + authenticatedTask.getId() + "/audio.mp3");
        authenticatedTask.setUser(user);
    }

    @Test
    void shouldDeleteAnonymousTasksCompletely() {
        when(taskService.getAnonymousTasksOlderThan(any(Instant.class))).thenReturn(List.of(anonymousTask));
        when(taskService.getAuthenticatedTasksWithAudioOlderThan(any(Instant.class))).thenReturn(List.of());

        scheduler.cleanupOldTasks();

        verify(taskService).deleteTaskSilently(anonymousTask.getId());
        verify(taskService, never()).markAudioDeleted(any());
    }

    @Test
    void shouldDeleteOnlyAudioForAuthenticatedTasks() {
        when(taskService.getAnonymousTasksOlderThan(any(Instant.class))).thenReturn(List.of());
        when(taskService.getAuthenticatedTasksWithAudioOlderThan(any(Instant.class))).thenReturn(List.of(authenticatedTask));

        scheduler.cleanupOldTasks();

        verify(taskService).markAudioDeleted(authenticatedTask.getId());
        verify(taskService, never()).deleteTaskSilently(any());
    }

    @Test
    void shouldHandleEmptyLists() {
        when(taskService.getAnonymousTasksOlderThan(any(Instant.class))).thenReturn(List.of());
        when(taskService.getAuthenticatedTasksWithAudioOlderThan(any(Instant.class))).thenReturn(List.of());

        scheduler.cleanupOldTasks();

        verify(taskService, never()).deleteTaskSilently(any());
        verify(taskService, never()).markAudioDeleted(any());
    }

    @Test
    void shouldContinueProcessingAfterIOException() {
        Task badTask = new Task();
        badTask.setId(UUID.randomUUID());
        badTask.setAudioPath("/invalid/path/audio.mp3");

        when(taskService.getAnonymousTasksOlderThan(any(Instant.class))).thenReturn(List.of(badTask, anonymousTask));
        when(taskService.getAuthenticatedTasksWithAudioOlderThan(any(Instant.class))).thenReturn(List.of());

        scheduler.cleanupOldTasks();

        verify(taskService).deleteTaskSilently(badTask.getId());
        verify(taskService).deleteTaskSilently(anonymousTask.getId());
    }
}
