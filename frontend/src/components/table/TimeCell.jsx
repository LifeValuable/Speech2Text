import { useState, useRef, useEffect } from 'react';

export const fmtTime = (sec) => {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(3);
  return `${m}:${s.padStart(6, '0')}`;
};

const parseTime = (str) => {
  const parts = String(str).split(':');
  if (parts.length === 2) return (parseFloat(parts[0]) || 0) * 60 + (parseFloat(parts[1]) || 0);
  return parseFloat(str) || 0;
};

const TimeCell = ({ value, isEditing, onStartEdit, onSave, onCancel }) => {
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(fmtTime(value));

  useEffect(() => {
    if (isEditing) {
      setDraft(fmtTime(value));
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
    }
  }, [isEditing]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = () => {
    const parsed = parseTime(draft);
    if (!isNaN(parsed) && parsed >= 0) onSave(parsed);
    else onCancel();
  };

  if (!isEditing) {
    return (
      <span
        onClick={onStartEdit}
        className="block cursor-text py-0.5 text-xs font-mono text-text-secondary hover:text-text-primary transition-colors"
      >
        {fmtTime(value)}
      </span>
    );
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
      }}
      className="w-20 bg-transparent border-b border-accent outline-none text-xs font-mono text-text-primary py-0.5"
    />
  );
};

export default TimeCell;
