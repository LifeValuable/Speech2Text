package com.transcriber.controller;

import com.transcriber.model.UserFillerWord;
import com.transcriber.model.UserGlossaryEntry;
import com.transcriber.repository.UserFillerWordRepository;
import com.transcriber.repository.UserGlossaryEntryRepository;
import com.transcriber.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/user/glossary")
public class GlossaryController {

    private final UserGlossaryEntryRepository glossaryRepo;
    private final UserFillerWordRepository fillerRepo;

    public GlossaryController(UserGlossaryEntryRepository glossaryRepo,
                               UserFillerWordRepository fillerRepo) {
        this.glossaryRepo = glossaryRepo;
        this.fillerRepo = fillerRepo;
    }

    @GetMapping
    public ResponseEntity<?> getGlossary(Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).userId();

        List<Map<String, String>> entries = glossaryRepo.findByUserId(userId).stream()
                .map(e -> Map.of("wrong", e.getWrongWord(), "correct", e.getCorrectWord()))
                .toList();

        List<String> fillers = fillerRepo.findByUserId(userId).stream()
                .map(UserFillerWord::getWord)
                .toList();

        return ResponseEntity.ok(Map.of("entries", entries, "fillers", fillers));
    }

    @SuppressWarnings("unchecked")
    @PutMapping
    @Transactional
    public ResponseEntity<?> saveGlossary(@RequestBody Map<String, Object> body,
                                           Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).userId();

        glossaryRepo.deleteByUserId(userId);
        glossaryRepo.flush();
        fillerRepo.deleteByUserId(userId);
        fillerRepo.flush();

        List<Map<String, String>> entries = (List<Map<String, String>>) body.getOrDefault("entries", List.of());
        for (Map<String, String> e : entries) {
            String wrong = e.get("wrong");
            String correct = e.get("correct");
            if (wrong != null && !wrong.isBlank() && correct != null && !correct.isBlank()) {
                glossaryRepo.save(new UserGlossaryEntry(userId, wrong.trim(), correct.trim()));
            }
        }

        List<String> fillers = (List<String>) body.getOrDefault("fillers", List.of());
        for (String filler : fillers) {
            if (filler != null && !filler.isBlank()) {
                fillerRepo.save(new UserFillerWord(userId, filler.trim().toLowerCase()));
            }
        }

        return ResponseEntity.ok(Map.of("saved", true));
    }
}
