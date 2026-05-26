import { useRef, useEffect, useCallback } from 'react';
import ParagraphBlock from './transcript/ParagraphBlock';

const TranscriptView = ({
  paragraphs,
  currentTime,
  onWordClick,
  onWordAltClick,
  onWordEditStart,
  onWordEditFinish,
  onWordDelete,
  onWordSelect,
  onContextMenu,
  onParagraphEdit,
  onMergeParagraphs,
  selectedWords,
  editingWord,
  onSpeakerRename,
  speakerColorClasses = {},
  expandedParagraph,
  onExpandParagraph,
  onTableUpdateWord,
  onTableAddWord,
  onTableInsertWord,
  onTableDeleteWords,
  onTableMergeWords,
  onUndo,
  onRedo,
}) => {
  const containerRef = useRef(null);
  const lastActiveElRef = useRef(null);

  // Only scroll when the active word element actually changes, not on every time update.
  // Calling scrollIntoView on every rAF tick creates a "smooth scroll war" that blocks rendering.
  useEffect(() => {
    const active = containerRef.current?.querySelector('[data-active="true"]');
    if (active && active !== lastActiveElRef.current) {
      lastActiveElRef.current = active;
      active.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [currentTime]);

  const activeParagraphIndex = (() => {
    for (let i = 0; i < paragraphs.length; i++) {
      if (paragraphs[i].words.some(w => currentTime >= w.start && currentTime <= w.end)) return i;
    }
    return -1;
  })();

  return (
    <div
      ref={containerRef}
      className="bg-bg-secondary rounded-2xl p-6 border border-border-secondary shadow-sm max-h-[65vh] overflow-y-auto font-sans leading-7 text-base select-none"
    >
      {paragraphs.map((para, pi) => (
        <ParagraphBlock
          key={pi}
          para={para}
          pi={pi}
          paragraphs={paragraphs}
          currentTime={currentTime}
          isActiveParagraph={pi === activeParagraphIndex}
          colors={speakerColorClasses[para.speaker]}
          selectedWords={selectedWords}
          editingWord={editingWord}
          expandedParagraph={expandedParagraph}
          onContextMenu={onContextMenu}
          onSpeakerRename={onSpeakerRename}
          onExpandParagraph={onExpandParagraph}
          onParagraphEdit={onParagraphEdit}
          onMergeParagraphs={onMergeParagraphs}
          onWordClick={onWordClick}
          onWordAltClick={onWordAltClick}
          onWordEditStart={onWordEditStart}
          onWordEditFinish={onWordEditFinish}
          onWordSelect={onWordSelect}
          onTableUpdateWord={onTableUpdateWord}
          onTableAddWord={onTableAddWord}
          onTableInsertWord={onTableInsertWord}
          onTableDeleteWords={onTableDeleteWords}
          onTableMergeWords={onTableMergeWords}
          onUndo={onUndo}
          onRedo={onRedo}
        />
      ))}
    </div>
  );
};

export default TranscriptView;
