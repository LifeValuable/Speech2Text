import React, { useEffect, useRef } from 'react';
import { X, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SearchPanel = ({
  isOpen, showReplace,
  query, onQueryChange,
  replaceQuery, onReplaceQueryChange,
  matchCase, onMatchCaseChange,
  wholeWord, onWholeWordChange,
  matchCount, currentIndex,
  onClose, onNext, onPrev,
  onReplace, onReplaceAll,
  onToggleReplace,
}) => {
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'Enter' && e.target === inputRef.current) {
        e.preventDefault();
        if (e.shiftKey) onPrev(); else onNext();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, onNext, onPrev]);

  const noMatch = query && matchCount === 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
          className="bg-bg-secondary border border-border-secondary rounded-xl shadow-lg p-3 mb-4"
        >
          <div className="flex items-center gap-2">
            {/* Toggle replace */}
            <button
              onClick={onToggleReplace}
              className="p-1.5 rounded hover:bg-bg-tertiary text-text-tertiary transition-colors shrink-0"
              title="Показать/скрыть замену"
            >
              <ChevronsUpDown size={14} />
            </button>

            {/* Search input */}
            <div className="flex-1 flex items-center gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => onQueryChange(e.target.value)}
                placeholder="Поиск…"
                className={`flex-1 bg-bg-tertiary border rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition ${
                  noMatch ? 'border-error/60 bg-error-soft' : 'border-border-primary'
                }`}
              />

              {/* Options */}
              <button
                onClick={() => onMatchCaseChange(!matchCase)}
                title="С учётом регистра"
                className={`px-2 py-1.5 rounded text-xs font-mono border transition-colors ${
                  matchCase ? 'bg-accent-soft text-accent border-accent/30' : 'border-border-secondary text-text-tertiary hover:text-text-primary'
                }`}
              >
                Aa
              </button>
              <button
                onClick={() => onWholeWordChange(!wholeWord)}
                title="Целое слово"
                className={`px-2 py-1.5 rounded text-xs font-mono border transition-colors ${
                  wholeWord ? 'bg-accent-soft text-accent border-accent/30' : 'border-border-secondary text-text-tertiary hover:text-text-primary'
                }`}
              >
                W
              </button>

              {/* Match counter */}
              {query && (
                <span className="text-xs text-text-tertiary shrink-0 tabular-nums">
                  {matchCount === 0 ? 'Нет результатов' : `${currentIndex + 1} / ${matchCount}`}
                </span>
              )}

              {/* Navigation */}
              <button onClick={onPrev} disabled={matchCount === 0} title="Предыдущее совпадение" aria-label="Предыдущее совпадение" className="p-1.5 rounded hover:bg-bg-tertiary disabled:opacity-30 transition-colors">
                <ChevronUp size={14} className="text-text-secondary" />
              </button>
              <button onClick={onNext} disabled={matchCount === 0} title="Следующее совпадение" aria-label="Следующее совпадение" className="p-1.5 rounded hover:bg-bg-tertiary disabled:opacity-30 transition-colors">
                <ChevronDown size={14} className="text-text-secondary" />
              </button>
            </div>

            <button onClick={onClose} title="Закрыть" aria-label="Закрыть поиск" className="p-1.5 rounded hover:bg-bg-tertiary text-text-tertiary transition-colors shrink-0">
              <X size={14} />
            </button>
          </div>

          {/* Replace row */}
          <AnimatePresence>
            {showReplace && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 mt-2 pl-8">
                  <input
                    type="text"
                    value={replaceQuery}
                    onChange={e => onReplaceQueryChange(e.target.value)}
                    placeholder="Заменить на…"
                    className="flex-1 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
                  />
                  <button
                    onClick={onReplace}
                    disabled={!query || matchCount === 0}
                    className="px-3 py-1.5 text-xs font-medium bg-bg-tertiary border border-border-secondary rounded-lg hover:border-accent/40 hover:text-accent transition-colors disabled:opacity-40"
                  >
                    Заменить
                  </button>
                  <button
                    onClick={onReplaceAll}
                    disabled={!query || matchCount === 0}
                    className="px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-40"
                  >
                    Заменить все
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SearchPanel;
