package com.transcriber.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "user_filler_words",
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "word"}))
@Getter
@Setter
@NoArgsConstructor
public class UserFillerWord {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false)
    private String word;

    public UserFillerWord(UUID userId, String word) {
        this.userId = userId;
        this.word = word;
    }
}
