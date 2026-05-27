import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import useQuotes from '../hooks/useQuotes';

const TASK_ID = 'test-task-123';
const STORAGE_KEY = `quotes_${TASK_ID}`;

const makeParagraphs = () => [
  {
    speaker: 'SPEAKER_0',
    start: 0,
    end: 5,
    words: [
      { word: 'hello', start: 0, end: 1 },
      { word: 'world', start: 1, end: 2 },
    ],
  },
];

const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (n) => Object.keys(store)[n] ?? null,
  };
})();
vi.stubGlobal('localStorage', localStorageMock);

describe('useQuotes', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  afterEach(() => {
    localStorageMock.clear();
  });

  it('starts with empty quotes', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    expect(result.current.quotes).toHaveLength(0);
  });

  it('restores quotes from localStorage', () => {
    const stored = [{ id: '1', text: 'hello', speaker: 'A', startTime: 0, endTime: 1 }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    const { result } = renderHook(() => useQuotes(TASK_ID));
    expect(result.current.quotes).toHaveLength(1);
    expect(result.current.quotes[0].text).toBe('hello');
  });

  it('addQuote creates a quote from selected words', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    const paragraphs = makeParagraphs();
    const selectedWords = [{ pi: 0, wi: 0 }, { pi: 0, wi: 1 }];

    act(() => result.current.addQuote(selectedWords, paragraphs));

    expect(result.current.quotes).toHaveLength(1);
    const q = result.current.quotes[0];
    expect(q.text).toBe('hello world');
    expect(q.speaker).toBe('SPEAKER_0');
    expect(q.startTime).toBe(0);
    expect(q.endTime).toBe(2);
    expect(typeof q.id).toBe('string');
  });

  it('addQuote sorts selectedWords by position', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    const paragraphs = makeParagraphs();
    // Reversed order
    const selectedWords = [{ pi: 0, wi: 1 }, { pi: 0, wi: 0 }];

    act(() => result.current.addQuote(selectedWords, paragraphs));

    expect(result.current.quotes[0].text).toBe('hello world');
  });

  it('addQuote does nothing with empty selection', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    act(() => result.current.addQuote([], makeParagraphs()));
    expect(result.current.quotes).toHaveLength(0);
  });

  it('removeQuote removes quote by id', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    const paragraphs = makeParagraphs();

    act(() => result.current.addQuote([{ pi: 0, wi: 0 }], paragraphs));
    const id = result.current.quotes[0].id;

    act(() => result.current.removeQuote(id));
    expect(result.current.quotes).toHaveLength(0);
  });

  it('persists quotes to localStorage', () => {
    const { result } = renderHook(() => useQuotes(TASK_ID));
    const paragraphs = makeParagraphs();

    act(() => result.current.addQuote([{ pi: 0, wi: 0 }], paragraphs));

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored).toHaveLength(1);
  });
});
