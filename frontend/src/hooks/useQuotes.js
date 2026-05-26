import { useState, useCallback, useEffect } from 'react';

const useQuotes = (taskId) => {
  const storageKey = `quotes_${taskId}`;

  const [quotes, setQuotes] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(quotes));
    } catch {}
  }, [quotes, storageKey]);

  const addQuote = useCallback((selectedWords, editedParagraphs) => {
    if (!selectedWords?.length) return;
    const sorted = [...selectedWords].sort((a, b) =>
      a.pi !== b.pi ? a.pi - b.pi : a.wi - b.wi
    );
    const words = sorted.map(({ pi, wi }) => editedParagraphs[pi]?.words[wi]).filter(Boolean);
    if (!words.length) return;

    const text = words.map(w => w.word).join(' ');
    const startTime = words[0].start;
    const endTime = words[words.length - 1].end;
    const speaker = editedParagraphs[sorted[0].pi]?.speaker || '';

    const newQuote = { id: Date.now().toString(), text, speaker, startTime, endTime };
    setQuotes(prev => [...prev, newQuote]);
  }, []);

  const removeQuote = useCallback((id) => {
    setQuotes(prev => prev.filter(q => q.id !== id));
  }, []);

  return { quotes, addQuote, removeQuote };
};

export default useQuotes;
