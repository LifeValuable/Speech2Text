package com.transcriber.repository;

import com.transcriber.model.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, UUID> {
    Optional<Subscription> findByUserId(UUID userId);
    long countByPlanAndStatus(String plan, String status);
    Optional<Subscription> findByExternalSubscriptionId(String externalSubscriptionId);
}