import { AnimatePresence } from 'motion/react';
import { Undo2, Redo2, History, Keyboard, Share2, Save, Check, Loader2, Search, Eraser, Eye, EyeOff, BookOpen } from 'lucide-react';
import HistoryPanel from '../HistoryPanel';

const EditorToolbar = ({
  canUndo, canRedo, historyList, showHistory,
  onUndo, onRedo, onJumpTo,
  onToggleHistory, onShowShortcuts,
  changesCount, onShare, taskCompleted,
  onSave, saving, canSave, cooldownSec, justSaved,
  verbatimMode, onToggleVerbatim,
  onOpenSearch, onOpenFillers, onOpenGlossary,
}) => (
  <div className="flex items-center justify-between mb-4">
    <span className="text-xs text-text-tertiary font-mono">{changesCount} изменений</span>

    <div className="flex items-center gap-1.5 relative flex-wrap justify-end">
      <button
        data-tour="undo-button"
        onClick={onUndo}
        disabled={!canUndo}
        className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        aria-label="Отменить"
        title="Отменить (Ctrl+Z)"
      >
        <Undo2 size={16} className="text-text-secondary" />
      </button>

      <button
        onClick={onRedo}
        disabled={!canRedo}
        className="p-2 rounded-lg hover:bg-bg-tertiary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        aria-label="Повторить"
        title="Повторить (Ctrl+Shift+Z)"
      >
        <Redo2 size={16} className="text-text-secondary" />
      </button>

      <div className="w-px h-5 bg-border-secondary mx-1" />

      {/* Search */}
      <button
        data-tour="search-button"
        onClick={() => onOpenSearch(false)}
        className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
        aria-label="Поиск"
        title="Поиск (Ctrl+F)"
      >
        <Search size={16} />
      </button>

      {/* Clean fillers */}
      <button
        onClick={onOpenFillers}
        className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
        aria-label="Удалить слова-паразиты"
        title="Удалить слова-паразиты (эм, ну, типа…)"
      >
        <Eraser size={16} />
      </button>

      {/* Verbatim toggle */}
      <button
        onClick={onToggleVerbatim}
        className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
          verbatimMode
            ? 'bg-amber-500/15 text-amber-600 hover:bg-amber-500/25'
            : 'hover:bg-bg-tertiary text-text-secondary'
        }`}
        title={verbatimMode ? 'Дословно ВКЛ — все слова видны' : 'Дословно ВЫКЛ'}
      >
        {verbatimMode ? <Eye size={14} /> : <EyeOff size={14} />}
        Дословно
      </button>

      <div className="w-px h-5 bg-border-secondary mx-1" />

      <button
        data-history-trigger="true"
        onClick={onToggleHistory}
        className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-accent-soft text-accent' : 'hover:bg-bg-tertiary text-text-secondary'}`}
        aria-label="История"
        title="История"
      >
        <History size={16} />
      </button>

      <button
        onClick={onOpenGlossary}
        className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
        aria-label="Глоссарий"
        title="Глоссарий"
      >
        <BookOpen size={16} />
      </button>

      <button
        onClick={onShowShortcuts}
        className="p-2 rounded-lg hover:bg-bg-tertiary text-text-secondary transition-colors"
        aria-label="Горячие клавиши"
        title="Горячие клавиши (?)"
      >
        <Keyboard size={16} />
      </button>

      {taskCompleted && (
        <>
          <div className="w-px h-5 bg-border-secondary mx-1" />
          <button
            onClick={onSave}
            disabled={!canSave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-border-primary text-text-secondary hover:text-text-primary hover:border-border-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title={saving ? 'Сохранение…' : cooldownSec > 0 ? `Доступно через ${cooldownSec}с` : 'Сохранить изменения'}
          >
            {saving
              ? <Loader2 size={13} className="animate-spin" />
              : justSaved
              ? <Check size={13} className="text-success" />
              : <Save size={13} />}
            {saving ? 'Сохранение…' : justSaved ? 'Сохранено' : cooldownSec > 0 ? `Сохранить (${cooldownSec}с)` : 'Сохранить'}
          </button>
          <button
            onClick={onShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:bg-accent-hover transition-colors"
            title="Поделиться транскрипцией"
          >
            <Share2 size={13} />
            Поделиться
          </button>
        </>
      )}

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
