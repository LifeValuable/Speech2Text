package com.transcriber.model;

import java.util.List;

public record TranscriptResult(
        List<String> speakers,
        List<Paragraph> paragraphs
) {
    public record Paragraph(
            String speaker,
            double start,
            double end,
            List<Word> words
    ) {}

    public record Word(
            String word,
            double start,
            double end,
            double confidence
    ) {}
}