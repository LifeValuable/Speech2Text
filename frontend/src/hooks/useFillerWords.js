import { useCallback } from 'react';

export const DEFAULT_FILLERS = [
  'um', 'uh', 'like', 'you know', 'i mean', 'kind of', 'sort of',
  'basically', 'literally', 'actually', 'right', 'okay', 'so',
  'эм', 'э', 'ну', 'вот', 'типа', 'короче', 'значит', 'как бы', 'ладно', 'так', 'да', 'ну да',
];

const normalize = (word) => word.toLowerCase().replace(/[.,!?;:'"«»]/g, '').trim();

const useFillerWords = (editedParagraphs, speakerNames, pushState, saveDraft) => {
  const findFillers = useCallback((customFillers = []) => {
    const allFillers = new Set([...DEFAULT_FILLERS, ...customFillers].map(f => f.toLowerCase().trim()));
    const found = {};

    editedParagraphs.forEach((para, pi) => {
      para.words.forEach((word, wi) => {
        if (word.deleted) return;
        const norm = normalize(word.word);
        if (allFillers.has(norm)) {
          if (!found[norm]) found[norm] = [];
          found[norm].push({ pi, wi, word: word.word });
        }
      });
    });

    return found;
  }, [editedParagraphs]);

  const applyFillers = useCallback((fillerKeys) => {
    const fillerSet = new Set(fillerKeys.map(f => f.toLowerCase().trim()));
    const updated = editedParagraphs.map(p => ({
      ...p,
      words: p.words.map(w => {
        if (w.deleted) return w;
        const norm = normalize(w.word);
        return fillerSet.has(norm) ? { ...w, deleted: true } : w;
      }),
    }));
    pushState({ paragraphs: updated, speakerNames }, 'Удаление слов-паразитов');
    saveDraft(updated, speakerNames, 'Удаление слов-паразитов');
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  return { findFillers, applyFillers };
};

export default useFillerWords;