import { useState, useCallback, useRef, useEffect } from 'react';
import { saveTranscript } from '../api/tasks';

const COOLDOWN_MS = 5000;
const AUTO_DEBOUNCE_MS = 3000;

const useSave = (taskId, resolvedDataRef) => {
  const [saving, setSaving] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [justSaved, setJustSaved] = useState(false);

  // Refs for synchronous checks — avoid stale closures entirely
  const savingRef = useRef(false);
  const savedAtRef = useRef(0);
  const autoTimerRef = useRef(null);
  const tickTimerRef = useRef(null);
  const justSavedTimerRef = useRef(null);

  // Cooldown countdown for UI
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
    // Shared lock: block if already saving or within cooldown
    if (savingRef.current) return;
    if (Date.now() - savedAtRef.current < COOLDOWN_MS) return;

    savingRef.current = true;
    setSaving(true);
    try {
      const { speakers, paragraphs } = resolvedDataRef.current;
      await saveTranscript(taskId, { speakers, paragraphs });
      savedAtRef.current = Date.now();
      setSaving(false);
      savingRef.current = false;
      setJustSaved(true);
      startCountdown();
      clearTimeout(justSavedTimerRef.current);
      justSavedTimerRef.current = setTimeout(() => setJustSaved(false), 2000);
    } catch {
      setSaving(false);
      savingRef.current = false;
    }
  }, [taskId, resolvedDataRef, startCountdown]);

  // Manual save — immediate, checks same refs
  const save = useCallback(() => {
    if (savingRef.current || Date.now() - savedAtRef.current < COOLDOWN_MS) return;
    doSave();
  }, [doSave]);

  // Auto-save — debounced, checks same refs inside doSave
  const triggerAutoSave = useCallback(() => {
    clearTimeout(autoTimerRef.current);
    autoTimerRef.current = setTimeout(doSave, AUTO_DEBOUNCE_MS);
  }, [doSave]);

  const canSave = !saving && cooldownSec <= 0;

  return { save, triggerAutoSave, saving, canSave, cooldownSec, justSaved };
};

export default useSave;
