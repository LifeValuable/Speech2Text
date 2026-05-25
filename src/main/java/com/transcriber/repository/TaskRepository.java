package com.transcriber.repository;

import com.transcriber.model.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TaskRepository extends JpaRepository<Task, UUID> {
    Page<Task> findByUserIdAndDeletedAtIsNullOrderByCreatedAtDesc(UUID userId, Pageable pageable);
    long countByUserIdAndCreatedAtAfter(UUID userId, Instant after);
    Optional<Task> findByIdAndUserIdAndDeletedAtIsNull(UUID id, UUID userId);
    List<Task> findByCreatedAtBefore(Instant cutoff);
    List<Task> findByUserIsNullAndCreatedAtBefore(Instant cutoff);
    List<Task> findByUserIsNotNullAndCreatedAtBeforeAndAudioDeletedAtIsNull(Instant cutoff);
    List<Task> findByUserId(UUID userId);

    // --- Admin / metrics ---
    Page<Task> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Task> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
    long countByStatus(String status);
    long countByCreatedAtAfter(Instant after);
}
