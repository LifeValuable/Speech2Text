package com.transcriber.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.transcriber.model.TranscriptResult;
import com.transcriber.model.TranscriptResult.Paragraph;
import com.transcriber.model.TranscriptResult.Word;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class TranscriptMapper {

    private final ObjectMapper objectMapper = new ObjectMapper();

    public TranscriptResult map(String deepgramJson) {
        try {
            JsonNode root = objectMapper.readTree(deepgramJson);
            JsonNode results = root.path("results");
            JsonNode utterances = results.path("utterances");

            if (utterances.isArray() && utterances.size() > 0) {
                return mapFromUtterances(utterances);
            } else {
                return mapFromChannels(results.path("channels"));
            }
        } catch (Exception e) {
            log.error("Error mapping transcript JSON", e);
            return null;
        }
    }

    private TranscriptResult mapFromUtterances(JsonNode utterances) {
        List<String> speakers = new ArrayList<>();
        List<Paragraph> paragraphs = new ArrayList<>();

        Map<Integer, String> speakerMap = buildSpeakerMap(utterances);
        speakers.addAll(speakerMap.values());

        for (JsonNode u : utterances) {
            JsonNode wordsArray = u.path("words");
            if (!wordsArray.isArray() || wordsArray.size() == 0) continue;

            List<Word> words = extractWords(wordsArray);
            double start = wordsArray.get(0).path("start").asDouble();
            double end = wordsArray.get(wordsArray.size() - 1).path("end").asDouble();
            int speakerId = u.path("speaker").asInt();
            String speaker = speakerMap.getOrDefault(speakerId, "Speaker Unknown");

            paragraphs.add(new Paragraph(speaker, start, end, words));
        }

        return new TranscriptResult(speakers, paragraphs);
    }

    private TranscriptResult mapFromChannels(JsonNode channelsNode) {
        if (!channelsNode.isArray() || channelsNode.size() == 0) {
            return emptyResult();
        }

        JsonNode alternativesNode = channelsNode.get(0).path("alternatives");
        if (!alternativesNode.isArray() || alternativesNode.size() == 0) {
            return emptyResult();
        }

        JsonNode wordsArray = alternativesNode.get(0).path("words");
        if (!wordsArray.isArray() || wordsArray.size() == 0) {
            return emptyResult();
        }

        List<Word> words = extractWords(wordsArray);
        double start = wordsArray.get(0).path("start").asDouble();
        double end = wordsArray.get(wordsArray.size() - 1).path("end").asDouble();

        return new TranscriptResult(
                List.of("Speaker 0"),
                List.of(new Paragraph("Speaker 0", start, end, words))
        );
    }

    private Map<Integer, String> buildSpeakerMap(JsonNode utterances) {
        Set<Integer> speakerIds = new TreeSet<>();
        for (JsonNode u : utterances) {
            if (u.has("speaker")) {
                speakerIds.add(u.get("speaker").asInt());
            }
        }

        Map<Integer, String> speakerMap = new HashMap<>();
        char label = 'A';
        for (int id : speakerIds) {
            speakerMap.put(id, "Speaker " + label++);
        }
        return speakerMap;
    }

    private List<Word> extractWords(JsonNode wordsArray) {
        List<Word> words = new ArrayList<>();
        for (JsonNode w : wordsArray) {
            String text = w.has("punctuated_word") 
                    ? w.get("punctuated_word").asText() 
                    : w.get("word").asText();
            double conf = w.path("confidence").asDouble();
            double wStart = w.path("start").asDouble();
            double wEnd = w.path("end").asDouble();
            words.add(new Word(text, wStart, wEnd, conf));
        }
        return words;
    }

    private TranscriptResult emptyResult() {
        return new TranscriptResult(Collections.emptyList(), Collections.emptyList());
    }
}