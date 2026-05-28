import { useState, useCallback } from 'react';

const useWordOperations = (editedParagraphs, speakerNames, pushState, saveDraft, playerRef) => {
  const [editingWord, setEditingWord] = useState(null);
  const [wordPopup, setWordPopup] = useState(null);

  const handleWordClick = useCallback((time) => {
    if (playerRef.current) { playerRef.current.seek(time); }
    setEditingWord(null);
  }, [playerRef]);

  const handleWordEdit = useCallback((pi, wi, newText) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words[wi] = { ...updated[pi].words[wi], word: newText };
    pushState({ paragraphs: updated, speakerNames }, 'Редактирование слова');
    saveDraft(updated, speakerNames, 'Редактирование слова');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleWordEditFinish = useCallback((pi, wi, newText) => {
    if (newText.trim()) handleWordEdit(pi, wi, newText.trim());
    setEditingWord(null);
  }, [handleWordEdit]);

  const handleWordDelete = useCallback((pi, wi) => {
    if (editedParagraphs[pi].words.length <= 1) return;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words.splice(wi, 1);
    pushState({ paragraphs: updated, speakerNames }, 'Удаление слова');
    saveDraft(updated, speakerNames, 'Удаление слова');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleWordEditStart = useCallback((pi, wi) => setEditingWord({ pi, wi }), []);

  const handleWordAltClick = useCallback((pi, wi, event) => {
    const rect = event.target.getBoundingClientRect();
    setWordPopup({
      pi, wi,
      position: {
        x: Math.min(rect.left, window.innerWidth - 360),
        y: Math.min(rect.bottom + 8, window.innerHeight - 500),
      },
    });
  }, []);

  const handleWordPopupSave = useCallback(({ text, start, end, speaker, paragraphIndex, wordIndex }) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[paragraphIndex].words[wordIndex] = { ...updated[paragraphIndex].words[wordIndex], word: text, start, end };

    if (speaker !== updated[paragraphIndex].speaker) {
      const para = updated[paragraphIndex];
      const beforeWords = para.words.slice(0, wordIndex);
      const afterWords = para.words.slice(wordIndex + 1);
      const splitWord = { ...para.words[wordIndex] };
      const result = [];
      if (beforeWords.length > 0) result.push({ speaker: para.speaker, start: beforeWords[0].start, end: beforeWords[beforeWords.length - 1].end, words: beforeWords });
      result.push({ speaker, start: splitWord.start, end: splitWord.end, words: [splitWord] });
      if (afterWords.length > 0) result.push({ speaker: para.speaker, start: afterWords[0].start, end: afterWords[afterWords.length - 1].end, words: afterWords });
      updated.splice(paragraphIndex, 1, ...result);
    }
    pushState({ paragraphs: updated, speakerNames }, 'Редактирование слова');
    saveDraft(updated, speakerNames, 'Редактирование слова');
    setWordPopup(null);
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupMergePrev = useCallback(() => {
    if (!wordPopup || wordPopup.wi === 0) return;
    const { pi, wi } = wordPopup;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const prev = updated[pi].words[wi - 1];
    const curr = updated[pi].words[wi];
    updated[pi].words.splice(wi - 1, 2, {
      ...curr, word: prev.word + ' ' + curr.word, start: prev.start, end: curr.end,
      confidence: Math.round(((prev.confidence || 0.87) + (curr.confidence || 0.87)) / 2 * 100) / 100,
    });
    pushState({ paragraphs: updated, speakerNames }, 'Объединение слов');
    saveDraft(updated, speakerNames, 'Объединение слов');
    setWordPopup(p => p ? { ...p, wi: wi - 1 } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupMergeNext = useCallback(() => {
    if (!wordPopup || wordPopup.wi >= (editedParagraphs[wordPopup.pi]?.words.length || 0) - 1) return;
    const { pi, wi } = wordPopup;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const curr = updated[pi].words[wi];
    const next = updated[pi].words[wi + 1];
    updated[pi].words.splice(wi, 2, {
      ...curr, word: curr.word + ' ' + next.word, end: next.end,
      confidence: Math.round(((curr.confidence || 0.87) + (next.confidence || 0.87)) / 2 * 100) / 100,
    });
    pushState({ paragraphs: updated, speakerNames }, 'Объединение слов');
    saveDraft(updated, speakerNames, 'Объединение слов');
    setWordPopup(p => p ? { ...p, wi } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupSplit = useCallback(() => {
    if (!wordPopup) return;
    const { pi, wi } = wordPopup;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const word = updated[pi].words[wi];
    const text = word.word;
    const separators = [' ', '-', '—', ',', '.', ';', ':'];
    const mid = Math.floor(text.length / 2);
    let splitIndex = -1;
    for (let offset = 0; offset < mid; offset++) {
      const l = mid - offset - 1, r = mid + offset;
      if (l >= 0 && separators.includes(text[l])) { splitIndex = l; break; }
      if (r < text.length && separators.includes(text[r])) { splitIndex = r; break; }
    }
    if (splitIndex === -1) splitIndex = mid;
    let left = text.slice(0, splitIndex).trim();
    let right = text.slice(splitIndex).trim();
    if (right && separators.includes(right[0])) right = right.slice(1).trim();
    if (!left || !right) { left = text.slice(0, mid) || text[0]; right = text.slice(mid) || '_'; }
    const splitTime = word.start + (word.end - word.start) * (left.length / text.length);
    updated[pi].words.splice(wi, 1,
      { ...word, word: left, end: splitTime },
      { ...word, word: right, start: splitTime },
    );
    pushState({ paragraphs: updated, speakerNames }, 'Разбивка слова');
    saveDraft(updated, speakerNames, 'Разбивка слова');
    setWordPopup(null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupDelete = useCallback(() => {
    if (!wordPopup) return;
    const { pi, wi } = wordPopup;
    if (editedParagraphs[pi].words.length <= 1) return;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words.splice(wi, 1);
    pushState({ paragraphs: updated, speakerNames }, 'Удаление слова');
    saveDraft(updated, speakerNames, 'Удаление слова');
    setWordPopup(prev => {
      if (!prev) return null;
      const newLength = updated[pi]?.words.length || 0;
      return newLength === 0 ? null : { ...prev, wi: Math.min(prev.wi, newLength - 1) };
    });
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupInsertAfter = useCallback(() => {
    if (!wordPopup) return;
    const { pi, wi } = wordPopup;
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const cur = updated[pi].words[wi];
    updated[pi].words.splice(wi + 1, 0, { word: '[new]', start: cur.end, end: cur.end + 0.5, confidence: 1 });
    pushState({ paragraphs: updated, speakerNames }, 'Вставка слова');
    saveDraft(updated, speakerNames, 'Вставка слова');
    setWordPopup(p => p ? { ...p, wi: wi + 1 } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleSplitParagraph = useCallback((pi, wi) => {
    const para = editedParagraphs[pi];
    if (!para || wi <= 0 || wi >= para.words.length) return;
    const before = para.words.slice(0, wi);
    const after = para.words.slice(wi);
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated.splice(pi, 1,
      { ...para, words: before, end: before[before.length - 1].end },
      { ...para, words: after, start: after[0].start },
    );
    pushState({ paragraphs: updated, speakerNames }, 'Разбивка абзаца');
    saveDraft(updated, speakerNames, 'Разбивка абзаца');
    setWordPopup(null);
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  return {
    editingWord, wordPopup, setWordPopup,
    handleWordClick, handleWordEditStart, handleWordEditFinish, handleWordAltClick, handleWordDelete,
    handleWordPopupSave, handleWordPopupMergePrev, handleWordPopupMergeNext,
    handleWordPopupSplit, handleWordPopupDelete, handleWordPopupInsertAfter,
    handleSplitParagraph,
  };
};

export default useWordOperations;