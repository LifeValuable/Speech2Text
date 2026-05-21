package com.transcriber.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.model.TranscriptResult;
import com.transcriber.model.TranscriptResult.Paragraph;
import com.transcriber.model.TranscriptResult.Word;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component
public class TranscriptMapper {

    private final ObjectMapper objectMapper = new ObjectMapper();

    public TranscriptResult map(String deepgramJson) {
        try {

            JsonNode root = objectMapper.readTree(deepgramJson);
            JsonNode results = root.path("results");
            JsonNode utterances = results.path("utterances");

            List<String> speakers = new ArrayList<>();
            List<Paragraph> paragraphs = new ArrayList<>();

            if (utterances.isArray() && utterances.size() > 0) {
                // Собираем уникальных спикеров
                Set<Integer> speakerIds = new TreeSet<>();
                for (JsonNode u : utterances) {
                    if (u.has("speaker")) {
                        speakerIds.add(u.get("speaker").asInt());
                    }
                }
                // Создаём маппинг ID -> Speaker A,B,...
                Map<Integer, String> speakerMap = new HashMap<>();
                char label = 'A';
                for (int id : speakerIds) {
                    speakerMap.put(id, "Speaker " + label++);
                }
                speakers.addAll(speakerMap.values());

                // Преобразуем utterances в paragraphs
                for (JsonNode u : utterances) {
                    JsonNode wordsArray = u.path("words");
                    if (!wordsArray.isArray() || wordsArray.size() == 0) continue;
                    List<Word> words = new ArrayList<>();
                    double start = wordsArray.get(0).path("start").asDouble();
                    double end = wordsArray.get(wordsArray.size() - 1).path("end").asDouble();
                    for (JsonNode w : wordsArray) {
                        String text = w.has("punctuated_word") ? w.get("punctuated_word").asText() : w.get("word").asText();
                        double conf = w.path("confidence").asDouble();
                        double wStart = w.path("start").asDouble();
                        double wEnd = w.path("end").asDouble();
                        words.add(new Word(text, wStart, wEnd, conf));
                    }
                    int speakerId = u.path("speaker").asInt();
                    String speaker = speakerMap.getOrDefault(speakerId, "Speaker Unknown");
                    paragraphs.add(new Paragraph(speaker, start, end, words));
                }
            } else {
                // Fallback: берём все слова из первого канала
                JsonNode channel = results.path("channels").get(0);
                JsonNode alternative = channel.path("alternatives").get(0);
                JsonNode wordsArray = alternative.path("words");
                if (wordsArray.isArray() && wordsArray.size() > 0) {
                    List<Word> words = new ArrayList<>();
                    double start = wordsArray.get(0).path("start").asDouble();
                    double end = wordsArray.get(wordsArray.size() - 1).path("end").asDouble();
                    for (JsonNode w : wordsArray) {
                        String text = w.has("punctuated_word") ? w.get("punctuated_word").asText() : w.get("word").asText();
                        double conf = w.path("confidence").asDouble();
                        double wStart = w.path("start").asDouble();
                        double wEnd = w.path("end").asDouble();
                        words.add(new Word(text, wStart, wEnd, conf));
                    }
                    speakers.add("Speaker 0");
                    paragraphs.add(new Paragraph("Speaker 0", start, end, words));
                }
            }
            return new TranscriptResult(speakers, paragraphs);
        } catch (Exception e) {
            log.error("Error mapping transcript JSON", e);
            return null;
        }
    }
}