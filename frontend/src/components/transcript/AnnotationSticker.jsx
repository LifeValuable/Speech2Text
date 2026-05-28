import { useState } from 'react';
import { StickyNote, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const PRESET_TAGS = ['не для записи', 'фактчек', 'неразборчиво', 'уточнить'];

const AnnotationSticker = ({ annotation, onSave, onRemove }) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(annotation?.text || '');
  const [tags, setTags] = useState(annotation?.tags || []);

  const handleOpen = () => {
    setText(annotation?.text || '');
    setTags(annotation?.tags || []);
    setOpen(true);
  };

  const handleSave = () => {
    if (!text.trim() && tags.length === 0) {
      onRemove?.();
    } else {
      onSave?.({ text: text.trim(), tags });
    }
    setOpen(false);
  };

  const toggleTag = (tag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const hasAnnotation = annotation?.text || annotation?.tags?.length;

  return (
    <div className="relative inline-block">
      <button
        onClick={hasAnnotation ? handleOpen : handleOpen}
        className={`p-1 rounded transition-colors ${
          hasAnnotation
            ? 'text-amber-500 hover:text-amber-600'
            : 'text-text-tertiary opacity-0 group-hover:opacity-100 hover:text-amber-500'
        }`}
        title={hasAnnotation ? 'Редактировать аннотацию' : 'Добавить аннотацию'}
      >
        <StickyNote size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 4 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-8 z-40 bg-bg-secondary border border-border-secondary rounded-xl shadow-lg p-4 w-72"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-semibold text-text-primary uppercase tracking-wide">Аннотация</h4>
                <button onClick={() => setOpen(false)} className="p-0.5 text-text-tertiary hover:text-text-primary">
                  <X size={12} />
                </button>
              </div>

              <textarea
                autoFocus
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Добавьте заметку…"
                rows={3}
                data-gramm="false"
                data-gramm_editor="false"
                className="w-full bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary resize-none focus:outline-none focus:ring-2 focus:ring-accent transition mb-3"
              />

              <div className="flex flex-wrap gap-1.5 mb-3">
                {PRESET_TAGS.map(tag => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-2 py-1 text-xs rounded-full border transition-colors ${
                      tags.includes(tag)
                        ? 'bg-accent-soft text-accent border-accent/30'
                        : 'border-border-secondary text-text-tertiary hover:text-text-primary'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 justify-end">
                {hasAnnotation && (
                  <button
                    onClick={() => { onRemove?.(); setOpen(false); }}
                    className="px-3 py-1.5 text-xs text-error hover:bg-error-soft rounded-lg transition-colors"
                  >
                    Удалить
                  </button>
                )}
                <button
                  onClick={handleSave}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors"
                >
                  <Check size={12} /> Сохранить
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AnnotationSticker;
