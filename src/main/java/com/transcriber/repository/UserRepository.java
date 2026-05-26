package com.transcriber.repository;

import com.transcriber.model.User;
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
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    Page<User> findByEmailContainingIgnoreCaseOrNameContainingIgnoreCase(String email, String name, Pageable pageable);
    long countByCreatedAtAfter(Instant after);

    @Query(nativeQuery = true,
           value = "SELECT DATE(created_at AT TIME ZONE 'UTC') AS day, COUNT(*) AS cnt " +
                   "FROM users WHERE created_at >= :since " +
                   "GROUP BY DATE(created_at AT TIME ZONE 'UTC') ORDER BY day")
    List<Object[]> countByDaySince(@Param("since") Instant since);
}
