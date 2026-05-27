import { useState, useCallback, useRef, useEffect } from 'react';
import { saveTranscript } from '../api/tasks';
import { useToast } from '../components/Toast';

const COOLDOWN_MS = 5000;
const AUTO_DEBOUNCE_MS = 3000;

const useSave = (taskId, resolvedDataRef, currentHistoryIndexRef) => {
  const addToast = useToast();
  const [saving, setSaving] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [justSaved, setJustSaved] = useState(false);
  const [savedHistoryIndex, setSavedHistoryIndex] = useState(-1);

  const savingRef = useRef(false);
  const savedAtRef = useRef(0);
  const autoTimerRef = useRef(null);
  const tickTimerRef = useRef(null);
  const justSavedTimerRef = useRef(null);
  const lastActionNameRef = useRef('Save');

  const startCountdown = useCallback(() => {
    clearTimeout(tickTimerRef.current);
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((savedAtRef.current + COOLDOWN_MS - Date.now()) / 1000));
      setCooldownSec(remaining);
      if (remaining > 0) tickTimerRef.current = setTimeout(tick, 250);
    };
    tick();
  }, []);

  useEffect(() => () => {
    clearTimeout(autoTimerRef.current);
    clearTimeout(tickTimerRef.current);
    clearTimeout(justSavedTimerRef.current);
  }, []);

  const doSave = useCallback(async () => {
    if (savingRef.current) return;
    if (Date.now() - savedAtRef.current < COOLDOWN_MS) return;

    // Capture which history index we're saving so we can mark it after success
    const indexAtSaveTime = currentHistoryIndexRef?.current ?? -1;

    savingRef.current = true;
    setSaving(true);
    try {
      const { speakers, paragraphs } = resolvedDataRef.current;
      await saveTranscript(taskId, {
        speakers,
        paragraphs,
        _actionName: lastActionNameRef.current,
      });
      savedAtRef.current = Date.now();
      setSaving(false);
      savingRef.current = false;
      setJustSaved(true);
      setSavedHistoryIndex(indexAtSaveTime);
      startCountdown();
      clearTimeout(justSavedTimerRef.current);
      justSavedTimerRef.current = setTimeout(() => setJustSaved(false), 2000);
    } catch (err) {
      console.error('[useSave] Save failed:', err);
      setSaving(false);
      savingRef.current = false;
      if (err?.response?.status === 401) {
        addToast?.('Session expired — please log in again', 'error');
      }
    }
  }, [taskId, resolvedDataRef, currentHistoryIndexRef, startCountdown]);

  const save = useCallback(() => {
    if (savingRef.current || Date.now() - savedAtRef.current < COOLDOWN_MS) return;
    doSave();
  }, [doSave]);

  const triggerAutoSave = useCallback(() => {
    clearTimeout(autoTimerRef.current);
    autoTimerRef.current = setTimeout(doSave, AUTO_DEBOUNCE_MS);
  }, [doSave]);

  const setLastActionName = useCallback((name) => {
    lastActionNameRef.current = name;
  }, []);

  // Called when server history is loaded so initial state is treated as "saved"
  const markAsSaved = useCallback((index) => {
    setSavedHistoryIndex(index);
  }, []);

  return { save, triggerAutoSave, saving, cooldownSec, justSaved, setLastActionName, savedHistoryIndex, markAsSaved };
};

export default useSave;
