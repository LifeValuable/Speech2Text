package com.transcriber.repository;

import com.transcriber.model.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
    Page<Review> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
    Page<Review> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query(value = "SELECT * FROM reviews WHERE status = 'APPROVED' ORDER BY RANDOM() LIMIT :limit", nativeQuery = true)
    List<Review> findRandomApproved(int limit);
}
