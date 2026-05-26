package com.transcriber.repository;

import com.transcriber.model.UserGlossaryEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserGlossaryEntryRepository extends JpaRepository<UserGlossaryEntry, UUID> {
    List<UserGlossaryEntry> findByUserId(UUID userId);
    void deleteByUserId(UUID userId);
}
