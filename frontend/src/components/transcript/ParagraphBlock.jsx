import { useState } from 'react';
import { motion } from 'motion/react';
import SpeakerLabel from './SpeakerLabel';
import ParagraphTextEditor from './ParagraphTextEditor';
import InlineWordEdit from './InlineWordEdit';
import TableView from '../TableView';

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const DEFAULT_COLORS = {
  border: 'border-violet-400',
  bg: 'bg-violet-500/10',
  pill: 'bg-violet-500/15 text-violet-500',
};

const ParagraphBlock = ({
  para, pi, paragraphs,
  currentTime, isActiveParagraph, colors,
  selectedWords, editingWord,
  expandedParagraph,
  onContextMenu, onSpeakerRename, onExpandParagraph,
  onParagraphEdit, onMergeParagraphs,
  onWordClick, onWordAltClick, onWordEditStart, onWordEditFinish,
  onWordSelect,
  onTableUpdateWord, onTableAddWord, onTableInsertWord, onTableDeleteWords, onTableMergeWords,
  onUndo, onRedo,
}) => {
  const [editingParagraph, setEditingParagraph] = useState(false);
  const c = colors || DEFAULT_COLORS;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onContextMenu={(e) => onContextMenu?.(e, pi)}
      className={`relative pl-4 border-l-4 ${c.border} rounded-r-xl p-4 mb-3 transition-colors duration-200 ${
        isActiveParagraph ? c.bg : 'hover:bg-bg-tertiary'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-mono text-text-tertiary shrink-0">
          [{formatTime(para.start)}]
        </span>
        <SpeakerLabel speaker={para.speaker} colors={c} onRename={onSpeakerRename} />
        <div className="ml-auto flex items-center gap-2">
          {expandedParagraph !== pi && (
            <button
              onClick={() => setEditingParagraph(prev => !prev)}
              className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
            >
              {editingParagraph ? 'Done' : 'Edit'}
            </button>
          )}
          <button
            onClick={() => { setEditingParagraph(false); onExpandParagraph?.(pi); }}
            className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
            title={expandedParagraph === pi ? 'Collapse table' : 'Expand as table'}
          >
            {expandedParagraph === pi ? '⊟' : '⊞'}
          </button>
        </div>
      </div>

      {editingParagraph ? (
        <ParagraphTextEditor
          words={para.words}
          onSave={(newWords) => { onParagraphEdit?.(pi, newWords); setEditingParagraph(false); }}
          onCancel={() => setEditingParagraph(false)}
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
                <InlineWordEdit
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
};

export default ParagraphBlock;
