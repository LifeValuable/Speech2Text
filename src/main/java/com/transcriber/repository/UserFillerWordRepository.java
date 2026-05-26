package com.transcriber.repository;

import com.transcriber.model.UserFillerWord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserFillerWordRepository extends JpaRepository<UserFillerWord, UUID> {
    List<UserFillerWord> findByUserId(UUID userId);
    void deleteByUserId(UUID userId);
}
