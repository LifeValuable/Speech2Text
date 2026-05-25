import { useRef, useEffect, useCallback, useState } from 'react';
import { motion } from 'motion/react';
import TableView from './TableView';

function InlineEdit({ initial, onSave, onCancel }) {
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
}

function SpeakerLabel({ speaker, colors, onRename }) {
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
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function ParagraphTextEditor({ words, onSave, onCancel }) {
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
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleSave(); }
          if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        }}
        className="w-full border border-accent/40 bg-bg-secondary rounded-lg p-3 text-sm text-text-primary font-sans leading-relaxed resize-y min-h-[80px] focus:outline-none focus:ring-2 focus:ring-accent transition"
        placeholder="Edit text freely..."
      />
      <div className="flex gap-2 mt-2">
        <button
          onClick={handleSave}
          className="px-3 py-1.5 bg-accent text-white text-xs font-semibold rounded-lg hover:bg-accent-hover transition-colors"
        >
          Save (Ctrl+Enter)
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-1.5 bg-bg-tertiary text-text-secondary text-xs font-semibold rounded-lg hover:bg-border-primary transition-colors"
        >
          Cancel (Esc)
        </button>
      </div>
    </div>
  );
}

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
  const [editingParagraph, setEditingParagraph] = useState(null);

  const scrollToActive = useCallback(() => {
    const active = containerRef.current?.querySelector('[data-active="true"]');
    if (active) active.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  useEffect(() => { scrollToActive(); }, [currentTime, scrollToActive]);

  const getActiveParagraphIndex = () => {
    for (let i = 0; i < paragraphs.length; i++) {
      if (paragraphs[i].words.some(w => currentTime >= w.start && currentTime <= w.end)) return i;
    }
    return -1;
  };

  const activeParagraphIndex = getActiveParagraphIndex();

  return (
    <div
      ref={containerRef}
      className="bg-bg-secondary rounded-2xl p-6 border border-border-secondary shadow-sm max-h-[65vh] overflow-y-auto font-sans leading-7 text-base select-none"
    >
      {paragraphs.map((para, pi) => {
        const isActiveParagraph = pi === activeParagraphIndex;
        const colors = speakerColorClasses[para.speaker] || {
          border: 'border-violet-400',
          bg: 'bg-violet-500/10',
          pill: 'bg-violet-500/15 text-violet-500',
        };

        return (
          <motion.div
            key={pi}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onContextMenu={(e) => onContextMenu?.(e, pi)}
            className={`relative pl-4 border-l-4 ${colors.border} rounded-r-xl p-4 mb-3 transition-colors duration-200 ${
              isActiveParagraph ? colors.bg : 'hover:bg-bg-tertiary'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono text-text-tertiary shrink-0">
                [{formatTime(para.start)}]
              </span>
              <SpeakerLabel speaker={para.speaker} colors={colors} onRename={onSpeakerRename} />
              <div className="ml-auto flex items-center gap-2">
                {expandedParagraph !== pi && (
                  <button
                    onClick={() => setEditingParagraph(editingParagraph === pi ? null : pi)}
                    className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
                  >
                    {editingParagraph === pi ? 'Done' : 'Edit'}
                  </button>
                )}
                <button
                  onClick={() => { setEditingParagraph(null); onExpandParagraph?.(pi); }}
                  className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
                  title={expandedParagraph === pi ? 'Collapse table' : 'Expand as table'}
                >
                  {expandedParagraph === pi ? '⊟' : '⊞'}
                </button>
              </div>
            </div>

            {editingParagraph === pi ? (
              <ParagraphTextEditor
                words={para.words}
                onSave={(newWords) => { onParagraphEdit?.(pi, newWords); setEditingParagraph(null); }}
                onCancel={() => setEditingParagraph(null)}
              />
            ) : expandedParagraph === pi ? (
              <TableView
                paragraph={para}
                paragraphIndex={pi}
                onUpdateWord={(wi, word) => onTableUpdateWord?.(pi, wi, word)}
                onAddWord={() => onTableAddWord?.(pi)}
                onInsertWord={(atIndex) => onTableInsertWord?.(pi, atIndex)}
                onDeleteWords={(indices) => onTableDeleteWords?.(pi, indices)}
                onMergeWords={(indices) => onTableMergeWords?.(pi, indices)}
                onCollapse={() => onExpandParagraph?.(pi)}
                onUndo={onUndo}
                onRedo={onRedo}
              />
            ) : (
              <p className="text-text-primary">
                {para.words.map((word, wi) => {
                  const isActive = currentTime >= word.start && currentTime <= word.end;
                  const isSelected = selectedWords?.some(s => s.pi === pi && s.wi === wi);

                  if (editingWord && editingWord.pi === pi && editingWord.wi === wi) {
                    return (
                      <InlineEdit
                        key={wi}
                        initial={word.word}
                        onSave={(newText) => onWordEditFinish?.(pi, wi, newText)}
                        onCancel={() => onWordEditFinish?.(pi, wi, word.word)}
                      />
                    );
                  }

                  return (
                    <span
                      key={wi}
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
                          : isActive && selectedWords?.length === 0
                            ? 'bg-warning-soft ring-1 ring-warning/50 scale-105'
                            : isActive
                              ? 'bg-warning-soft/50'
                              : 'hover:bg-bg-tertiary'
                        }
                      `}
                    >
                      {word.word}
                    </span>
                  );
                })}
              </p>
            )}

            {pi > 0 && paragraphs[pi - 1]?.speaker === para.speaker && expandedParagraph !== pi && (
              <button
                onClick={() => onMergeParagraphs?.(pi - 1, pi)}
                className="mt-2 text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
                title="Merge with previous"
              >
                ↑ Merge with previous
              </button>
            )}
          </motion.div>
        );
      })}
    </div>
  );
};

export default TranscriptView;
