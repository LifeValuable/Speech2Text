import { AnimatePresence } from 'motion/react';
import { Undo2, Redo2, History, Keyboard } from 'lucide-react';
import HistoryPanel from '../HistoryPanel';

const EditorToolbar = ({
  canUndo, canRedo, historyList, showHistory,
  onUndo, onRedo, onJumpTo,
  onToggleHistory, onShowShortcuts,
  changesCount,
}) => (
  <div className="flex items-center justify-between mb-4">
    <span className="text-xs text-text-tertiary font-mono">{changesCount} changes</span>

    <div className="flex items-center gap-1.5 relative">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={16} className="text-text-secondary" />
      </button>

      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 size={16} className="text-text-secondary" />
      </button>

      <div className="w-px h-5 bg-border-secondary mx-1" />

      <button
        data-history-trigger="true"
        onClick={onToggleHistory}
        className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-accent-soft text-accent' : 'hover:bg-bg-tertiary text-text-secondary'}`}
        aria-label="History"
        title="History"
      >
        <History size={16} />
      </button>

      <button
        onClick={onShowShortcuts}
        className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
        aria-label="Keyboard shortcuts"
        title="Shortcuts (?)"
      >
        <Keyboard size={16} />
      </button>

      <AnimatePresence>
        {showHistory && (
          <HistoryPanel
            historyList={historyList}
            jumpTo={onJumpTo}
            onClose={onToggleHistory}
          />
        )}
      </AnimatePresence>
    </div>
  </div>
);

export default EditorToolbar;
