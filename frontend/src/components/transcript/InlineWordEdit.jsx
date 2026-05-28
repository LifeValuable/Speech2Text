import { useRef, useEffect } from 'react';

const InlineWordEdit = ({ initial, onSave, onCancel }) => {
  const inputRef = useRef(null);
  const savedRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (inputRef.current && !inputRef.current.contains(e.target)) {
        if (!savedRef.current) {
          savedRef.current = true;
          onSave(inputRef.current.value);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onSave]);

  return (
    <input
      ref={inputRef}
      type="text"
      defaultValue={initial}
      spellCheck={false}
      data-gramm="false"
      data-gramm_editor="false"
      onBlur={(e) => {
        if (!savedRef.current) {
          savedRef.current = true;
          onSave(e.target.value);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          savedRef.current = true;
          onSave(e.target.value);
        }
        if (e.key === 'Escape') {
          savedRef.current = true;
          onCancel();
        }
      }}
      className="inline-block mr-1 px-1 rounded border border-accent bg-accent-soft text-text-primary text-sm focus:outline-none"
      style={{ width: `${Math.max(initial.length, 3) * 8 + 16}px` }}
    />
  );
};

export default InlineWordEdit;
