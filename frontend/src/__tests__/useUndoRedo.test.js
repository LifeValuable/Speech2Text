import { renderHook, act } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import useUndoRedo from '../hooks/useUndoRedo';

const initial = { paragraphs: [{ speaker: 'A', words: [{ word: 'hello' }] }], speakerNames: { A: 'A' } };

describe('useUndoRedo', () => {
  it('initialises with a single history entry', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    expect(result.current.historyList).toHaveLength(1);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });

  it('pushState adds an entry and advances currentIndex', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    const next = { paragraphs: [{ speaker: 'A', words: [{ word: 'world' }] }], speakerNames: { A: 'A' } };

    act(() => result.current.pushState(next, 'Edit'));

    expect(result.current.historyList).toHaveLength(2);
    expect(result.current.historyList[1].name).toBe('Edit');
    expect(result.current.canUndo).toBe(true);
    expect(result.current.canRedo).toBe(false);
    expect(result.current.currentState.paragraphs[0].words[0].word).toBe('world');
  });

  it('undo returns previous state', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    const next = { paragraphs: [{ speaker: 'A', words: [{ word: 'world' }] }], speakerNames: { A: 'A' } };

    act(() => result.current.pushState(next, 'Edit'));

    let undoneState;
    act(() => { undoneState = result.current.undo(); });

    expect(undoneState.paragraphs[0].words[0].word).toBe('hello');
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(true);
  });

  it('redo returns the state that was undone', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    const next = { paragraphs: [{ speaker: 'A', words: [{ word: 'world' }] }], speakerNames: { A: 'A' } };

    act(() => result.current.pushState(next, 'Edit'));
    act(() => result.current.undo());

    let redoneState;
    act(() => { redoneState = result.current.redo(); });

    expect(redoneState.paragraphs[0].words[0].word).toBe('world');
    expect(result.current.canRedo).toBe(false);
  });

  it('pushState after undo truncates the redo branch', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    const s1 = { paragraphs: [{ speaker: 'A', words: [{ word: 's1' }] }], speakerNames: {} };
    const s2 = { paragraphs: [{ speaker: 'A', words: [{ word: 's2' }] }], speakerNames: {} };

    act(() => result.current.pushState(s1, 'S1'));
    act(() => result.current.undo());
    act(() => result.current.pushState(s2, 'S2'));

    expect(result.current.historyList).toHaveLength(2);
    expect(result.current.historyList[1].name).toBe('S2');
    expect(result.current.canRedo).toBe(false);
  });

  it('jumpTo moves to the requested index', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    const s1 = { paragraphs: [{ speaker: 'A', words: [{ word: 's1' }] }], speakerNames: {} };
    const s2 = { paragraphs: [{ speaker: 'A', words: [{ word: 's2' }] }], speakerNames: {} };

    act(() => result.current.pushState(s1, 'S1'));
    act(() => result.current.pushState(s2, 'S2'));

    let jumped;
    act(() => { jumped = result.current.jumpTo(0); });

    expect(jumped.paragraphs[0].words[0].word).toBe('hello');
    expect(result.current.canRedo).toBe(true);
  });

  it('limits history to MAX_HISTORY (50) entries', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    for (let i = 0; i < 55; i++) {
      const s = { paragraphs: [{ speaker: 'A', words: [{ word: `w${i}` }] }], speakerNames: {} };
      act(() => result.current.pushState(s, `S${i}`));
    }
    expect(result.current.historyList.length).toBeLessThanOrEqual(50);
  });

  it('undo returns null when at the beginning', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    let res;
    act(() => { res = result.current.undo(); });
    expect(res).toBeNull();
  });

  it('redo returns null when at the end', () => {
    const { result } = renderHook(() => useUndoRedo(initial, null));
    let res;
    act(() => { res = result.current.redo(); });
    expect(res).toBeNull();
  });

  it('loads server history when provided', () => {
    const serverHistory = [
      { state: initial, name: 'Save v1', timestamp: Date.now() - 5000 },
      { state: { paragraphs: [{ speaker: 'B', words: [] }], speakerNames: { B: 'B' } }, name: 'Save v2', timestamp: Date.now() },
    ];
    const { result } = renderHook(() => useUndoRedo(initial, serverHistory));
    // Server history is loaded asynchronously via useEffect — check after act
    act(() => {}); // flush effects
    // Implementation prepends an 'Original' entry before the server history items
    expect(result.current.historyList).toHaveLength(3);
    expect(result.current.currentState.speakerNames).toEqual({ B: 'B' });
  });
});
