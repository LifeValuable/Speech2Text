import { motion } from 'motion/react';
import { X, Keyboard } from 'lucide-react';
import shortcuts from '../data/shortcuts';

const ShortcutsModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="bg-bg-secondary rounded-2xl shadow-xl border border-border-secondary w-full max-w-lg max-h-[80vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-secondary">
          <div className="flex items-center gap-2">
            <Keyboard size={18} className="text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Горячие клавиши</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-bg-tertiary rounded-lg transition-colors"
            aria-label="Закрыть"
          >
            <X size={18} className="text-text-tertiary" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 overflow-y-auto max-h-[60vh] space-y-5">
          {shortcuts.map((section) => (
            <div key={section.section}>
              <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">
                {section.section}
              </h3>
              <div className="space-y-1.5">
                {section.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-1.5">
                    <span className="text-sm text-text-primary">{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((key, j) => (
                        <span key={j}>
                          <kbd className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-bg-tertiary border border-border-primary text-xs font-mono text-text-secondary">
                            {key}
                          </kbd>
                          {j < item.keys.length - 1 && (
                            <span className="text-text-tertiary mx-0.5">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border-secondary text-center">
          <p className="text-xs text-text-tertiary">
            Нажмите <kbd className="inline-flex items-center justify-center h-5 px-1 rounded bg-bg-tertiary border border-border-primary text-[10px] font-mono text-text-secondary">?</kbd> в любое время для открытия этой панели
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default ShortcutsModal;