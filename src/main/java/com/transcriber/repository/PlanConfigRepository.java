package com.transcriber.repository;

import com.transcriber.model.PlanConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PlanConfigRepository extends JpaRepository<PlanConfig, String> {
    List<PlanConfig> findAllByOrderBySortOrderAsc();
}
