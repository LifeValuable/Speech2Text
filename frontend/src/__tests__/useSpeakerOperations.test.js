import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import useSpeakerOperations from '../hooks/useSpeakerOperations';

const makeParagraphs = () => [
  {
    speaker: 'SPEAKER_0',
    start: 0,
    end: 3,
    words: [
      { word: 'hello', start: 0, end: 1 },
      { word: 'world', start: 1, end: 2 },
      { word: 'foo', start: 2, end: 3 },
    ],
  },
  {
    speaker: 'SPEAKER_1',
    start: 3,
    end: 6,
    words: [
      { word: 'bye', start: 3, end: 4 },
    ],
  },
];

const makeNames = () => ({ SPEAKER_0: 'Alice', SPEAKER_1: 'Bob' });

describe('useSpeakerOperations', () => {
  let paragraphs;
  let speakerNames;
  let pushState;
  let saveDraft;

  beforeEach(() => {
    paragraphs = makeParagraphs();
    speakerNames = makeNames();
    pushState = vi.fn();
    saveDraft = vi.fn();
  });

  describe('handleSpeakerRenameCommit', () => {
    it('updates speakerNames for the given key', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleSpeakerRenameCommit('SPEAKER_0', 'Charlie'));

      expect(pushState).toHaveBeenCalledOnce();
      const [stateArg] = pushState.mock.calls[0];
      expect(stateArg.speakerNames.SPEAKER_0).toBe('Charlie');
      expect(stateArg.paragraphs).toBe(paragraphs); // paragraphs unchanged
    });

    it('calls saveDraft with updated speakerNames', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleSpeakerRenameCommit('SPEAKER_0', 'Dave'));

      expect(saveDraft).toHaveBeenCalledOnce();
      const [, namesArg] = saveDraft.mock.calls[0];
      expect(namesArg.SPEAKER_0).toBe('Dave');
    });

    it('does not mutate original speakerNames', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleSpeakerRenameCommit('SPEAKER_0', 'Eve'));

      expect(speakerNames.SPEAKER_0).toBe('Alice'); // original untouched
    });
  });

  describe('handleMergeSpeakers', () => {
    it('reassigns paragraphs from fromKey to toKey', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleMergeSpeakers('SPEAKER_0', 'SPEAKER_1'));

      const [stateArg] = pushState.mock.calls[0];
      expect(stateArg.paragraphs[0].speaker).toBe('SPEAKER_1');
      expect(stateArg.paragraphs[1].speaker).toBe('SPEAKER_1');
    });

    it('removes fromKey from speakerNames', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleMergeSpeakers('SPEAKER_0', 'SPEAKER_1'));

      const [stateArg] = pushState.mock.calls[0];
      expect(stateArg.speakerNames).not.toHaveProperty('SPEAKER_0');
      expect(stateArg.speakerNames).toHaveProperty('SPEAKER_1');
    });

    it('calls saveDraft', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleMergeSpeakers('SPEAKER_0', 'SPEAKER_1'));

      expect(saveDraft).toHaveBeenCalledOnce();
    });
  });

  describe('handleMergeParagraphs', () => {
    it('merges words from pi2 into pi1 and removes pi2', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      act(() => result.current.handleMergeParagraphs(0, 1));

      const [stateArg] = pushState.mock.calls[0];
      expect(stateArg.paragraphs).toHaveLength(1);
      expect(stateArg.paragraphs[0].words).toHaveLength(4); // 3 + 1
      expect(stateArg.paragraphs[0].end).toBe(6);
    });
  });

  describe('handleParagraphEdit', () => {
    it('replaces words for the given paragraph index', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      const newWords = [{ word: 'test', start: 0, end: 1 }];
      act(() => result.current.handleParagraphEdit(0, newWords));

      const [stateArg] = pushState.mock.calls[0];
      expect(stateArg.paragraphs[0].words).toEqual(newWords);
      expect(stateArg.paragraphs[1].words).toEqual(paragraphs[1].words);
    });
  });

  describe('handleWordSelect', () => {
    it('sets selection to single word by default', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      const event = { shiftKey: false };
      act(() => result.current.handleWordSelect(0, 1, event));

      expect(result.current.selectedWords).toEqual([{ pi: 0, wi: 1 }]);
    });

    it('shift-click extends range from anchor; shift-click back to anchor collapses it', () => {
      const { result } = renderHook(() =>
        useSpeakerOperations(paragraphs, speakerNames, pushState, saveDraft)
      );

      // Plain click sets anchor at (0,0)
      act(() => result.current.handleWordSelect(0, 0, { shiftKey: false }));
      expect(result.current.selectedWords).toHaveLength(1);

      // Shift-click (0,1) → range [(0,0), (0,1)]
      act(() => result.current.handleWordSelect(0, 1, { shiftKey: true }));
      expect(result.current.selectedWords).toHaveLength(2);

      // Shift-click back to anchor (0,0) → range collapses to [(0,0)]
      act(() => result.current.handleWordSelect(0, 0, { shiftKey: true }));
      expect(result.current.selectedWords).toHaveLength(1);
    });
  });
});
