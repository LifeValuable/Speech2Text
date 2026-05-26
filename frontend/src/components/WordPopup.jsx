import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeftRight, Scissors, Trash2, Plus, SplitSquareHorizontal } from 'lucide-react';
import TimeInput from './TimeInput';
import Button from './ui/Button';

const WordPopup = ({
    word,
    paragraphIndex,
    wordIndex,
    speaker: paragraphSpeaker,
    speakers,
    speakerNames,
    totalWords,
    position,
    onSave,
    onClose,
    onMergePrev,
    onMergeNext,
    onSplit,
    onDelete,
    onInsertAfter,
    onSplitParagraph,
  }) => {
  const [text, setText] = useState(word.word);
  const [start, setStart] = useState(word.start);
  const [end, setEnd] = useState(word.end);
  const [speaker, setSpeaker] = useState(paragraphSpeaker || word.speaker || speakers[0]);

  // Синхронизировать состояние при изменении word (после merge/split/insert)
  useEffect(() => {
    setText(word.word);
    setStart(word.start);
    setEnd(word.end);
    setSpeaker(paragraphSpeaker || word.speaker || speakers[0]);
  }, [word.word, word.start, word.end, paragraphSpeaker, word.speaker, speakers]);
  const popupRef = useRef(null);
  const textInputRef = useRef(null);

  useEffect(() => {
    textInputRef.current?.focus();
    textInputRef.current?.select();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        savedRef.current = true;
        onClose();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowLeft') {
        e.preventDefault();
        onMergePrev?.();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowRight') {
        e.preventDefault();
        onMergeNext?.();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        onDelete?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onMergePrev, onMergeNext, onDelete]);

  const savedRef = useRef(false);

  const handleSave = () => {
    if (savedRef.current) return;
    if (!text.trim()) return;
    savedRef.current = true;
    onSave?.({
      text: text.trim(),
      start,
      end,
      speaker,
      paragraphIndex,
      wordIndex,
    });
    onClose();
  };

  const confidencePct = Math.round((word.confidence || 0.87) * 100);
  const confidenceColor = confidencePct >= 80 ? 'bg-success' : confidencePct >= 50 ? 'bg-warning' : 'bg-error';

  return (
    <AnimatePresence>
      <motion.div
        ref={popupRef}
        initial={{ opacity: 0, scale: 0.92, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 4 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute z-50 bg-bg-secondary rounded-xl shadow-xl border border-border-secondary w-[340px] p-5"
        style={{
          left: position?.x ?? 0,
          top: position?.y ?? 0,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-text-primary">Word editor</h3>
          <button
            onClick={() => { savedRef.current = true; onClose(); }}
            className="p-1 hover:bg-bg-tertiary rounded-lg transition-colors"
            aria-label="Close"
          >
            <X size={14} className="text-text-tertiary" />
          </button>
        </div>

        {/* Text input */}
        <div className="mb-3">
          <label className="text-xs text-text-tertiary mb-1 block">Text</label>
          <input
            ref={textInputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
          />
        </div>

        {/* Timing */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-text-tertiary mb-1 block">Start</label>
            <TimeInput
              value={start}
              onChange={setStart}
              min={wordIndex > 0 ? undefined : 0}
              max={end - 0.001}
            />
          </div>
          <div>
            <label className="text-xs text-text-tertiary mb-1 block">End</label>
            <TimeInput
              value={end}
              onChange={setEnd}
              min={start + 0.001}
            />
          </div>
        </div>

        {/* Speaker */}
        <div className="mb-3">
          <label className="text-xs text-text-tertiary mb-1 block">Speaker</label>
          <select
            value={speaker}
            onChange={(e) => setSpeaker(e.target.value)}
            className="w-full bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
          >
            {speakers.map((s) => (
              <option key={s} value={s}>
                {speakerNames?.[s] || s}
              </option>
            ))}
          </select>
        </div>

        {/* Confidence */}
        <div className="mb-4">
          <label className="text-xs text-text-tertiary mb-1 block">Confidence</label>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${confidenceColor}`}
                style={{ width: `${confidencePct}%` }}
              />
            </div>
            <span className="text-xs text-text-tertiary tabular-nums">{confidencePct}%</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Button
            size="sm"
            variant="secondary"
            icon={ArrowLeftRight}
            onClick={onMergePrev}
            disabled={wordIndex === 0}
            className="text-xs"
          >
            ← Merge prev
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={ArrowLeftRight}
            onClick={onMergeNext}
            disabled={wordIndex >= totalWords - 1}
            className="text-xs"
          >
            Merge next →
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={Scissors}
            onClick={onSplit}
            className="text-xs"
          >
            Split
          </Button>
          <Button
            size="sm"
            variant="danger"
            icon={Trash2}
            onClick={onDelete}
            className="text-xs"
          >
            Delete
          </Button>
        </div>

        <Button
          size="sm"
          variant="ghost"
          icon={Plus}
          onClick={onInsertAfter}
          className="w-full text-xs"
        >
          Insert word after
        </Button>

        {wordIndex > 0 && (
          <Button
            size="sm"
            variant="ghost"
            icon={SplitSquareHorizontal}
            onClick={() => onSplitParagraph?.(paragraphIndex, wordIndex)}
            className="w-full text-xs mb-4"
          >
            Split paragraph here
          </Button>
        )}

        {/* Save/Cancel */}
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!text.trim()}>
            Save
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default WordPopup;