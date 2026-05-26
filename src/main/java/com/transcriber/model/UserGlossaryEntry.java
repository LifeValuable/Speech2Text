package com.transcriber.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "user_glossary_entries",
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "wrong_word"}))
@Getter
@Setter
@NoArgsConstructor
public class UserGlossaryEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "wrong_word", nullable = false)
    private String wrongWord;

    @Column(name = "correct_word", nullable = false)
    private String correctWord;

    public UserGlossaryEntry(UUID userId, String wrongWord, String correctWord) {
        this.userId = userId;
        this.wrongWord = wrongWord;
        this.correctWord = correctWord;
    }
}
