import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import useSave from '../hooks/useSave';

vi.mock('../api/tasks', () => ({
  saveTranscript: vi.fn(),
}));

vi.mock('../components/Toast', () => ({
  useToast: () => vi.fn(),
}));

import { saveTranscript } from '../api/tasks';

const makeRefs = (currentIndex = 0) => {
  const resolvedDataRef = { current: { speakers: ['Alice'], paragraphs: [] } };
  const currentHistoryIndexRef = { current: currentIndex };
  return { resolvedDataRef, currentHistoryIndexRef };
};

describe('useSave', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    saveTranscript.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with savedHistoryIndex = -1 (nothing saved)', () => {
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs();
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );
    expect(result.current.savedHistoryIndex).toBe(-1);
    expect(result.current.saving).toBe(false);
  });

  it('markAsSaved sets savedHistoryIndex', () => {
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs(3);
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    act(() => result.current.markAsSaved(3));
    expect(result.current.savedHistoryIndex).toBe(3);
  });

  it('save calls saveTranscript and updates savedHistoryIndex on success', async () => {
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs(1);
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    await act(async () => {
      result.current.save();
      await Promise.resolve();
    });

    expect(saveTranscript).toHaveBeenCalledWith('task-1', expect.objectContaining({
      speakers: ['Alice'],
    }));
    expect(result.current.savedHistoryIndex).toBe(1);
    expect(result.current.justSaved).toBe(true);
  });

  it('triggerAutoSave debounces and calls doSave', async () => {
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs(2);
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    act(() => result.current.triggerAutoSave());

    expect(saveTranscript).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(3001);
      await Promise.resolve();
    });

    expect(saveTranscript).toHaveBeenCalledOnce();
    expect(result.current.savedHistoryIndex).toBe(2);
  });

  it('does not save when already saving', async () => {
    saveTranscript.mockImplementation(() => new Promise(res => setTimeout(res, 1000)));
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs();
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    act(() => result.current.save());
    act(() => result.current.save()); // second call should be ignored

    await act(async () => {
      vi.advanceTimersByTime(1001);
      await Promise.resolve();
    });

    expect(saveTranscript).toHaveBeenCalledTimes(1);
  });

  it('captures history index at save time, not at success time', async () => {
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs(5);
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    // Change the ref after save starts but before it completes
    saveTranscript.mockImplementation(async () => {
      currentHistoryIndexRef.current = 99; // changes during save
    });

    await act(async () => {
      result.current.save();
      await Promise.resolve();
    });

    // Should have captured 5, not 99
    expect(result.current.savedHistoryIndex).toBe(5);
  });

  it('does not update savedHistoryIndex on save failure', async () => {
    saveTranscript.mockRejectedValue(new Error('Network error'));
    const { resolvedDataRef, currentHistoryIndexRef } = makeRefs(3);
    const { result } = renderHook(() =>
      useSave('task-1', resolvedDataRef, currentHistoryIndexRef)
    );

    await act(async () => {
      result.current.save();
      await Promise.resolve();
    });

    expect(result.current.savedHistoryIndex).toBe(-1); // unchanged
    expect(result.current.saving).toBe(false);
  });
});
