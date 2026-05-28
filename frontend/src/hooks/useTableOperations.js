import { useCallback } from 'react';

const useTableOperations = (editedParagraphs, speakerNames, pushState, saveDraft) => {
  const handleTableUpdateWord = useCallback((pi, wi, updatedWord) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words[wi] = updatedWord;
    pushState({ paragraphs: updated, speakerNames }, 'Редактирование слова (табл.)');
    saveDraft(updated, speakerNames, 'Редактирование слова (табл.)');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableInsertWord = useCallback((pi, atIndex) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const words = updated[pi].words;
    const prev = atIndex > 0 ? words[atIndex - 1] : null;
    const next = atIndex < words.length ? words[atIndex] : null;
    let start = prev ? prev.end : (next ? Math.max(0, next.start - 1) : 0);
    let end = next ? next.start : (prev ? prev.end + 1 : 1);
    if (start >= end) { const mid = (start + end) / 2; start = mid - 0.05; end = mid + 0.05; }
    words.splice(atIndex, 0, { word: '[new]', start, end, confidence: 1 });
    pushState({ paragraphs: updated, speakerNames }, 'Вставка слова (табл.)');
    saveDraft(updated, speakerNames, 'Вставка слова (табл.)');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableAddWord = useCallback((pi) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const last = updated[pi].words[updated[pi].words.length - 1];
    updated[pi].words.push({ word: '[new]', start: last ? last.end + 1 : 0, end: last ? last.end + 2 : 1, confidence: 1 });
    pushState({ paragraphs: updated, speakerNames }, 'Добавление слова (табл.)');
    saveDraft(updated, speakerNames, 'Добавление слова (табл.)');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableDeleteWords = useCallback((pi, indices) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    if (updated[pi].words.length - indices.length < 1) return;
    const set = new Set(indices);
    updated[pi].words = updated[pi].words.filter((_, i) => !set.has(i));
    pushState({ paragraphs: updated, speakerNames }, 'Удаление слов (табл.)');
    saveDraft(updated, speakerNames, 'Удаление слов (табл.)');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableMergeWords = useCallback((pi, indices) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const sorted = [...indices].sort((a, b) => a - b);
    const toMerge = sorted.map(i => updated[pi].words[i]);
    const merged = { word: toMerge.map(w => w.word).join(' '), start: toMerge[0].start, end: toMerge[toMerge.length - 1].end, confidence: 1 };
    const set = new Set(sorted);
    const newWords = updated[pi].words.filter((_, i) => !set.has(i));
    newWords.splice(sorted[0], 0, merged);
    updated[pi].words = newWords;
    pushState({ paragraphs: updated, speakerNames }, 'Объединение слов (табл.)');
    saveDraft(updated, speakerNames, 'Объединение слов (табл.)');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  return {
    handleTableUpdateWord, handleTableInsertWord, handleTableAddWord,
    handleTableDeleteWords, handleTableMergeWords,
  };
};

export default useTableOperations;