import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import useSearch from '../hooks/useSearch';

// Mock Toast context
vi.mock('../components/Toast', () => ({
  useToast: () => vi.fn(),
}));

const makeParagraphs = () => [
  {
    speaker: 'A',
    start: 0,
    end: 5,
    words: [
      { word: 'Hello', start: 0, end: 1 },
      { word: 'world', start: 1, end: 2 },
      { word: 'hello', start: 2, end: 3 },
    ],
  },
  {
    speaker: 'B',
    start: 5,
    end: 10,
    words: [
      { word: 'um', start: 5, end: 5.5, deleted: true },
      { word: 'Goodbye', start: 5.5, end: 6 },
      { word: 'world', start: 6, end: 7 },
    ],
  },
];

describe('useSearch', () => {
  let paragraphs;
  let pushState;
  let saveDraft;

  beforeEach(() => {
    paragraphs = makeParagraphs();
    pushState = vi.fn();
    saveDraft = vi.fn();
  });

  it('starts closed with empty query', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    expect(result.current.searchOpen).toBe(false);
    expect(result.current.searchQuery).toBe('');
    expect(result.current.searchMatches).toHaveLength(0);
  });

  it('openSearch opens the panel', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.openSearch());
    expect(result.current.searchOpen).toBe(true);
    expect(result.current.showReplace).toBe(false);
  });

  it('openSearch(true) opens with replace visible', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.openSearch(true));
    expect(result.current.showReplace).toBe(true);
  });

  it('closeSearch resets query and closes panel', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => {
      result.current.openSearch();
      result.current.setSearchQuery('hello');
    });
    act(() => result.current.closeSearch());
    expect(result.current.searchOpen).toBe(false);
    expect(result.current.searchQuery).toBe('');
  });

  it('case-insensitive search finds all matches by default', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.setSearchQuery('hello'));
    expect(result.current.searchMatches).toHaveLength(2);
  });

  it('case-sensitive search distinguishes case', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => {
      result.current.setSearchQuery('Hello');
      result.current.setMatchCase(true);
    });
    expect(result.current.searchMatches).toHaveLength(1);
    expect(result.current.searchMatches[0]).toEqual({ pi: 0, wi: 0 });
  });

  it('does not match deleted words', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.setSearchQuery('um'));
    expect(result.current.searchMatches).toHaveLength(0);
  });

  it('whole-word search does not match substrings', () => {
    const pars = [{
      speaker: 'A',
      start: 0,
      end: 5,
      words: [
        { word: 'worlds', start: 0, end: 1 },
        { word: 'world', start: 1, end: 2 },
      ],
    }];
    const { result } = renderHook(() =>
      useSearch(pars, {}, pushState, saveDraft)
    );
    act(() => {
      result.current.setSearchQuery('world');
      result.current.setWholeWord(true);
    });
    expect(result.current.searchMatches).toHaveLength(1);
    expect(result.current.searchMatches[0].wi).toBe(1);
  });

  it('searchGoNext cycles through matches', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.setSearchQuery('world'));
    expect(result.current.currentMatchIndex).toBe(0);
    act(() => result.current.searchGoNext());
    expect(result.current.currentMatchIndex).toBe(1);
    act(() => result.current.searchGoNext());
    expect(result.current.currentMatchIndex).toBe(0); // wrap
  });

  it('searchGoPrev cycles backwards', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.setSearchQuery('world'));
    act(() => result.current.searchGoPrev());
    expect(result.current.currentMatchIndex).toBe(1); // wrap to last
  });

  it('searchReplaceCurrent replaces the current match', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => {
      result.current.setSearchQuery('world');
      result.current.setReplaceQuery('earth');
    });
    act(() => result.current.searchReplaceCurrent());
    expect(pushState).toHaveBeenCalledOnce();
    const [stateArg] = pushState.mock.calls[0];
    expect(stateArg.paragraphs[0].words[1].word).toBe('earth');
    expect(stateArg.paragraphs[1].words[2].word).toBe('world'); // second match not touched
  });

  it('searchReplaceAll replaces all matches and calls saveDraft', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => {
      result.current.setSearchQuery('world');
      result.current.setReplaceQuery('earth');
    });
    act(() => result.current.searchReplaceAll());
    expect(pushState).toHaveBeenCalledOnce();
    const [stateArg] = pushState.mock.calls[0];
    expect(stateArg.paragraphs[0].words[1].word).toBe('earth');
    expect(stateArg.paragraphs[1].words[2].word).toBe('earth');
    expect(saveDraft).toHaveBeenCalledOnce();
  });

  it('searchReplaceCurrent does nothing when replaceQuery is empty', () => {
    const { result } = renderHook(() =>
      useSearch(paragraphs, {}, pushState, saveDraft)
    );
    act(() => result.current.setSearchQuery('world'));
    act(() => result.current.searchReplaceCurrent());
    expect(pushState).not.toHaveBeenCalled();
  });
});
