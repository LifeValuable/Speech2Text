package com.transcriber.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "deleted_accounts")
@Getter
@Setter
@NoArgsConstructor
public class DeletedAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(name = "deleted_at", nullable = false)
    private Instant deletedAt = Instant.now();

    @Column(name = "permanently_banned", nullable = false)
    private boolean permanentlyBanned = false;

    @Column(name = "ban_reason")
    private String banReason;

    @Column(name = "previous_plan")
    private String previousPlan;

    @Column(name = "lifetime_task_count", nullable = false)
    private long lifetimeTaskCount = 0;
}
