package com.transcriber.repository;

import com.transcriber.model.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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
    List<Task> findTop200ByUserIdOrderByCreatedAtDesc(UUID userId);
    long countByUserIdAndStatus(UUID userId, String status);
    List<Task> findTop20ByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("SELECT COALESCE(SUM(t.duration), 0) FROM Task t WHERE t.user.id = :userId AND t.duration IS NOT NULL")
    Double sumDurationByUserId(@Param("userId") UUID userId);

    @Query("SELECT COALESCE(SUM(t.duration), 0) / 60.0 FROM Task t WHERE t.user.id = :userId AND t.createdAt >= :since AND t.status = 'COMPLETED' AND t.duration IS NOT NULL")
    Double sumCompletedDurationMinutesByUserIdSince(@Param("userId") UUID userId, @Param("since") Instant since);

    // --- Admin / metrics ---
    Page<Task> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Task> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
    long countByStatus(String status);
    long countByCreatedAtAfter(Instant after);

    @Query("SELECT COUNT(DISTINCT t.user) FROM Task t WHERE t.createdAt >= :since AND t.user IS NOT NULL")
    long countDistinctActiveUsersSince(@Param("since") Instant since);

    @Query(nativeQuery = true,
           value = "SELECT DATE(created_at AT TIME ZONE 'UTC') AS day, COUNT(*) AS cnt " +
                   "FROM tasks WHERE created_at >= :since " +
                   "GROUP BY DATE(created_at AT TIME ZONE 'UTC') ORDER BY day")
    List<Object[]> countByDaySince(@Param("since") Instant since);

    @Query(nativeQuery = true,
           value = "SELECT DATE(created_at AT TIME ZONE 'UTC') AS day, COUNT(*) AS cnt " +
                   "FROM tasks WHERE created_at >= :since AND status = :status " +
                   "GROUP BY DATE(created_at AT TIME ZONE 'UTC') ORDER BY day")
    List<Object[]> countByDayAndStatusSince(@Param("since") Instant since, @Param("status") String status);

    @Query(nativeQuery = true,
           value = "SELECT u.email, u.id::text, COUNT(t.id) AS task_count, COALESCE(SUM(t.duration), 0) AS total_duration " +
                   "FROM users u JOIN tasks t ON t.user_id = u.id " +
                   "WHERE t.created_at >= :since " +
                   "GROUP BY u.id, u.email ORDER BY task_count DESC LIMIT :lim")
    List<Object[]> topUsersBySince(@Param("since") Instant since, @Param("lim") int lim);

    @Query("SELECT COALESCE(SUM(t.duration), 0) FROM Task t WHERE t.duration IS NOT NULL")
    Double sumAllDuration();

    @Query(nativeQuery = true,
           value = "SELECT AVG(EXTRACT(EPOCH FROM (updated_at - created_at))), " +
                   "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (updated_at - created_at))), " +
                   "PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (updated_at - created_at))) " +
                   "FROM tasks WHERE status = 'COMPLETED' AND updated_at IS NOT NULL AND created_at IS NOT NULL " +
                   "AND EXTRACT(EPOCH FROM (updated_at - created_at)) > 0")
    List<Object[]> getProcessingTimeStats();

    Optional<Task> findByShareToken(String shareToken);

    @Query(nativeQuery = true,
           value = "SELECT u.id::text, u.email, COUNT(t.id) AS monthly_count " +
                   "FROM users u " +
                   "LEFT JOIN subscriptions s ON s.user_id = u.id " +
                   "LEFT JOIN tasks t ON t.user_id = u.id AND t.created_at >= :since " +
                   "WHERE (s.plan = 'FREE' OR s.id IS NULL) " +
                   "GROUP BY u.id, u.email " +
                   "HAVING COUNT(t.id) >= 4 " +
                   "ORDER BY monthly_count DESC")
    List<Object[]> freeUsersNearLimit(@Param("since") Instant since);
}
