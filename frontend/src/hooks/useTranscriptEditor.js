import { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import useUndoRedo from './useUndoRedo';
import useDraft from './useDraft';
import useAudioSync from './useAudioSync';
import useWordOperations from './useWordOperations';
import useTableOperations from './useTableOperations';
import useSpeakerOperations from './useSpeakerOperations';
import useExport from './useExport';
import useSave from './useSave';
import useFillerWords from './useFillerWords';
import useSearch from './useSearch';
import useQuotes from './useQuotes';
import useAnnotations from './useAnnotations';
import { useToast } from '../components/Toast';

export const SPEAKER_PALETTE = [
  { pill: 'bg-violet-500/15 text-violet-500', dot: 'bg-violet-500', active: 'ring-violet-400' },
  { pill: 'bg-emerald-500/15 text-emerald-500', dot: 'bg-emerald-500', active: 'ring-emerald-400' },
  { pill: 'bg-blue-500/15 text-blue-500', dot: 'bg-blue-500', active: 'ring-blue-400' },
  { pill: 'bg-amber-500/15 text-amber-500', dot: 'bg-amber-500', active: 'ring-amber-400' },
  { pill: 'bg-rose-500/15 text-rose-500', dot: 'bg-rose-500', active: 'ring-rose-400' },
  { pill: 'bg-cyan-500/15 text-cyan-500', dot: 'bg-cyan-500', active: 'ring-cyan-400' },
];

const SPEAKER_COLOR_CLASSES = [
  { border: 'border-violet-400', bg: 'bg-violet-500/10', pill: 'bg-violet-500/15 text-violet-500' },
  { border: 'border-emerald-400', bg: 'bg-emerald-500/10', pill: 'bg-emerald-500/15 text-emerald-500' },
  { border: 'border-blue-400', bg: 'bg-blue-500/10', pill: 'bg-blue-500/15 text-blue-500' },
  { border: 'border-amber-400', bg: 'bg-amber-500/10', pill: 'bg-amber-500/15 text-amber-500' },
  { border: 'border-rose-400', bg: 'bg-rose-500/10', pill: 'bg-rose-500/15 text-rose-500' },
  { border: 'border-cyan-400', bg: 'bg-cyan-500/10', pill: 'bg-cyan-500/15 text-cyan-500' },
];

const useTranscriptEditor = (transcriptData, playerRef) => {
  const taskId = transcriptData.taskId || window.location.pathname.split('/').pop();
  const addToast = useToast();

  const [showHistory, setShowHistory] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [expandedParagraph, setExpandedParagraph] = useState(null);
  const [verbatimMode, setVerbatimMode] = useState(false);
  const [showFillerModal, setShowFillerModal] = useState(false);

  // ─── Draft & initial state ─────────────────────────────
  const { saveDraft, getDraft, clearDraft, initialParagraphs, initialSpeakers } = useDraft(taskId, transcriptData);

  // ─── Undo/Redo ─────────────────────────────────────────
  const { currentState: editorState, canUndo, canRedo, historyList, pushState, undo, redo, jumpTo } = useUndoRedo(
    { paragraphs: initialParagraphs, speakerNames: initialSpeakers }
  );

  const editedParagraphs = editorState?.paragraphs || initialParagraphs;
  const speakerNames = editorState?.speakerNames || initialSpeakers;

  // ─── Draft restored toast ──────────────────────────────
  const draftToastShown = useRef(false);
  useEffect(() => {
    if (draftToastShown.current) return;
    draftToastShown.current = true;
    const draft = getDraft();
    if (!draft) return;
    const origSpeakers = Object.fromEntries((transcriptData.speakers || []).map(s => [s, s]));
    if (
      JSON.stringify(draft.paragraphs) !== JSON.stringify(transcriptData.paragraphs) ||
      JSON.stringify(draft.speakerNames) !== JSON.stringify(origSpeakers)
    ) {
      addToast('Draft restored from previous session', 'success');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Speaker color maps ────────────────────────────────
  const speakerColorMap = useMemo(() =>
    Object.fromEntries((transcriptData.speakers || []).map((s, i) => [s, i % SPEAKER_PALETTE.length])),
    [transcriptData.speakers]
  );

  const speakerColorClasses = useMemo(() => {
    const map = {};
    (transcriptData.speakers || []).forEach((s, i) => {
      map[speakerNames[s] ?? s] = SPEAKER_COLOR_CLASSES[i % SPEAKER_COLOR_CLASSES.length];
    });
    return map;
  }, [transcriptData.speakers, speakerNames]);

  const speakerKeyMap = useMemo(() => {
    const map = {};
    (transcriptData.speakers || []).forEach(s => { map[s] = speakerNames[s] ?? s; });
    return map;
  }, [transcriptData.speakers, speakerNames]);

  const resolvedParagraphs = useMemo(() =>
    editedParagraphs.map(p => ({ ...p, speaker: speakerNames[p.speaker] ?? p.speaker })),
    [editedParagraphs, speakerNames]
  );

  const resolvedDataRef = useRef({ speakers: [], paragraphs: [] });
  resolvedDataRef.current = {
    speakers: [...new Set(resolvedParagraphs.map(p => p.speaker))],
    paragraphs: resolvedParagraphs,
  };

  // ─── Sub-hooks ────────────────────────────────────────
  const { currentTime, isPlaying, setIsPlaying, handleTogglePlay } = useAudioSync(playerRef);

  const { save, triggerAutoSave, saving, canSave, cooldownSec, justSaved } = useSave(taskId, resolvedDataRef);

  const saveDraftAndAutoSave = useCallback((paragraphs, names) => {
    saveDraft(paragraphs, names);
    triggerAutoSave();
  }, [saveDraft, triggerAutoSave]);

  const doUndo = () => { const r = undo(); if (r) saveDraftAndAutoSave(r.paragraphs, r.speakerNames); };
  const doRedo = () => { const r = redo(); if (r) saveDraftAndAutoSave(r.paragraphs, r.speakerNames); };
  const handleJumpTo = (index) => { const r = jumpTo(index); if (r) saveDraftAndAutoSave(r.paragraphs, r.speakerNames); };

  const wordOps = useWordOperations(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave, playerRef);
  const tableOps = useTableOperations(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave);
  const speakerOps = useSpeakerOperations(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave);
  const fillerOps = useFillerWords(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave);
  const searchOps = useSearch(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave);
  const { quotes, addQuote, removeQuote } = useQuotes(taskId);
  const { setAnnotation } = useAnnotations(editedParagraphs, speakerNames, pushState, saveDraftAndAutoSave);

  const exportOps = useExport(resolvedParagraphs, speakerNames, taskId, clearDraft, quotes);

  const handleWordClick = useCallback((time) => {
    wordOps.handleWordClick(time);
    speakerOps.setSelectedWords([]);
  }, [wordOps.handleWordClick, speakerOps.setSelectedWords]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExpandParagraph = (pi) => setExpandedParagraph(prev => prev === pi ? null : pi);

  const handleAddQuote = useCallback(() => {
    addQuote(speakerOps.selectedWords, editedParagraphs);
    speakerOps.setSelectedWords([]);
    addToast('Quote marked', 'success');
  }, [speakerOps.selectedWords, editedParagraphs, addQuote, speakerOps.setSelectedWords, addToast]);

  // ─── Keyboard shortcuts ────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName;
      const editable = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !editable) {
        e.preventDefault(); doUndo(); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey && !editable) {
        e.preventDefault(); doRedo(); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault(); searchOps.openSearch(false); return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault(); searchOps.openSearch(true); return;
      }
      if (e.key === '?' && !editable) {
        e.preventDefault(); setShowShortcuts(prev => !prev); return;
      }
      if (e.code === 'Space' && !editable) { e.preventDefault(); handleTogglePlay(); }
      if (e.code === 'ArrowLeft' && !editable) { e.preventDefault(); playerRef.current?.skip(-5); }
      if (e.code === 'ArrowRight' && !editable) { e.preventDefault(); playerRef.current?.skip(5); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [doUndo, doRedo, handleTogglePlay, playerRef, searchOps.openSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    // playback
    currentTime, isPlaying, setIsPlaying, handleTogglePlay,
    // editing state
    showHistory, setShowHistory,
    showShortcuts, setShowShortcuts,
    expandedParagraph,
    verbatimMode, setVerbatimMode,
    showFillerModal, setShowFillerModal,
    // computed
    editedParagraphs, speakerNames,
    canUndo, canRedo, historyList,
    resolvedParagraphs,
    speakerColorMap, speakerColorClasses, speakerKeyMap,
    // history
    doUndo, doRedo, handleJumpTo,
    // paragraph
    handleExpandParagraph,
    // word ops
    ...wordOps,
    handleWordClick,
    // table ops
    ...tableOps,
    // speaker ops
    ...speakerOps,
    // filler
    ...fillerOps,
    // search
    ...searchOps,
    // quotes
    quotes, handleAddQuote, removeQuote,
    // annotations
    setAnnotation,
    // export
    ...exportOps,
    // manual save
    save, saving, canSave, cooldownSec, justSaved,
    // misc
    taskId,
  };
};

export default useTranscriptEditor;
