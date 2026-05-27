import { useRef, useCallback, useMemo, useState, useEffect } from 'react';
import { getTranscriptHistory, getTranscriptVersion } from '../api/tasks';

const DRAFT_TTL = 24 * 60 * 60 * 1000;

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

const useDraft = (taskId, transcriptData) => {
  const saveTimerRef = useRef(null);
  const [fullHistory, setFullHistory] = useState(null);

  useEffect(() => {
    const loadHistory = async () => {
      console.log('[useDraft] Loading server history for task:', taskId);
      try {
        const res = await getTranscriptHistory(taskId);
        const historyMeta = res.data.history || [];
        console.log('[useDraft] Server history meta:', historyMeta.length, 'versions');
        console.log('[useDraft] Server history meta FULL:', JSON.stringify(historyMeta));

        if (historyMeta.length === 0) {
          console.log('[useDraft] No server history, setting empty array');
          setFullHistory([]);
          return;
        }

        const versions = await Promise.all(
          historyMeta.map(async (item) => {
            try {
              const versionRes = await getTranscriptVersion(taskId, item.versionIndex);
              const data = versionRes.data;
              console.log('[useDraft] Loaded version', item.versionIndex, 'keys:', Object.keys(data || {}));

              // Конвертируем speakers массив в speakerNames объект
              const speakerNames = {};
              if (data.speakers) {
                data.speakers.forEach(s => { speakerNames[s] = s; });
              }

              return {
                state: {
                  paragraphs: data.paragraphs || [],
                  speakerNames: speakerNames,
                },
                name: item.actionName || 'Save',
                timestamp: new Date(item.createdAt).getTime(),
              };
            } catch (err) {
              console.error('[useDraft] Failed to load version', item.versionIndex, err);
              return null;
            }
          })
        );

        const valid = versions.filter(Boolean);
        console.log('[useDraft] Loaded', valid.length, 'valid versions from server');
        setFullHistory(valid);
      } catch (err) {
        console.error('[useDraft] Failed to load server history:', err);
        setFullHistory([]);
      }
    };

    console.log('[useDraft] useEffect triggered, taskId:', taskId);
    loadHistory();
  }, [taskId]);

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

  const getDraft = useCallback(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(`draft_${taskId}`));
      if (draft?.savedAt && Date.now() - draft.savedAt < DRAFT_TTL) return draft;
    } catch {}
    return null;
  }, [taskId]);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(`draft_${taskId}`);
  }, [taskId]);

  const initialParagraphs = useMemo(() => {
    const draft = getDraft();
    return draft?.paragraphs ?? mergeAdjacent(transcriptData.paragraphs || []);
  }, []);

  const initialSpeakers = useMemo(() => {
    const draft = getDraft();
    return draft?.speakerNames ?? Object.fromEntries((transcriptData.speakers || []).map(s => [s, s]));
  }, []);

  return {
    saveDraft,
    getDraft,
    clearDraft,
    initialParagraphs,
    initialSpeakers,
    fullHistory,
  };
};

export default useDraft;
