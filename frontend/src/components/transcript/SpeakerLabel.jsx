import { useState, useEffect, useRef } from 'react';

const SpeakerLabel = ({ speaker, colors, onRename }) => {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(speaker);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  useEffect(() => { setValue(speaker); }, [speaker]);

  const handleSave = () => {
    const trimmed = value.trim();
    if (trimmed && trimmed !== speaker) onRename?.(speaker, trimmed);
    else setValue(speaker);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSave();
          if (e.key === 'Escape') { setValue(speaker); setEditing(false); }
        }}
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors.pill} border border-current outline-none`}
        style={{ width: `${Math.max(value.length, speaker.length) * 8 + 30}px` }}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors.pill} cursor-pointer`}
      onDoubleClick={() => setEditing(true)}
      title="Double-click to rename"
    >
      {speaker}
    </span>
  );
};

export default SpeakerLabel;
