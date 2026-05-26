const WordSpan = ({ word, pi, wi, isActive, isSelected, editingWord, onWordClick, onWordAltClick, onWordSelect, onWordEditStart, onWordEditFinish }) => {
  if (editingWord && editingWord.pi === pi && editingWord.wi === wi) {
    // InlineWordEdit is rendered by the parent via the editingWord check
    return null;
  }

  return (
    <span
      data-active={isActive}
      onClick={(e) => {
        if (e.altKey) {
          e.preventDefault();
          onWordAltClick?.(pi, wi, e);
        } else if (e.shiftKey || e.ctrlKey || e.metaKey) {
          e.preventDefault();
          onWordSelect?.(pi, wi, e);
        } else {
          onWordClick?.(word.start);
        }
      }}
      onDoubleClick={() => onWordEditStart?.(pi, wi)}
      className={`inline-block mr-1 px-1 rounded transition-all duration-150 cursor-pointer
        ${isSelected
          ? 'bg-accent-soft ring-1 ring-accent/50'
          : isActive && !isSelected
            ? 'bg-warning-soft ring-1 ring-warning/50 scale-105'
            : 'hover:bg-bg-tertiary'
        }
      `}
    >
      {word.word}
    </span>
  );
};

export default WordSpan;
