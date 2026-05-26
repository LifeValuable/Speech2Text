import { useState, useRef, useEffect } from 'react';

const WordCell = ({ value, isEditing, onStartEdit, onSave, onCancel, onTab }) => {
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (isEditing) {
      setDraft(value);
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
    }
  }, [isEditing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isEditing) {
    return (
      <span
        onClick={onStartEdit}
        className="block w-full cursor-text py-0.5 text-sm text-text-primary hover:text-accent transition-colors"
      >
        {value}
      </span>
    );
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => onSave(draft.trim() || value)}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); onSave(draft.trim() || value); }
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        if (e.key === 'Tab') { e.preventDefault(); onSave(draft.trim() || value); onTab?.(); }
      }}
      className="w-full bg-transparent border-b border-accent outline-none text-sm text-text-primary py-0.5"
    />
  );
};

export default WordCell;
