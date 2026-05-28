package com.transcriber.repository;

import com.transcriber.model.BugReport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BugReportRepository extends JpaRepository<BugReport, UUID> {
    Page<BugReport> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<BugReport> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
}
