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
      try {
        const res = await getTranscriptHistory(taskId);
        const historyMeta = res.data.history || [];

        if (historyMeta.length === 0) {
          setFullHistory([]);
          return;
        }

        const versions = await Promise.all(
          historyMeta.map(async (item) => {
            try {
              const versionRes = await getTranscriptVersion(taskId, item.versionIndex);
              const data = versionRes.data;

              const speakerNames = {};
              if (data.speakers) {
                data.speakers.forEach(s => { speakerNames[s] = s; });
              }

              return {
                state: {
                  paragraphs: data.paragraphs || [],
                  speakerNames,
                },
                name: item.actionName || 'Save',
                timestamp: new Date(item.createdAt).getTime(),
              };
            } catch {
              return null;
            }
          })
        );

        setFullHistory(versions.filter(Boolean));
      } catch {
        setFullHistory([]);
      }
    };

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
