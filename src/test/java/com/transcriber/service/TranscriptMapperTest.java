package com.transcriber.service;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.transcriber.model.TranscriptResult;

class TranscriptMapperTest {

    private TranscriptMapper mapper;

    @BeforeEach
    void setUp() {
        mapper = new TranscriptMapper();
    }

    @Test
    void shouldMapUtterancesToParagraphs() {
        String json = """
        {
          "results": {
            "utterances": [
              {
                "speaker": 0,
                "words": [
                  {"word": "hello", "punctuated_word": "Hello", "start": 0.0, "end": 0.5, "confidence": 0.98},
                  {"word": "world", "punctuated_word": "world.", "start": 0.6, "end": 1.0, "confidence": 0.95}
                ]
              },
              {
                "speaker": 1,
                "words": [
                  {"word": "hi", "punctuated_word": "Hi", "start": 1.5, "end": 1.8, "confidence": 0.99}
                ]
              }
            ]
          }
        }
        """;

        TranscriptResult result = mapper.map(json);

        assertThat(result).isNotNull();
        assertThat(result.speakers()).containsExactly("Speaker A", "Speaker B");
        assertThat(result.paragraphs()).hasSize(2);
        assertThat(result.paragraphs().get(0).speaker()).isEqualTo("Speaker A");
        assertThat(result.paragraphs().get(0).words()).hasSize(2);
        assertThat(result.paragraphs().get(0).words().get(0).word()).isEqualTo("Hello");
        assertThat(result.paragraphs().get(0).start()).isEqualTo(0.0);
        assertThat(result.paragraphs().get(0).end()).isEqualTo(1.0);
        assertThat(result.paragraphs().get(1).speaker()).isEqualTo("Speaker B");
        assertThat(result.paragraphs().get(1).words()).hasSize(1);
        assertThat(result.paragraphs().get(1).words().get(0).word()).isEqualTo("Hi");
    }

    @Test
    void shouldFallbackToChannelsWhenNoUtterances() {
        String json = """
        {
          "results": {
            "channels": [
              {
                "alternatives": [
                  {
                    "words": [
                      {"word": "test", "start": 0.0, "end": 0.3, "confidence": 0.9}
                    ]
                  }
                ]
              }
            ]
          }
        }
        """;

        TranscriptResult result = mapper.map(json);

        assertThat(result).isNotNull();
        assertThat(result.speakers()).containsExactly("Speaker 0");
        assertThat(result.paragraphs()).hasSize(1);
        assertThat(result.paragraphs().get(0).speaker()).isEqualTo("Speaker 0");
        assertThat(result.paragraphs().get(0).words().get(0).word()).isEqualTo("test");
    }

    @Test
    void shouldReturnNullOnInvalidJson() {
        String invalidJson = "not a json";

        TranscriptResult result = mapper.map(invalidJson);

        assertThat(result).isNull();
    }

    @Test
    void shouldHandleEmptyUtterancesAndFallbackToEmptyResult() {
        String json = """
        {
          "results": {
            "utterances": []
          }
        }
        """;

        TranscriptResult result = mapper.map(json);

        assertThat(result).isNotNull();
        assertThat(result.speakers()).isEmpty();
        assertThat(result.paragraphs()).isEmpty();
    }
}