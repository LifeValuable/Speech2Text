import { useRef, useCallback, useMemo } from 'react';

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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const initialSpeakers = useMemo(() => {
    const draft = getDraft();
    return draft?.speakerNames ?? Object.fromEntries((transcriptData.speakers || []).map(s => [s, s]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { saveDraft, getDraft, clearDraft, initialParagraphs, initialSpeakers };
};

export default useDraft;
