package com.transcriber.repository;

import com.transcriber.model.Task;
import com.transcriber.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class TaskRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private TaskRepository taskRepository;

    private User user;
    private Task task1, task2, task3;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setEmail("taskuser@example.com");
        user.setPasswordHash("hash");
        entityManager.persistAndFlush(user);

        task1 = new Task();
        task1.setUser(user);
        task1.setOriginalFilename("audio1.mp3");
        task1.setAudioPath("/uploads/audio1.mp3");
        task1.setStatus("COMPLETED");
        task1.setCreatedAt(Instant.now().minus(1, ChronoUnit.DAYS));
        entityManager.persistAndFlush(task1);

        task2 = new Task();
        task2.setUser(user);
        task2.setOriginalFilename("audio2.mp3");
        task2.setAudioPath("/uploads/audio2.mp3");
        task2.setStatus("PROCESSING");
        entityManager.persistAndFlush(task2);

        task3 = new Task();
        task3.setUser(null); // анонимная задача
        task3.setOriginalFilename("audio3.mp3");
        task3.setAudioPath("/uploads/audio3.mp3");
        task3.setStatus("PENDING");
        entityManager.persistAndFlush(task3);
    }

    @Test
    void findByUserId_ShouldReturnTasksOrderedByCreatedAtDesc() {
        Page<Task> page = taskRepository.findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(user.getId(), PageRequest.of(0, 10));
        assertThat(page.getContent()).hasSize(2);
        assertThat(page.getContent().get(0).getOriginalFilename()).isEqualTo("audio2.mp3"); // новее
        assertThat(page.getContent().get(1).getOriginalFilename()).isEqualTo("audio1.mp3");
    }

    @Test
    void countByUserIdAndCreatedAtAfter_ShouldReturnCorrectCount() {
        Instant startOfMonth = Instant.now().minus(30, ChronoUnit.DAYS);
        long count = taskRepository.countByUserIdAndCreatedAtAfter(user.getId(), startOfMonth);
        assertThat(count).isEqualTo(2);
    }

    @Test
    void findByIdAndUserIdAndDeletedAtIsNull_ShouldReturnTask_WhenOwner() {
        Optional<Task> found = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(task1.getId(), user.getId());
        assertThat(found).isPresent();
        assertThat(found.get().getOriginalFilename()).isEqualTo("audio1.mp3");
    }

    @Test
    void findByIdAndUserIdAndDeletedAtIsNull_ShouldReturnEmpty_WhenNotOwner() {
        UUID otherUserId = UUID.randomUUID();
        Optional<Task> found = taskRepository.findByIdAndUserIdAndDeletedAtIsNull(task1.getId(), otherUserId);
        assertThat(found).isEmpty();
    }

    @Test
    void softDelete_ShouldHideTask_ButCountStillIncludes() {
        task1.setDeletedAt(Instant.now());
        taskRepository.save(task1);
        entityManager.flush();

        Page<Task> page = taskRepository.findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(user.getId(), PageRequest.of(0, 10));
        assertThat(page.getContent()).hasSize(1);

        long count = taskRepository.countByUserIdAndCreatedAtAfter(user.getId(), Instant.now().minus(30, ChronoUnit.DAYS));
        assertThat(count).isEqualTo(2); // deleted task still counts toward limit
    }
}