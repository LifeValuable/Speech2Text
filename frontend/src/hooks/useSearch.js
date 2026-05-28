import { useState, useCallback, useMemo } from 'react';
import { useToast } from '../components/Toast';

const useSearch = (editedParagraphs, speakerNames, pushState, saveDraft) => {
  const addToast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [query, setQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  const buildRegex = useCallback((q, flags = '') => {
    if (!q) return null;
    try {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
      return new RegExp(pattern, (matchCase ? '' : 'i') + flags);
    } catch {
      return null;
    }
  }, [matchCase, wholeWord]);

  const matches = useMemo(() => {
    const regex = buildRegex(query);
    if (!regex) return [];
    const results = [];
    editedParagraphs.forEach((para, pi) => {
      para.words.forEach((word, wi) => {
        if (word.deleted) return;
        if (regex.test(word.word)) results.push({ pi, wi });
      });
    });
    return results;
  }, [query, buildRegex, editedParagraphs]);

  const openSearch = useCallback((withReplace = false) => {
    setIsOpen(true);
    setShowReplace(withReplace);
  }, []);

  const hideSearch = useCallback(() => {
    setIsOpen(false);
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
    setQuery('');
    setReplaceQuery('');
    setCurrentMatchIndex(0);
  }, []);

  const goNext = useCallback(() => {
    if (!matches.length) return;
    setCurrentMatchIndex(i => (i + 1) % matches.length);
  }, [matches.length]);

  const goPrev = useCallback(() => {
    if (!matches.length) return;
    setCurrentMatchIndex(i => (i - 1 + matches.length) % matches.length);
  }, [matches.length]);

  const replaceCurrent = useCallback(() => {
    if (!matches.length || !replaceQuery) return;
    const { pi, wi } = matches[currentMatchIndex];
    const regex = buildRegex(query);
    if (!regex) return;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words[wi] = { ...updated[pi].words[wi], word: updated[pi].words[wi].word.replace(regex, replaceQuery) };
    pushState({ paragraphs: updated, speakerNames }, 'Replace');
    saveDraft(updated, speakerNames, 'Replace');
    setCurrentMatchIndex(i => Math.max(0, Math.min(i, matches.length - 2)));
  }, [matches, currentMatchIndex, replaceQuery, query, buildRegex, editedParagraphs, speakerNames, pushState, saveDraft]);

  const replaceAll = useCallback(() => {
    if (!matches.length || !replaceQuery) return;
    const regex = buildRegex(query, 'g');
    if (!regex) return;
    const updated = editedParagraphs.map(p => ({
      ...p,
      words: p.words.map(w =>
        w.deleted ? w : { ...w, word: w.word.replace(regex, replaceQuery) }
      ),
    }));
    const count = matches.length;
    pushState({ paragraphs: updated, speakerNames }, `Replace all (${count})`);
    saveDraft(updated, speakerNames, `Replace all (${count})`);
    setCurrentMatchIndex(0);
    addToast(`Replaced ${count} occurrence${count !== 1 ? 's' : ''}`, 'success');
  }, [matches, replaceQuery, query, buildRegex, editedParagraphs, speakerNames, pushState, saveDraft, addToast]);

  return {
    searchOpen: isOpen,
    showReplace, setShowReplace,
    searchQuery: query, setSearchQuery: setQuery,
    replaceQuery, setReplaceQuery,
    matchCase, setMatchCase,
    wholeWord, setWholeWord,
    searchMatches: matches,
    currentMatchIndex,
    openSearch, hideSearch, closeSearch,
    searchGoNext: goNext,
    searchGoPrev: goPrev,
    searchReplaceCurrent: replaceCurrent,
    searchReplaceAll: replaceAll,
  };
};

export default useSearch;