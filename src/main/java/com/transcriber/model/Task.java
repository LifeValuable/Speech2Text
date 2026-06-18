package com.transcriber.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "tasks")
@Getter
@Setter
@NoArgsConstructor
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "original_filename")
    private String originalFilename;

    @Column(name = "audio_path")
    private String audioPath;

    @Column(name = "transcript_path")
    private String transcriptPath;

    @Column(nullable = false)
    private String status;

    private int progress;

    private Double duration;

    @Column(name = "share_token", unique = true)
    private String shareToken;

    @Column(name = "display_name")
    private String displayName;

    @Column(name = "audio_deleted_at")
    private Instant audioDeletedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(length = 10)
    private String language;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt = Instant.now();
}