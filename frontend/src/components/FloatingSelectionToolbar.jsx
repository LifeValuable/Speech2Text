import React from 'react';
import { Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const FloatingSelectionToolbar = ({ selectedCount, onMarkQuote, onClear }) => (
  <AnimatePresence>
    {selectedCount >= 1 && (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.15 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-bg-secondary border border-border-secondary rounded-2xl shadow-lg px-4 py-2.5"
      >
        <span className="text-xs text-text-tertiary mr-1">
          {selectedCount} {selectedCount === 1 ? 'слово выбрано' : selectedCount < 5 ? 'слова выбрано' : 'слов выбрано'}
        </span>
        <div className="w-px h-4 bg-border-secondary" />
        <button
          onClick={onMarkQuote}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent-soft text-accent rounded-lg hover:bg-accent/20 transition-colors"
        >
          <Quote size={12} />
          Отметить как цитату
        </button>
        <button
          onClick={onClear}
          className="px-2 py-1.5 text-xs text-text-tertiary hover:text-text-primary rounded-lg hover:bg-bg-tertiary transition-colors"
        >
          Очистить
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);

export default FloatingSelectionToolbar;
