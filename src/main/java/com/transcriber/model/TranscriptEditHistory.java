package com.transcriber.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "transcript_edit_history")
@Getter
@Setter
@NoArgsConstructor
public class TranscriptEditHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "version_index", nullable = false)
    private int versionIndex;

    @Column(name = "action_name", nullable = false)
    private String actionName;

    @Column(name = "state_json", nullable = false, columnDefinition = "TEXT")
    private String stateJson;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    public TranscriptEditHistory(UUID taskId, int versionIndex, String actionName, String stateJson) {
        this.taskId = taskId;
        this.versionIndex = versionIndex;
        this.actionName = actionName;
        this.stateJson = stateJson;
    }
}