import { useState, useEffect, useCallback, useRef } from 'react';

const useSpeakerOperations = (editedParagraphs, speakerNames, pushState, saveDraft) => {
  const [selectedWords, setSelectedWords] = useState([]);
  const [showSpeakerMenu, setShowSpeakerMenu] = useState(null);
  const anchorRef = useRef(null);

  useEffect(() => {
    if (!showSpeakerMenu) return;
    const handleClick = () => setShowSpeakerMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [showSpeakerMenu]);

  const clearSelectedWords = useCallback(() => {
    anchorRef.current = null;
    setSelectedWords([]);
  }, []);

  const handleWordSelect = useCallback((pi, wi, e) => {
    if (e.shiftKey) {
      // Range selection: from anchor to clicked word
      const anchor = anchorRef.current;
      if (!anchor) {
        anchorRef.current = { pi, wi };
        setSelectedWords([{ pi, wi }]);
        return;
      }
      let [aPi, aWi, bPi, bWi] = [anchor.pi, anchor.wi, pi, wi];
      if (aPi > bPi || (aPi === bPi && aWi > bWi)) {
        [aPi, aWi, bPi, bWi] = [bPi, bWi, aPi, aWi];
      }
      const range = [];
      for (let p = aPi; p <= bPi; p++) {
        const para = editedParagraphs[p];
        if (!para) continue;
        const wStart = p === aPi ? aWi : 0;
        const wEnd = p === bPi ? bWi : para.words.length - 1;
        for (let w = wStart; w <= wEnd; w++) {
          if (!para.words[w]?.deleted) range.push({ pi: p, wi: w });
        }
      }
      setSelectedWords(range);
    } else {
      // Ctrl/Meta: toggle individual word, set as new anchor
      anchorRef.current = { pi, wi };
      setSelectedWords(prev => {
        const exists = prev.find(s => s.pi === pi && s.wi === wi);
        return exists
          ? prev.filter(s => !(s.pi === pi && s.wi === wi))
          : [...prev, { pi, wi }];
      });
    }
  }, [editedParagraphs]);

  const handleContextMenu = useCallback((e, pi) => {
    e.preventDefault();
    setShowSpeakerMenu({ x: e.clientX, y: e.clientY, pi });
  }, []);

  const handleAssignSpeaker = useCallback((speaker) => {
    if (!showSpeakerMenu) return;
    const { pi } = showSpeakerMenu;

    if (selectedWords.length === 0) {
      const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
      updated[pi] = { ...updated[pi], speaker };
      pushState({ paragraphs: updated, speakerNames }, 'Назначение спикера');
      saveDraft(updated, speakerNames, 'Назначение спикера');
    } else {
      const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
      const indices = selectedWords.filter(s => s.pi === pi).map(s => s.wi).sort((a, b) => a - b);
      if (indices.length === 0) return;
      const isContinuous = indices.every((idx, i) => i === 0 || idx === indices[i - 1] + 1);
      if (!isContinuous) return;
      const { words: origWords, speaker: origSpeaker } = updated[pi];
      const [first, last] = [indices[0], indices[indices.length - 1]];
      const before = origWords.slice(0, first);
      const selected = origWords.slice(first, last + 1);
      const after = origWords.slice(last + 1);
      const result = [];
      if (before.length) result.push({ speaker: origSpeaker, start: before[0].start, end: before[before.length - 1].end, words: before });
      if (selected.length) result.push({ speaker, start: selected[0].start, end: selected[selected.length - 1].end, words: selected });
      if (after.length) result.push({ speaker: origSpeaker, start: after[0].start, end: after[after.length - 1].end, words: after });
      updated.splice(pi, 1, ...result);
      pushState({ paragraphs: updated, speakerNames }, 'Разбивка абзаца');
      saveDraft(updated, speakerNames, 'Разбивка абзаца');
    }
    setShowSpeakerMenu(null);
    clearSelectedWords();
  }, [showSpeakerMenu, selectedWords, editedParagraphs, speakerNames, saveDraft, pushState, clearSelectedWords]);

  const handleSpeakerRenameCommit = useCallback((originalKey, newName) => {
    const updated = { ...speakerNames, [originalKey]: newName };
    pushState({ paragraphs: editedParagraphs, speakerNames: updated }, 'Переименование спикера');
    saveDraft(editedParagraphs, updated, 'Переименование спикера');
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleParagraphEdit = useCallback((pi, newWords) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi] = { ...updated[pi], words: newWords };
    pushState({ paragraphs: updated, speakerNames }, 'Редактирование абзаца');
    saveDraft(updated, speakerNames, 'Редактирование абзаца');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleMergeParagraphs = useCallback((pi1, pi2) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi1].words = [...updated[pi1].words, ...updated[pi2].words];
    updated[pi1].end = updated[pi2].end;
    updated.splice(pi2, 1);
    pushState({ paragraphs: updated, speakerNames }, 'Объединение абзацев');
    saveDraft(updated, speakerNames, 'Объединение абзацев');
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleMergeSpeakers = useCallback((fromKey, toKey) => {
    const updated = editedParagraphs.map(p =>
      p.speaker === fromKey ? { ...p, speaker: toKey } : p
    );
    const newNames = { ...speakerNames };
    delete newNames[fromKey];
    pushState({ paragraphs: updated, speakerNames: newNames }, 'Объединение спикеров');
    saveDraft(updated, newNames, 'Объединение спикеров');
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  return {
    selectedWords, setSelectedWords, clearSelectedWords, showSpeakerMenu, setShowSpeakerMenu,
    handleWordSelect, handleContextMenu, handleAssignSpeaker,
    handleSpeakerRenameCommit, handleParagraphEdit, handleMergeParagraphs,
    handleMergeSpeakers,
  };
};

export default useSpeakerOperations;