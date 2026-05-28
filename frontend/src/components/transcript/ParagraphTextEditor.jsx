import { useRef, useEffect } from 'react';

const ParagraphTextEditor = ({ words, onSave, onCancel }) => {
  const textareaRef = useRef(null);
  const text = words.map(w => w.word).join(' ');

  useEffect(() => { textareaRef.current?.focus(); }, []);

  const handleSave = () => {
    const raw = textareaRef.current?.value || '';
    const tokens = raw.split(/\s+/).filter(Boolean);
    const newWords = tokens.map((word, i) => {
      const prev = tokens[i - 1];
      let fixed = word;
      if (prev && /[.!?]$/.test(prev)) fixed = word.charAt(0).toUpperCase() + word.slice(1);
      return {
        word: fixed,
        start: words[i]?.start ?? words[0].start,
        end: words[i]?.end ?? words[words.length - 1].end,
        confidence: 1,
      };
    });
    if (newWords.length > 0) onSave(newWords);
    else onCancel();
  };

  return (
    <div>
      <textarea
        ref={textareaRef}
        defaultValue={text}
        spellCheck
        data-gramm="false"
        data-gramm_editor="false"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleSave(); }
          if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        }}
        className="w-full border border-accent/40 bg-bg-secondary rounded-lg p-3 text-sm text-text-primary font-sans leading-relaxed resize-y min-h-[80px] focus:outline-none focus:ring-2 focus:ring-accent transition"
        placeholder="Свободное редактирование текста..."
      />
      <div className="flex gap-2 mt-2">
        <button
          onClick={handleSave}
          className="px-3 py-1.5 bg-accent text-white text-xs font-semibold rounded-lg hover:bg-accent-hover transition-colors"
        >
          Сохранить (Ctrl+Enter)
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 bg-bg-tertiary text-text-secondary text-xs font-semibold rounded-lg hover:bg-border-primary transition-colors"
        >
          Отмена (Esc)
        </button>
      </div>
    </div>
  );
};

export default ParagraphTextEditor;
