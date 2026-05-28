import { useState, Fragment } from 'react';
import { motion } from 'motion/react';
import SpeakerLabel from './SpeakerLabel';
import ParagraphTextEditor from './ParagraphTextEditor';
import InlineWordEdit from './InlineWordEdit';
import TableView from '../TableView';
import AnnotationSticker from './AnnotationSticker';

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
  verbatimMode,
  searchMatches, currentMatchIndex,
  quotes,
  onAnnotate, onAnnotateRemove,
  onSplitParagraph,
}) => {
  const [editingParagraph, setEditingParagraph] = useState(false);
  const c = colors || DEFAULT_COLORS;

  // Compute quote time ranges for this paragraph
  const quoteRanges = (quotes || []).map(q => ({ start: q.startTime, end: q.endTime, id: q.id }));

  // Build a Set of search match keys for quick lookup: "pi_wi"
  const searchMatchSet = new Set((searchMatches || []).map(m => `${m.pi}_${m.wi}`));
  const currentMatch = searchMatches?.[currentMatchIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onContextMenu={(e) => onContextMenu?.(e, pi)}
      translate="no"
      className={`group relative pl-4 border-l-4 ${c.border} rounded-r-xl p-4 mb-3 transition-colors duration-200 ${
        isActiveParagraph ? c.bg : 'hover:bg-bg-tertiary'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-mono text-text-tertiary shrink-0">
          [{formatTime(para.start)}]
        </span>
        <SpeakerLabel speaker={para.speaker} colors={c} onRename={onSpeakerRename} />
        <div className="ml-auto flex items-center gap-2">
          {/* Annotation sticker */}
          <AnnotationSticker
            annotation={para.annotation}
            onSave={(a) => onAnnotate?.(pi, a)}
            onRemove={() => onAnnotateRemove?.(pi)}
          />

          {expandedParagraph !== pi && (
            <button
              onClick={() => setEditingParagraph(prev => !prev)}
              className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
            >
              {editingParagraph ? 'Готово' : 'Ред.'}
            </button>
          )}
          <button
            onClick={() => { setEditingParagraph(false); onExpandParagraph?.(pi); }}
            className="text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
            title={expandedParagraph === pi ? 'Свернуть таблицу' : 'Раскрыть таблицу'}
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
        <p className="text-text-primary" translate="no" data-gramm="false" data-gramm_editor="false">
          {para.words.map((word, wi) => {
            // Verbatim mode: show deleted words as strikethrough
            if (word.deleted && !verbatimMode) return null;

            const isActive = currentTime >= word.start && currentTime <= word.end;
            const isSelected = selectedWords?.some(s => s.pi === pi && s.wi === wi);
            const isSearchMatch = searchMatchSet.has(`${pi}_${wi}`);
            const isCurrentMatch = currentMatch && currentMatch.pi === pi && currentMatch.wi === wi;
            const isInQuote = quoteRanges.some(q => word.start >= q.start - 0.01 && word.end <= q.end + 0.01);

            const splitHandle = wi > 0 && !editingParagraph && expandedParagraph !== pi ? (
              <span
                onClick={(e) => { e.stopPropagation(); onSplitParagraph?.(pi, wi); }}
                title="Разбить абзац здесь"
                className="split-handle inline-block align-middle w-0.5 h-3.5 -mx-px rounded-full bg-accent cursor-col-resize select-none"
              />
            ) : null;

            if (editingWord && editingWord.pi === pi && editingWord.wi === wi) {
              return (
                <Fragment key={wi}>
                  {splitHandle}
                  <InlineWordEdit
                    initial={word.word}
                    onSave={(newText) => onWordEditFinish?.(pi, wi, newText)}
                    onCancel={() => onWordEditFinish?.(pi, wi, word.word)}
                  />
                </Fragment>
              );
            }

            if (word.deleted) {
              return (
                <Fragment key={wi}>
                  {splitHandle}
                  <span
                    className="inline-block mr-1 px-1 rounded line-through text-text-tertiary opacity-60"
                    title="Удалённое слово-паразит"
                  >
                    {word.word}
                  </span>
                </Fragment>
              );
            }

            return (
              <Fragment key={wi}>
                {splitHandle}
                <span
                  data-active={isActive}
                  data-pi={pi}
                  data-wi={wi}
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
                  className={`inline-block mr-1 px-1 rounded transition-all duration-150 cursor-pointer select-none
                    ${isInQuote ? 'border-l-2 border-amber-400 pl-0.5' : ''}
                    ${isSelected
                      ? 'bg-accent/20 ring-1 ring-accent/70'
                      : isCurrentMatch
                        ? 'bg-orange-300/70 ring-1 ring-orange-400'
                        : isSearchMatch
                          ? 'bg-yellow-200/70'
                          : isActive && selectedWords?.length === 0
                            ? 'word-active'
                            : isActive
                              ? 'word-active-dim'
                              : isInQuote
                                ? 'hover:bg-amber-100/60'
                                : 'hover:bg-bg-tertiary'
                    }
                  `}
                >
                  {word.word}
                </span>
              </Fragment>
            );
          })}
        </p>
      )}

      {/* Quote background overlay for paragraph */}
      {isInParagraphQuote(para.words, quoteRanges) && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-l-xl" aria-hidden />
      )}

      {/* Annotation display */}
      {para.annotation && (para.annotation.text || para.annotation.tags?.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {para.annotation.tags?.map(tag => (
            <span key={tag} className="px-1.5 py-0.5 text-xs bg-amber-500/10 text-amber-600 rounded-full border border-amber-500/20">
              {tag}
            </span>
          ))}
          {para.annotation.text && (
            <span className="text-xs text-text-tertiary italic">— {para.annotation.text}</span>
          )}
        </div>
      )}

      {pi > 0 && paragraphs[pi - 1]?.speaker === para.speaker && expandedParagraph !== pi && (
        <button
          onClick={() => onMergeParagraphs?.(pi - 1, pi)}
          className="mt-2 text-xs text-text-tertiary hover:text-accent transition-colors font-medium"
          title="Объединить с предыдущим"
        >
          ↑ Объединить с предыдущим
        </button>
      )}
    </motion.div>
  );
};

function isInParagraphQuote(words, quoteRanges) {
  if (!words?.length || !quoteRanges?.length) return false;
  return words.some(w => !w.deleted && quoteRanges.some(q => w.start >= q.start - 0.01 && w.end <= q.end + 0.01));
}

export default ParagraphBlock;
