import { motion } from 'motion/react';
import { X, Keyboard } from 'lucide-react';

const shortcuts = [
  { section: 'Playback', items: [
    { keys: ['Space'], desc: 'Play / Pause' },
    { keys: ['←'], desc: 'Skip back 5 seconds' },
    { keys: ['→'], desc: 'Skip forward 5 seconds' },
  ]},
  { section: 'Editing', items: [
    { keys: ['Double-click', 'word'], desc: 'Quick edit word text' },
    { keys: ['Alt', 'Click'], desc: 'Open advanced word editor' },
    { keys: ['Ctrl', 'Enter'], desc: 'Save (in popup / paragraph editor)' },
    { keys: ['Esc'], desc: 'Cancel editing / Close popup' },
  ]},
  { section: 'Word Popup', items: [
    { keys: ['Ctrl', '←'], desc: 'Merge with previous word' },
    { keys: ['Ctrl', '→'], desc: 'Merge with next word' },
    { keys: ['Ctrl', 'D'], desc: 'Delete word' },
    { keys: ['Ctrl', 'Shift', 'S'], desc: 'Split word' },
  ]},
  { section: 'History', items: [
    { keys: ['Ctrl', 'Z'], desc: 'Undo' },
    { keys: ['Ctrl', 'Shift', 'Z'], desc: 'Redo' },
    { keys: ['Ctrl', 'Shift', 'H'], desc: 'Toggle history panel' },
  ]},
  { section: 'General', items: [
    { keys: ['?'], desc: 'Show this shortcuts panel' },
    { keys: ['Shift', 'Click'], desc: 'Select multiple words' },
    { keys: ['Right-click', 'paragraph'], desc: 'Assign speaker' },
    { keys: ['Ctrl', 'F'], desc: 'Search in transcript (coming soon)' },
  ]},
];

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
            <h2 className="text-lg font-semibold text-text-primary">Keyboard shortcuts</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-bg-tertiary rounded-lg transition-colors"
            aria-label="Close"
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
            Press <kbd className="inline-flex items-center justify-center h-5 px-1 rounded bg-bg-tertiary border border-border-primary text-[10px] font-mono text-text-secondary">?</kbd> anytime to open this panel
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default ShortcutsModal;