import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Undo2, Redo2, History, Keyboard } from 'lucide-react';
import useUndoRedo from '../hooks/useUndoRedo';
import { exportTxt, exportSrt, exportVtt, exportJson, exportPdf } from '../utils/export';
import AudioPlayer from './AudioPlayer';
import TranscriptView from './TranscriptView';
import { Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Modal from './Modal';
import { useToast } from './Toast';
import HistoryPanel from './HistoryPanel';
import WordPopup from './WordPopup';
import ShortcutsModal from './ShortcutsModal';

const SPEAKER_PALETTE = [
  { pill: 'bg-violet-500/15 text-violet-500', dot: 'bg-violet-500', active: 'ring-violet-400' },
  { pill: 'bg-emerald-500/15 text-emerald-500', dot: 'bg-emerald-500', active: 'ring-emerald-400' },
  { pill: 'bg-blue-500/15 text-blue-500', dot: 'bg-blue-500', active: 'ring-blue-400' },
  { pill: 'bg-amber-500/15 text-amber-500', dot: 'bg-amber-500', active: 'ring-amber-400' },
  { pill: 'bg-rose-500/15 text-rose-500', dot: 'bg-rose-500', active: 'ring-rose-400' },
  { pill: 'bg-cyan-500/15 text-cyan-500', dot: 'bg-cyan-500', active: 'ring-cyan-400' },
];

const downloadBlob = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const mergeAdjacent = (paragraphs) => {
  if (!paragraphs || paragraphs.length <= 1) return paragraphs;
  const merged = [];
  for (let i = 0; i < paragraphs.length; i++) {
    const last = merged[merged.length - 1];
    if (last && last.speaker === paragraphs[i].speaker) {
      last.words = [...last.words, ...paragraphs[i].words];
      last.end = paragraphs[i].end;
    } else {
      merged.push({ ...paragraphs[i], words: [...paragraphs[i].words] });
    }
  }
  return merged;
};

const TranscriptEditor = ({ transcriptData, audioSrc }) => {
  const playerRef = useRef(null);
  const taskId = transcriptData.taskId || window.location.pathname.split('/').pop();
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [hasExported, setHasExported] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const addToast = useToast();
  const [editingWord, setEditingWord] = useState(null);
  const [showSpeakerMenu, setShowSpeakerMenu] = useState(null);
  const [selectedWords, setSelectedWords] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [wordPopup, setWordPopup] = useState(null);
  const [expandedParagraph, setExpandedParagraph] = useState(null); // { pi, wi, position: {x, y} }
  const [showShortcuts, setShowShortcuts] = useState(false);

  // ─── saveDraft объявлен РАНЬШЕ всех, кто его использует ───
  const saveTimerRef = useRef(null);
  const saveDraft = useCallback((paragraphs, names) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(`draft_${taskId}`, JSON.stringify({
          paragraphs,
          speakerNames: names,
          savedAt: Date.now(),
        }));
      } catch {}
    }, 2000);
  }, [taskId]);

  const getInitialParagraphs = useCallback(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(`draft_${taskId}`));
      if (draft && draft.savedAt && Date.now() - draft.savedAt < 24 * 60 * 60 * 1000) {
        return draft.paragraphs;
      }
    } catch {}
    return mergeAdjacent(transcriptData.paragraphs || []);
  }, [transcriptData.paragraphs, taskId]);

  const getInitialSpeakers = useCallback(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(`draft_${taskId}`));
      if (draft && draft.savedAt && Date.now() - draft.savedAt < 24 * 60 * 60 * 1000) {
        return draft.speakerNames;
      }
    } catch {}
    return Object.fromEntries((transcriptData.speakers || []).map(s => [s, s]));
  }, [transcriptData.speakers, taskId]);

  const initialParagraphs = useMemo(() => getInitialParagraphs(), [getInitialParagraphs]);
  const initialSpeakers = useMemo(() => getInitialSpeakers(), [getInitialSpeakers]);

  const {
    currentState: editorState,
    canUndo,
    canRedo,
    historyList,
    pushState,
    undo,
    redo,
    jumpTo,
  } = useUndoRedo({
    paragraphs: initialParagraphs,
    speakerNames: initialSpeakers,
  });

  const editedParagraphs = editorState?.paragraphs || initialParagraphs;
  const speakerNames = editorState?.speakerNames || initialSpeakers;

  const draftToastShown = useRef(false);
  useEffect(() => {
    if (draftToastShown.current) return;
    draftToastShown.current = true;
    try {
      const draft = JSON.parse(localStorage.getItem(`draft_${taskId}`));
      if (draft && draft.savedAt && Date.now() - draft.savedAt < 24 * 60 * 60 * 1000) {
        if (JSON.stringify(draft.paragraphs) !== JSON.stringify(transcriptData.paragraphs) ||
            JSON.stringify(draft.speakerNames) !== JSON.stringify(Object.fromEntries((transcriptData.speakers || []).map(s => [s, s])))) {
          addToast('Draft restored from previous session', 'success');
        }
      }
    } catch {}
    setDraftRestored(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const speakerColorMap = useMemo(() => {
    const speakers = transcriptData.speakers || [];
    return Object.fromEntries(speakers.map((s, i) => [s, i % SPEAKER_PALETTE.length]));
  }, [transcriptData.speakers]);

  useEffect(() => {
    let rafId;
    const tick = () => {
      if (playerRef.current) setCurrentTime(playerRef.current.currentTime);
      rafId = requestAnimationFrame(tick);
    };
    if (isPlaying) rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  useEffect(() => {
    if (!showSpeakerMenu) return;
    const handleClick = () => setShowSpeakerMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [showSpeakerMenu]);

  const doUndo = useCallback(() => {
    const restoredState = undo();
    if (restoredState) saveDraft(restoredState.paragraphs, restoredState.speakerNames);
  }, [undo, saveDraft]);

  const doRedo = useCallback(() => {
    const restoredState = redo();
    if (restoredState) saveDraft(restoredState.paragraphs, restoredState.speakerNames);
  }, [redo, saveDraft]);

  // ─── Горячие клавиши (saveDraft уже определён выше) ───
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName;
      const editable = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !editable) {
        e.preventDefault();
        doUndo();
        return;
      }

      // Shortcuts panel: ?
      if (e.key === '?' && !editable) {
        e.preventDefault();
        setShowShortcuts(prev => !prev);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey && !editable) {
        e.preventDefault();
        doRedo();
        return;
      }

      if (e.code === 'Space' && !editable) {
        e.preventDefault();
        handleTogglePlay();
      }
      if (e.code === 'ArrowLeft' && !editable) {
        e.preventDefault();
        playerRef.current?.skip(-5);
      }
      if (e.code === 'ArrowRight' && !editable) {
        e.preventDefault();
        playerRef.current?.skip(5);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isPlaying, doUndo, doRedo]);

  const handleTogglePlay = useCallback(() => {
    if (!playerRef.current) return;
    if (isPlaying) { playerRef.current.pause(); setIsPlaying(false); }
    else { playerRef.current.play(); setIsPlaying(true); }
  }, [isPlaying]);

  const handleWordClick = useCallback((time) => {
    if (playerRef.current) { playerRef.current.seek(time); setCurrentTime(time); }
    setSelectedWords([]);
  }, []);

  const handleWordEdit = useCallback((pi, wi, newText) => {
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words[wi] = { ...updated[pi].words[wi], word: newText };
    pushState({ paragraphs: updated, speakerNames }, 'Edit word');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleWordEditFinish = useCallback((pi, wi, newText) => {
    if (newText.trim()) {
      handleWordEdit(pi, wi, newText.trim());
    }
    setEditingWord(null);
  }, [handleWordEdit]);

  const handleWordDelete = useCallback((pi, wi) => {
    const prev = editedParagraphs;
    if (prev[pi].words.length <= 1) return;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words.splice(wi, 1);
    pushState({ paragraphs: updated, speakerNames }, 'Delete word');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleWordEditStart = useCallback((pi, wi) => {
    setEditingWord({ pi, wi });
  }, []);

  const handleWordAltClick = useCallback((pi, wi, event) => {
    const rect = event.target.getBoundingClientRect();
    setWordPopup({
      pi,
      wi,
      position: {
        x: Math.min(rect.left, window.innerWidth - 360),
        y: Math.min(rect.bottom + 8, window.innerHeight - 500),
      },
    });
  }, []);

  const handleWordPopupSave = useCallback(({ text, start, end, speaker, paragraphIndex, wordIndex }) => {
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    updated[paragraphIndex].words[wordIndex] = {
      ...updated[paragraphIndex].words[wordIndex],
      word: text,
      start,
      end,
    };
    // Если сменили спикера для одного слова — создаём новый абзац
    if (speaker !== updated[paragraphIndex].speaker) {
      const para = updated[paragraphIndex];
      const beforeWords = para.words.slice(0, wordIndex);
      const afterWords = para.words.slice(wordIndex + 1);
      const splitWord = { ...para.words[wordIndex] };

      const result = [];
      if (beforeWords.length > 0) {
        result.push({
          speaker: para.speaker,
          start: beforeWords[0].start,
          end: beforeWords[beforeWords.length - 1].end,
          words: beforeWords,
        });
      }
      result.push({
        speaker,
        start: splitWord.start,
        end: splitWord.end,
        words: [splitWord],
      });
      if (afterWords.length > 0) {
        result.push({
          speaker: para.speaker,
          start: afterWords[0].start,
          end: afterWords[afterWords.length - 1].end,
          words: afterWords,
        });
      }
      updated.splice(paragraphIndex, 1, ...result);
    }
    pushState({ paragraphs: updated, speakerNames }, 'Edit word');
    saveDraft(updated, speakerNames);
    setWordPopup(null);
  }, [editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupMergePrev = useCallback(() => {
    if (!wordPopup || wordPopup.wi === 0) return;
    const { pi, wi } = wordPopup;
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    const prevWord = updated[pi].words[wi - 1];
    const currWord = updated[pi].words[wi];
    const mergedWord = {
      ...currWord,
      word: prevWord.word + ' ' + currWord.word,
      start: prevWord.start,
      end: currWord.end,
      confidence: Math.round(((prevWord.confidence || 0.87) + (currWord.confidence || 0.87)) / 2 * 100) / 100,
    };
    updated[pi].words.splice(wi - 1, 2, mergedWord);
    pushState({ paragraphs: updated, speakerNames }, 'Merge words');
    saveDraft(updated, speakerNames);
    setWordPopup(prev => prev ? {
      ...prev,
      wi: wi - 1,
      // Текст не обновляем — WordPopup сам прочитает новое слово из editedParagraphs
    } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupMergeNext = useCallback(() => {
    if (!wordPopup || wordPopup.wi >= (editedParagraphs[wordPopup.pi]?.words.length || 0) - 1) return;
    const { pi, wi } = wordPopup;
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    const currWord = updated[pi].words[wi];
    const nextWord = updated[pi].words[wi + 1];
    const mergedWord = {
      ...currWord,
      word: currWord.word + ' ' + nextWord.word,
      start: currWord.start,
      end: nextWord.end,
      confidence: Math.round(((currWord.confidence || 0.87) + (nextWord.confidence || 0.87)) / 2 * 100) / 100,
    };
    updated[pi].words.splice(wi, 2, mergedWord);
    pushState({ paragraphs: updated, speakerNames }, 'Merge words');
    saveDraft(updated, speakerNames);
    setWordPopup(prev => prev ? {
      ...prev,
      wi,
    } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupSplit = useCallback(() => {
    if (!wordPopup) return;
    const { pi, wi } = wordPopup;
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    const word = updated[pi].words[wi];
    const text = word.word;
    
    // Ищем лучшую точку разделения: пробел, дефис, знак препинания или середина
    const separators = [' ', '-', '—', ',', '.', ';', ':'];
    let splitIndex = -1;
    
    // Приоритет: пробел ближе к середине
    const mid = Math.floor(text.length / 2);
    for (let offset = 0; offset < mid; offset++) {
      const leftIdx = mid - offset - 1;
      const rightIdx = mid + offset;
      
      if (leftIdx >= 0 && separators.includes(text[leftIdx])) {
        splitIndex = leftIdx;
        break;
      }
      if (rightIdx < text.length && separators.includes(text[rightIdx])) {
        splitIndex = rightIdx;
        break;
      }
    }
    
    // Если не нашли разделитель — делим пополам
    if (splitIndex === -1) {
      splitIndex = mid;
    }
    
    // Определяем части
    let left = text.slice(0, splitIndex).trim();
    let right = text.slice(splitIndex).trim();
    
    // Убираем разделитель из начала правой части
    if (right && separators.includes(right[0])) {
      right = right.slice(1).trim();
    }
    
    // Если одна из частей пустая — делим пополам насильно
    if (!left || !right) {
      const half = Math.floor(text.length / 2);
      left = text.slice(0, half) || text[0];
      right = text.slice(half) || '_';
    }
    
    // Пропорциональное деление времени
    const duration = word.end - word.start;
    const splitRatio = left.length / text.length;
    const splitTime = word.start + duration * splitRatio;
    
    updated[pi].words.splice(wi, 1,
      { ...word, word: left, end: splitTime },
      { ...word, word: right, start: splitTime },
    );
    
    pushState({ paragraphs: updated, speakerNames }, 'Split word');
    saveDraft(updated, speakerNames);
    
    // Закрываем попап после split — пользователь сам откроет заново
    setWordPopup(null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleWordPopupDelete = useCallback(() => {
    if (!wordPopup) return;
    handleWordDelete(wordPopup.pi, wordPopup.wi);
    setWordPopup(prev => {
      if (!prev) return null;
      const { pi, wi } = prev;
      const para = editedParagraphs[pi];
      const newLength = para ? para.words.length : 0;
      if (newLength === 0) return null;
      // Остаёмся на том же индексе, но не больше последнего
      return { ...prev, wi: Math.min(wi, newLength - 1) };
    });
  }, [wordPopup, editedParagraphs, handleWordDelete]);

  const handleWordPopupInsertAfter = useCallback(() => {
    if (!wordPopup) return;
    const { pi, wi } = wordPopup;
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    const currentWord = updated[pi].words[wi];
    const newWord = {
      word: '[new]',
      start: currentWord.end,
      end: currentWord.end + 0.5,
      confidence: 1,
    };
    updated[pi].words.splice(wi + 1, 0, newWord);
    pushState({ paragraphs: updated, speakerNames }, 'Insert word');
    saveDraft(updated, speakerNames);
    // Обновляем wordPopup с новым wi и свежим editedParagraphs
    const newWi = wi + 1;
    setWordPopup(prev => prev ? {
      ...prev,
      pi,
      wi: newWi,
    } : null);
  }, [wordPopup, editedParagraphs, speakerNames, pushState, saveDraft]);

  const handleParagraphEdit = useCallback((pi, newWords) => {
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    updated[pi] = { ...updated[pi], words: newWords };
    pushState({ paragraphs: updated, speakerNames }, 'Edit paragraph');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleMergeParagraphs = useCallback((pi1, pi2) => {
    const prev = editedParagraphs;
    const updated = prev.map(p => ({ ...p, words: [...p.words] }));
    const p1 = updated[pi1];
    const p2 = updated[pi2];
    p1.words = [...p1.words, ...p2.words];
    p1.end = p2.end;
    updated.splice(pi2, 1);
    pushState({ paragraphs: updated, speakerNames }, 'Merge paragraphs');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleWordSelect = useCallback((pi, wi, e) => {
    if (e.shiftKey) {
      setSelectedWords(prev => {
        const exists = prev.find(s => s.pi === pi && s.wi === wi);
        if (exists) return prev.filter(s => !(s.pi === pi && s.wi === wi));
        return [...prev, { pi, wi }];
      });
    } else {
      setSelectedWords([{ pi, wi }]);
    }
  }, []);

  const handleContextMenu = useCallback((e, pi) => {
    e.preventDefault();
    setShowSpeakerMenu({ x: e.clientX, y: e.clientY, pi });
  }, []);

  const handleAssignSpeaker = useCallback((speaker) => {
    if (!showSpeakerMenu) return;
    const { pi } = showSpeakerMenu;

    if (selectedWords.length === 0) {
      const prev = editedParagraphs;
      const updated = prev.map(p => ({ ...p, words: [...p.words] }));
      updated[pi] = { ...updated[pi], speaker };
      pushState({ paragraphs: updated, speakerNames }, 'Assign speaker');
      saveDraft(updated, speakerNames);
    } else {
      const prev = editedParagraphs;
      const updated = prev.map(p => ({ ...p, words: [...p.words] }));
      const selectedIndices = selectedWords
        .filter(s => s.pi === pi)
        .map(s => s.wi)
        .sort((a, b) => a - b);

      if (selectedIndices.length === 0) return;

      const originalWords = updated[pi].words;
      const originalSpeaker = updated[pi].speaker;

      const firstSelected = selectedIndices[0];
      const lastSelected = selectedIndices[selectedIndices.length - 1];

      const isContinuous = selectedIndices.every((idx, i) =>
        i === 0 || idx === selectedIndices[i - 1] + 1
      );

      if (!isContinuous) return;

      const before = [];
      const selected = [];
      const after = [];

      originalWords.forEach((word, i) => {
        if (i < firstSelected) before.push(word);
        else if (i >= firstSelected && i <= lastSelected) selected.push(word);
        else after.push(word);
      });

      const result = [];
      const currentParagraphs = updated;

      currentParagraphs.splice(pi, 1);

      if (before.length > 0) {
        result.push({
          speaker: originalSpeaker,
          start: before[0].start,
          end: before[before.length - 1].end,
          words: before,
        });
      }

      if (selected.length > 0) {
        result.push({
          speaker,
          start: selected[0].start,
          end: selected[selected.length - 1].end,
          words: selected,
        });
      }

      if (after.length > 0) {
        result.push({
          speaker: originalSpeaker,
          start: after[0].start,
          end: after[after.length - 1].end,
          words: after,
        });
      }

      currentParagraphs.splice(pi, 0, ...result);
      pushState({ paragraphs: currentParagraphs, speakerNames }, 'Split paragraph');
      saveDraft(currentParagraphs, speakerNames);
    }
    setShowSpeakerMenu(null);
    setSelectedWords([]);
  }, [showSpeakerMenu, selectedWords, editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleSpeakerRename = useCallback((originalKey, newName) => {
    const updated = { ...speakerNames, [originalKey]: newName };
    pushState({ paragraphs: editedParagraphs, speakerNames: updated }, 'Rename speaker');
    saveDraft(editedParagraphs, updated);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleExpandParagraph = useCallback((pi) => {
    setExpandedParagraph(prev => prev === pi ? null : pi);
  }, []);

  const handleTableUpdateWord = useCallback((pi, wi, updatedWord) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    updated[pi].words[wi] = updatedWord;
    pushState({ paragraphs: updated, speakerNames }, 'Edit word (table)');
    saveDraft(updated, speakerNames);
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
    pushState({ paragraphs: updated, speakerNames }, 'Insert word (table)');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableAddWord = useCallback((pi) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const last = updated[pi].words[updated[pi].words.length - 1];
    updated[pi].words.push({
      word: '[new]',
      start: last ? last.end + 1 : 0,
      end: last ? last.end + 2 : 1,
      confidence: 1,
    });
    pushState({ paragraphs: updated, speakerNames }, 'Add word (table)');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableDeleteWords = useCallback((pi, indices) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    if (updated[pi].words.length - indices.length < 1) return;
    const indexSet = new Set(indices);
    updated[pi].words = updated[pi].words.filter((_, i) => !indexSet.has(i));
    pushState({ paragraphs: updated, speakerNames }, 'Delete words (table)');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const handleTableMergeWords = useCallback((pi, indices) => {
    const updated = editedParagraphs.map(p => ({ ...p, words: [...p.words] }));
    const sorted = [...indices].sort((a, b) => a - b);
    const toMerge = sorted.map(i => updated[pi].words[i]);
    const merged = {
      word: toMerge.map(w => w.word).join(' '),
      start: toMerge[0].start,
      end: toMerge[toMerge.length - 1].end,
      confidence: 1,
    };
    const indexSet = new Set(sorted);
    const newWords = updated[pi].words.filter((_, i) => !indexSet.has(i));
    newWords.splice(sorted[0], 0, merged);
    updated[pi].words = newWords;
    pushState({ paragraphs: updated, speakerNames }, 'Merge words (table)');
    saveDraft(updated, speakerNames);
  }, [editedParagraphs, speakerNames, saveDraft, pushState]);

  const speakerKeyMap = useMemo(() => {
    const map = {};
    (transcriptData.speakers || []).forEach((s) => {
      map[s] = speakerNames[s] ?? s;
    });
    return map;
  }, [transcriptData.speakers, speakerNames]);

  const resolvedParagraphs = useMemo(() =>
    editedParagraphs.map(p => ({ ...p, speaker: speakerNames[p.speaker] ?? p.speaker })),
    [editedParagraphs, speakerNames]
  );

  const speakerColorClasses = useMemo(() => {
    const speakers = transcriptData.speakers || [];
    const map = {};
    const palettes = [
      { border: 'border-violet-400', bg: 'bg-violet-500/10', pill: 'bg-violet-500/15 text-violet-500' },
      { border: 'border-emerald-400', bg: 'bg-emerald-500/10', pill: 'bg-emerald-500/15 text-emerald-500' },
      { border: 'border-blue-400', bg: 'bg-blue-500/10', pill: 'bg-blue-500/15 text-blue-500' },
      { border: 'border-amber-400', bg: 'bg-amber-500/10', pill: 'bg-amber-500/15 text-amber-500' },
      { border: 'border-rose-400', bg: 'bg-rose-500/10', pill: 'bg-rose-500/15 text-rose-500' },
      { border: 'border-cyan-400', bg: 'bg-cyan-500/10', pill: 'bg-cyan-500/15 text-cyan-500' },
    ];
    speakers.forEach((s, i) => {
      const displayName = speakerNames[s] ?? s;
      map[displayName] = palettes[i % palettes.length];
    });
    return map;
  }, [transcriptData.speakers, speakerNames]);

  const handleExport = useCallback((format) => {
    const paragraphs = resolvedParagraphs;
    let content = '', mime = 'text/plain', filename = 'transcript';

    if (format === 'txt') {
      content = exportTxt(paragraphs);
      filename += '.txt';
    } else if (format === 'srt') {
      content = exportSrt(paragraphs);
      filename += '.srt';
    } else if (format === 'vtt') {
      content = exportVtt(paragraphs);
      filename += '.vtt';
    } else if (format === 'json') {
      content = exportJson(Object.values(speakerNames), paragraphs);
      mime = 'application/json';
      filename += '.json';
    } else if (format === 'pdf') {
      exportPdf(paragraphs, 'transcript');
      addToast('PDF opened for printing', 'success');
      localStorage.removeItem(`draft_${taskId}`);
      if (!hasExported && !sessionStorage.getItem('emailPopupShown')) {
        setShowEmailModal(true);
        setHasExported(true);
        sessionStorage.setItem('emailPopupShown', 'true');
      }
      return;
    }

    downloadBlob(content, filename, mime);
    addToast(`Exported as ${format.toUpperCase()}`, 'success');
    localStorage.removeItem(`draft_${taskId}`);

    if (!hasExported && !sessionStorage.getItem('emailPopupShown')) {
      setShowEmailModal(true);
      setHasExported(true);
      sessionStorage.setItem('emailPopupShown', 'true');
    }
  }, [resolvedParagraphs, speakerNames, hasExported, addToast, taskId]);

  const handleEmailSubmit = () => {
    if (!email) return;
    setShowEmailModal(false);
    setEmail('');
    addToast("You're on the list! 🎉", 'success');
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 pt-4">
            {/* Undo/Redo Toolbar */}
            <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-text-tertiary font-mono">
          {historyList.length} changes
        </span>
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={() => {
              const restored = undo();
              if (restored) saveDraft(restored.paragraphs, restored.speakerNames);
            }}
            disabled={!canUndo}
            className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={16} className="text-text-secondary" />
          </button>
          <button
            onClick={() => {
              const restored = redo();
              if (restored) saveDraft(restored.paragraphs, restored.speakerNames);
            }}
            disabled={!canRedo}
            className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 size={16} className="text-text-secondary" />
          </button>
          <div className="w-px h-5 bg-border-secondary mx-1" />
          <button
            data-history-trigger="true"
            onClick={() => setShowHistory(!showHistory)}
            className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-accent-soft text-accent' : 'hover:bg-bg-tertiary text-text-secondary'}`}
            aria-label="History"
            title="History"
          >
            <History size={16} />
          </button>
          <button
            onClick={() => setShowShortcuts(true)}
            className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
            aria-label="Keyboard shortcuts"
            title="Shortcuts (?)"
          >
            <Keyboard size={16} />
          </button>
          <AnimatePresence>
            {showHistory && (
              <HistoryPanel
                historyList={historyList}
                jumpTo={(index) => {
                  const restored = jumpTo(index);
                  if (restored) saveDraft(restored.paragraphs, restored.speakerNames);
                }}
                onClose={() => setShowHistory(false)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>

      <AudioPlayer
        ref={playerRef}
        src={audioSrc}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        className="mb-6"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <TranscriptView
            paragraphs={resolvedParagraphs}
            currentTime={currentTime}
            onWordClick={handleWordClick}
            onWordEditStart={handleWordEditStart}
            onWordAltClick={handleWordAltClick}
            onWordEditFinish={handleWordEditFinish}
            onWordDelete={handleWordDelete}
            onWordSelect={handleWordSelect}
            onContextMenu={handleContextMenu}
            onParagraphEdit={handleParagraphEdit}
            onMergeParagraphs={handleMergeParagraphs}
            selectedWords={selectedWords}
            editingWord={editingWord}
            onSpeakerRename={handleSpeakerRename}
            speakerColorClasses={speakerColorClasses}
            expandedParagraph={expandedParagraph}
            onExpandParagraph={handleExpandParagraph}
            onTableUpdateWord={handleTableUpdateWord}
            onTableAddWord={handleTableAddWord}
            onTableInsertWord={handleTableInsertWord}
            onTableDeleteWords={handleTableDeleteWords}
            onTableMergeWords={handleTableMergeWords}
            onUndo={doUndo}
            onRedo={doRedo}
          />
        </div>

        <aside className="space-y-4">
          <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
            <h3 className="font-semibold text-text-primary mb-3 text-sm">Speakers</h3>
            <div className="space-y-2">
              {(transcriptData.speakers || []).map((originalKey) => {
                const palette = SPEAKER_PALETTE[speakerColorMap[originalKey] ?? 0];
                return (
                  <div key={originalKey} className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} />
                    <input
                      value={speakerNames[originalKey] ?? originalKey}
                      onChange={(e) => handleSpeakerRename(originalKey, e.target.value)}
                      className="flex-1 text-sm bg-bg-tertiary border border-border-secondary rounded-lg px-2 py-1.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
                      aria-label={`Rename speaker ${originalKey}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
            <h3 className="font-semibold text-text-primary mb-3 text-sm">Export</h3>
            <div className="grid grid-cols-2 gap-2">
              {['txt', 'srt', 'vtt', 'json', 'pdf'].map(fmt => (
                <motion.button
                  key={fmt}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleExport(fmt)}
                  className="py-2.5 bg-accent text-white text-sm font-semibold rounded-xl hover:bg-accent-hover transition-colors"
                  aria-label={`Export as ${fmt.toUpperCase()}`}
                >
                  {fmt.toUpperCase()}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="bg-accent-soft rounded-2xl p-5 border border-accent/10">
            <h3 className="font-semibold text-accent mb-1 text-sm">Get Early Access</h3>
            <p className="text-xs text-text-secondary mb-3">Unlimited transcriptions + launch notifications.</p>
            <button
              onClick={() => setShowEmailModal(true)}
              className="w-full py-2.5 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors text-sm font-semibold"
            >
              Subscribe
            </button>
          </div>
        </aside>
      </div>

      {/* Word Popup */}
      <AnimatePresence>
        {wordPopup && editedParagraphs[wordPopup.pi]?.words[wordPopup.wi] && (() => {
          const paragraphSpeaker = editedParagraphs[wordPopup.pi].speaker;
          return (
            <WordPopup
              word={editedParagraphs[wordPopup.pi].words[wordPopup.wi]}
              paragraphIndex={wordPopup.pi}
              wordIndex={wordPopup.wi}
              speaker={paragraphSpeaker}
              speakers={transcriptData.speakers || []}
              speakerNames={speakerNames}
              totalWords={editedParagraphs[wordPopup.pi]?.words.length || 0}
              position={wordPopup.position}
              onSave={handleWordPopupSave}
              onClose={() => setWordPopup(null)}
              onMergePrev={handleWordPopupMergePrev}
              onMergeNext={handleWordPopupMergeNext}
              onSplit={handleWordPopupSplit}
              onDelete={handleWordPopupDelete}
              onInsertAfter={handleWordPopupInsertAfter}
            />
          );
        })()}
      </AnimatePresence>

      {showSpeakerMenu && (
        <div
          className="fixed z-50 bg-bg-secondary rounded-xl shadow-lg border border-border-secondary py-1 min-w-[160px]"
          style={{ left: showSpeakerMenu.x, top: showSpeakerMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="px-3 py-1.5 text-xs text-text-tertiary font-medium">Assign speaker</p>
          {(transcriptData.speakers || []).map(s => (
            <button
              key={s}
              onClick={() => handleAssignSpeaker(s)}
              className="w-full text-left px-3 py-1.5 text-sm text-text-primary hover:bg-bg-tertiary transition-colors"
            >
              {speakerNames[s] || s}
            </button>
          ))}
          <div className="border-t border-border-secondary my-1" />
          <button
            onClick={() => {
              const newSpeaker = prompt('New speaker name:');
              if (newSpeaker) handleAssignSpeaker(newSpeaker);
            }}
            className="w-full text-left px-3 py-1.5 text-sm hover:bg-bg-tertiary transition-colors text-accent"
          >
            + New speaker
          </button>
        </div>
      )}

      <Modal isOpen={showEmailModal} onClose={() => setShowEmailModal(false)} title="Get Early Access">
        <p className="text-text-secondary mb-4 text-sm">Leave your email — get unlimited access and a launch notification.</p>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleEmailSubmit()}
          placeholder="your@email.com"
          autoFocus
          className="w-full border border-border-primary bg-bg-secondary text-text-primary rounded-xl px-4 py-2.5 mb-4 focus:outline-none focus:ring-2 focus:ring-accent text-sm transition"
        />
        <div className="flex gap-2 justify-end">
          <button onClick={() => setShowEmailModal(false)} className="px-4 py-2 text-text-secondary hover:bg-bg-tertiary rounded-xl text-sm transition-colors">
            Cancel
          </button>
          <button onClick={handleEmailSubmit} className="px-4 py-2 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors text-sm font-semibold flex items-center gap-1.5">
            <Mail size={15} /> Send
          </button>
        </div>
      </Modal>
      <ShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  );
};

export default TranscriptEditor;
