import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import useFillerWords, { DEFAULT_FILLERS } from '../hooks/useFillerWords';

const makeParagraphs = () => [
  {
    speaker: 'A',
    start: 0,
    end: 5,
    words: [
      { word: 'So', start: 0, end: 0.5 },
      { word: 'um', start: 0.5, end: 0.8 },
      { word: 'hello', start: 0.8, end: 1.2 },
      { word: 'uh', start: 1.2, end: 1.4 },
      { word: 'world', start: 1.4, end: 2.0 },
    ],
  },
];

describe('useFillerWords', () => {
  it('DEFAULT_FILLERS is a non-empty array', () => {
    expect(Array.isArray(DEFAULT_FILLERS)).toBe(true);
    expect(DEFAULT_FILLERS.length).toBeGreaterThan(0);
    expect(DEFAULT_FILLERS).toContain('um');
    expect(DEFAULT_FILLERS).toContain('uh');
    expect(DEFAULT_FILLERS).toContain('so');
  });

  describe('findFillers', () => {
    it('detects default filler words in paragraphs', () => {
      const paragraphs = makeParagraphs();
      const { result } = renderHook(() =>
        useFillerWords(paragraphs, {}, vi.fn(), vi.fn())
      );

      const found = result.current.findFillers();
      expect(found).toHaveProperty('um');
      expect(found).toHaveProperty('uh');
      expect(found).toHaveProperty('so');
      expect(found['um'][0]).toMatchObject({ pi: 0, wi: 1 });
    });

    it('does not include already-deleted words', () => {
      const paragraphs = [{
        speaker: 'A',
        start: 0,
        end: 2,
        words: [
          { word: 'um', start: 0, end: 0.5, deleted: true },
          { word: 'hello', start: 0.5, end: 1 },
        ],
      }];
      const { result } = renderHook(() =>
        useFillerWords(paragraphs, {}, vi.fn(), vi.fn())
      );

      const found = result.current.findFillers();
      expect(found).not.toHaveProperty('um');
    });

    it('detects custom filler words', () => {
      const paragraphs = [{
        speaker: 'A',
        start: 0,
        end: 2,
        words: [{ word: 'obviously', start: 0, end: 1 }],
      }];
      const { result } = renderHook(() =>
        useFillerWords(paragraphs, {}, vi.fn(), vi.fn())
      );

      const found = result.current.findFillers(['obviously']);
      expect(found).toHaveProperty('obviously');
    });

    it('is case-insensitive and strips punctuation', () => {
      const paragraphs = [{
        speaker: 'A',
        start: 0,
        end: 2,
        words: [{ word: 'Um,', start: 0, end: 0.5 }],
      }];
      const { result } = renderHook(() =>
        useFillerWords(paragraphs, {}, vi.fn(), vi.fn())
      );

      const found = result.current.findFillers();
      expect(found).toHaveProperty('um');
    });
  });

  describe('applyFillers', () => {
    it('marks matched words as deleted', () => {
      const paragraphs = makeParagraphs();
      const pushState = vi.fn();
      const saveDraft = vi.fn();
      const speakerNames = { A: 'A' };

      const { result } = renderHook(() =>
        useFillerWords(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.applyFillers(['um', 'uh', 'so']));

      expect(pushState).toHaveBeenCalledOnce();
      const [stateArg] = pushState.mock.calls[0];
      const words = stateArg.paragraphs[0].words;

      expect(words.find(w => w.word === 'um').deleted).toBe(true);
      expect(words.find(w => w.word === 'uh').deleted).toBe(true);
      expect(words.find(w => w.word === 'So').deleted).toBe(true);
      expect(words.find(w => w.word === 'hello').deleted).toBeUndefined();
      expect(words.find(w => w.word === 'world').deleted).toBeUndefined();
    });

    it('does not re-delete already-deleted words', () => {
      const paragraphs = [{
        speaker: 'A',
        start: 0,
        end: 2,
        words: [
          { word: 'um', start: 0, end: 0.5, deleted: true },
          { word: 'hello', start: 0.5, end: 1 },
        ],
      }];
      const pushState = vi.fn();

      const { result } = renderHook(() =>
        useFillerWords(paragraphs, {}, pushState, vi.fn())
      );

      act(() => result.current.applyFillers(['um']));

      const [stateArg] = pushState.mock.calls[0];
      const umWord = stateArg.paragraphs[0].words[0];
      expect(umWord.deleted).toBe(true); // still deleted, no error
    });

    it('calls saveDraft with updated paragraphs', () => {
      const paragraphs = makeParagraphs();
      const saveDraft = vi.fn();

      const { result } = renderHook(() =>
        useFillerWords(paragraphs, { A: 'A' }, vi.fn(), saveDraft)
      );

      act(() => result.current.applyFillers(['um']));
      expect(saveDraft).toHaveBeenCalledOnce();
    });
  });
});
