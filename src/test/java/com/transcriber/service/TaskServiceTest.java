package com.transcriber.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.Mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import com.transcriber.config.SubscriptionProperties;
import com.transcriber.model.Task;
import com.transcriber.model.User;
import com.transcriber.repository.TaskRepository;
import com.transcriber.repository.UserRepository;
import com.transcriber.repository.TranscriptEditHistoryRepository;
import com.transcriber.service.PlanConfigService;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private com.transcriber.service.EmailService emailService;

    @Mock
    private TranscriptEditHistoryRepository historyRepository;

    @Mock
    private PlanConfigService planConfigService;

    SubscriptionProperties subscriptionProps = new SubscriptionProperties(5);

    private TaskService taskService;

    private UUID userId;
    private User user;
    private UUID taskId;
    private Task task;

    @BeforeEach
    void setUp() {
        taskService = new TaskService(taskRepository, userRepository, subscriptionProps, emailService, historyRepository, planConfigService);
        userId = UUID.randomUUID();
        user = new User();
        user.setId(userId);
        user.setEmail("test@example.com");

        task = new Task();
        taskId = UUID.randomUUID();
        task.setId(taskId);
        task.setUser(user);
        task.setOriginalFilename("audio.mp3");
        task.setStatus("PENDING");
    }

    @Test
    void createTask_ShouldSaveTask_WhenUnderLimit() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(planConfigService.getEffectiveMinutesLimit(user)).thenReturn(30);
        when(taskRepository.sumCompletedDurationMinutesByUserIdSince(any(), any())).thenReturn(10.0);
        when(taskRepository.save(any(Task.class))).thenReturn(task);

        Task result = taskService.createTask(userId, "audio.mp3", "/path/audio.mp3", null);

        assertThat(result).isNotNull();
        verify(taskRepository).save(any(Task.class));
    }

    @Test
    void createTask_ShouldThrow_WhenLimitExceeded() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(planConfigService.getEffectiveMinutesLimit(user)).thenReturn(30);
        when(taskRepository.sumCompletedDurationMinutesByUserIdSince(any(), any())).thenReturn(30.0);

        assertThatThrownBy(() -> taskService.createTask(userId, "audio.mp3", "/path/audio.mp3", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Monthly minutes limit reached");
    }

    @Test
    void createAnonymousTask_ShouldSaveTaskWithoutUser() {
        when(taskRepository.save(any(Task.class))).thenReturn(task);

        Task result = taskService.createAnonymousTask("audio.mp3", "/path/audio.mp3", null);

        assertThat(result).isNotNull();
        verify(taskRepository).save(any(Task.class));
    }

    @Test
    void getTaskById_ShouldReturnTask_WhenOwner() {
        when(taskRepository.findByIdAndUserIdAndDeletedAtIsNull(task.getId(), userId)).thenReturn(Optional.of(task));

        Task result = taskService.getTaskById(task.getId(), userId);

        assertThat(result).isNotNull();
        assertThat(result.getOriginalFilename()).isEqualTo("audio.mp3");
    }

    @Test
    void getTaskById_ShouldThrow_WhenNotOwner() {
        when(taskRepository.findByIdAndUserIdAndDeletedAtIsNull(task.getId(), userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.getTaskById(task.getId(), userId))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Task not found");
    }

    @Test
    void getUserTasks_ShouldReturnPagedTasks() {
        Page<Task> page = new PageImpl<>(List.of(task));
        when(taskRepository.findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(userId, PageRequest.of(0, 20)))
                .thenReturn(page);

        Page<Task> result = taskService.getUserTasks(userId, 0, 20);

        assertThat(result.getContent()).hasSize(1);
    }

    @Test
    void deleteTask_ShouldSoftDelete_WhenOwner() {
        when(taskRepository.findByIdAndUserIdAndDeletedAtIsNull(task.getId(), userId)).thenReturn(Optional.of(task));
        when(taskRepository.save(any(Task.class))).thenReturn(task);

        taskService.deleteTask(task.getId(), userId);

        assertThat(task.getDeletedAt()).isNotNull();
        verify(taskRepository).save(task);
    }

    @Test
    void updateTaskStatus_ShouldUpdateStatusAndTranscriptPath() {
        Task task = new Task();
        task.setId(taskId);
        task.setStatus("PROCESSING");
        when(taskRepository.findById(taskId)).thenReturn(Optional.of(task));

        taskService.updateTaskStatus(taskId, "COMPLETED", "/path/transcript.json");

        assertThat(task.getStatus()).isEqualTo("COMPLETED");
        assertThat(task.getTranscriptPath()).isEqualTo("/path/transcript.json");
        verify(taskRepository).save(task);
    }

    @Test
    void updateTaskStatus_ShouldNotSetTranscriptPath_WhenNull() {
        Task task = new Task();
        task.setId(taskId);
        task.setStatus("PROCESSING");
        when(taskRepository.findById(taskId)).thenReturn(Optional.of(task));

        taskService.updateTaskStatus(taskId, "FAILED", null);

        assertThat(task.getStatus()).isEqualTo("FAILED");
        assertThat(task.getTranscriptPath()).isNull();
        verify(taskRepository).save(task);
    }

    @Test
    void getAllTasksOlderThan_ShouldReturnOldTasks() {
        Instant cutoff = Instant.now().minus(24, ChronoUnit.HOURS);
        List<Task> expectedTasks = List.of(task);
        when(taskRepository.findByCreatedAtBefore(cutoff)).thenReturn(expectedTasks);

        List<Task> result = taskService.getAllTasksOlderThan(cutoff);

        assertThat(result).isEqualTo(expectedTasks);
    }

    @Test
    void deleteTaskSilently_ShouldDeleteTask() {
        taskService.deleteTaskSilently(taskId);

        verify(taskRepository).deleteById(taskId);
    }

    @Test
    void createAnonymousTask_ShouldUsePendingAuthStatus() {
        Task saved = new Task();
        saved.setStatus("PENDING_AUTH");
        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> {
            Task t = inv.getArgument(0);
            assertThat(t.getStatus()).isEqualTo("PENDING_AUTH");
            assertThat(t.getUser()).isNull();
            return t;
        });

        taskService.createAnonymousTask("audio.mp3", "/path/audio.mp3", null);

        verify(taskRepository).save(any(Task.class));
    }

    @Test
    void claimAndGetTask_ShouldClaimAnonymousTask() {
        Task anonymousTask = new Task();
        anonymousTask.setId(taskId);
        anonymousTask.setUser(null);
        anonymousTask.setStatus("PENDING_AUTH");

        when(taskRepository.findById(taskId)).thenReturn(Optional.of(anonymousTask));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(taskRepository.save(any(Task.class))).thenReturn(anonymousTask);

        Optional<Task> result = taskService.claimAndGetTask(taskId, userId);

        assertThat(result).isPresent();
        assertThat(anonymousTask.getUser()).isEqualTo(user);
        verify(taskRepository).save(anonymousTask);
    }

    @Test
    void claimAndGetTask_ShouldReturnTask_WhenAlreadyOwnedBySameUser() {
        task.setDeletedAt(null);
        when(taskRepository.findById(taskId)).thenReturn(Optional.of(task));

        Optional<Task> result = taskService.claimAndGetTask(taskId, userId);

        assertThat(result).isPresent();
        assertThat(result.get()).isEqualTo(task);
        verify(taskRepository, never()).save(any());
    }

    @Test
    void claimAndGetTask_ShouldReturnEmpty_WhenOwnedByAnotherUser() {
        User other = new User();
        other.setId(UUID.randomUUID());
        task.setUser(other);

        when(taskRepository.findById(taskId)).thenReturn(Optional.of(task));

        Optional<Task> result = taskService.claimAndGetTask(taskId, userId);

        assertThat(result).isEmpty();
    }

    @Test
    void claimAndGetTask_ShouldReturnEmpty_WhenTaskNotFound() {
        when(taskRepository.findById(taskId)).thenReturn(Optional.empty());

        Optional<Task> result = taskService.claimAndGetTask(taskId, userId);

        assertThat(result).isEmpty();
    }
}