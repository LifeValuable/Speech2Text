package com.transcriber.repository;

import com.transcriber.model.TranscriptEditHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TranscriptEditHistoryRepository extends JpaRepository<TranscriptEditHistory, UUID> {

    // Получить все записи истории для задачи, упорядоченные по version_index
    List<TranscriptEditHistory> findByTaskIdOrderByVersionIndexAsc(UUID taskId);

    // Получить последний version_index для задачи (или 0, если нет записей)
    @Query("SELECT COALESCE(MAX(e.versionIndex), -1) FROM TranscriptEditHistory e WHERE e.taskId = :taskId")
    int findMaxVersionIndexByTaskId(@Param("taskId") UUID taskId);

    // Получить конкретную версию
    Optional<TranscriptEditHistory> findByTaskIdAndVersionIndex(UUID taskId, int versionIndex);

    // Удалить все версии после указанной (для truncate при undo+новое действие)
    @Modifying
    @Transactional
    @Query("DELETE FROM TranscriptEditHistory e WHERE e.taskId = :taskId AND e.versionIndex > :versionIndex")
    void deleteByTaskIdAndVersionIndexGreaterThan(@Param("taskId") UUID taskId, @Param("versionIndex") int versionIndex);

    // Получить количество записей в истории для задачи
    long countByTaskId(UUID taskId);

    // Удалить все записи для задачи (при удалении задачи)
    @Modifying
    @Transactional
    void deleteByTaskId(UUID taskId);
}