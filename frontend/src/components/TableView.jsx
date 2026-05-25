import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(3);
  return `${m}:${s.padStart(6, '0')}`;
}

function parseTime(str) {
  const parts = String(str).split(':');
  if (parts.length === 2) return (parseFloat(parts[0]) || 0) * 60 + (parseFloat(parts[1]) || 0);
  return parseFloat(str) || 0;
}

function WordCell({ value, isEditing, onStartEdit, onSave, onCancel, onTab }) {
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (isEditing) {
      setDraft(value);
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
    }
  }, [isEditing]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isEditing) {
    return (
      <span
        onClick={onStartEdit}
        className="block w-full cursor-text py-0.5 text-sm text-text-primary hover:text-accent transition-colors"
      >
        {value}
      </span>
    );
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => onSave(draft.trim() || value)}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); onSave(draft.trim() || value); }
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
        if (e.key === 'Tab') { e.preventDefault(); onSave(draft.trim() || value); onTab?.(); }
      }}
      className="w-full bg-transparent border-b border-accent outline-none text-sm text-text-primary py-0.5"
    />
  );
}

function TimeCell({ value, isEditing, onStartEdit, onSave, onCancel }) {
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(fmtTime(value));

  useEffect(() => {
    if (isEditing) {
      setDraft(fmtTime(value));
      setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 0);
    }
  }, [isEditing]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = () => {
    const parsed = parseTime(draft);
    if (!isNaN(parsed) && parsed >= 0) onSave(parsed);
    else onCancel();
  };

  if (!isEditing) {
    return (
      <span
        onClick={onStartEdit}
        className="block cursor-text py-0.5 text-xs font-mono text-text-secondary hover:text-text-primary transition-colors"
      >
        {fmtTime(value)}
      </span>
    );
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
      }}
      className="w-20 bg-transparent border-b border-accent outline-none text-xs font-mono text-text-primary py-0.5"
    />
  );
}

const TableView = ({ paragraph, onUpdateWord, onAddWord, onInsertWord, onDeleteWords, onMergeWords, onCollapse, onUndo, onRedo }) => {
  const { words } = paragraph;
  const [selected, setSelected] = useState(new Set());
  const [editingCell, setEditingCell] = useState(null);
  const [focusedRow, setFocusedRow] = useState(null);

  const tableScrollRef = useRef(null);
  const hintLineRef = useRef(null);
  const hintBtnRef = useRef(null);
  const insertIndexRef = useRef(0);
  const hideTimer = useRef(null);

  useEffect(() => { setSelected(new Set()); }, [words.length]);

  // Cleanup: hide hint on unmount
  useEffect(() => () => {
    clearTimeout(hideTimer.current);
    if (hintLineRef.current) hintLineRef.current.style.display = 'none';
    if (hintBtnRef.current) hintBtnRef.current.style.display = 'none';
  }, []);

  const hideHint = useCallback(() => {
    if (hintLineRef.current) hintLineRef.current.style.display = 'none';
    if (hintBtnRef.current) hintBtnRef.current.style.display = 'none';
  }, []);

  // Direct DOM updates — no setState, no re-render, maximum responsiveness
  const handleTableMouseMove = useCallback((e) => {
    clearTimeout(hideTimer.current);
    const container = tableScrollRef.current;
    if (!container) return;

    const rows = [...container.querySelectorAll('tr[data-wi]')];
    if (rows.length < 2) { hideHint(); return; }

    const rects = rows.map(r => r.getBoundingClientRect());

    // Show hint only when cursor is within THRESHOLD px of a row border
    const THRESHOLD = 10;
    let gapIndex = -1;
    let gapY = 0;

    for (let i = 0; i < rows.length - 1; i++) {
      const borderY = rects[i].bottom;
      if (Math.abs(e.clientY - borderY) <= THRESHOLD) {
        gapIndex = i + 1;
        gapY = borderY;
        break;
      }
    }

    if (gapIndex === -1) { hideHint(); return; }

    insertIndexRef.current = gapIndex;
    const cr = container.getBoundingClientRect();

    const ln = hintLineRef.current;
    if (ln) {
      ln.style.display = 'block';
      ln.style.top    = `${gapY}px`;
      ln.style.left   = `${cr.left}px`;
      ln.style.width  = `${cr.right - cr.left}px`;
    }

    const btn = hintBtnRef.current;
    if (btn) {
      const btnR = 10; // half of 20px button
      const clampedX = Math.max(cr.left + btnR, Math.min(e.clientX, cr.right - btnR));
      btn.style.display = 'flex';
      btn.style.top  = `${gapY}px`;
      btn.style.left = `${clampedX}px`;
    }
  }, [hideHint]);

  const handleTableMouseLeave = useCallback(() => {
    hideTimer.current = setTimeout(hideHint, 120);
  }, [hideHint]);

  const allSelected = words.length > 0 && selected.size === words.length;
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(words.map((_, i) => i)));

  const toggleRow = (wi) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(wi)) next.delete(wi); else next.add(wi);
      return next;
    });
  };

  const startEdit = (wi, field) => setEditingCell({ wi, field });
  const cancelEdit = () => setEditingCell(null);

  const saveWord  = (wi, val) => { onUpdateWord(wi, { ...words[wi], word: val });  setEditingCell(null); };
  const saveStart = (wi, val) => { onUpdateWord(wi, { ...words[wi], start: val }); setEditingCell(null); };
  const saveEnd   = (wi, val) => { onUpdateWord(wi, { ...words[wi], end: val });   setEditingCell(null); };

  const handleDelete = () => {
    if (selected.size === 0 || selected.size >= words.length) return;
    onDeleteWords([...selected]);
    setSelected(new Set());
  };

  const handleMerge = () => {
    if (selected.size < 2) return;
    onMergeWords([...selected]);
    setSelected(new Set());
  };

  const handleKeyDown = (e) => {
    const isTextInput = e.target.tagName === 'INPUT' && e.target.type !== 'checkbox';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault(); e.stopPropagation(); onUndo?.(); return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey) {
      e.preventDefault(); e.stopPropagation(); onRedo?.(); return;
    }

    if (isTextInput) return;

    if (e.key === 'Escape') {
      if (selected.size > 0) setSelected(new Set());
      else onCollapse();
      return;
    }
    if (e.key === 'Delete' && selected.size > 0 && selected.size < words.length) {
      e.preventDefault(); handleDelete(); return;
    }
    if (e.code === 'Space' && focusedRow !== null) {
      e.preventDefault(); e.stopPropagation(); toggleRow(focusedRow);
    }
  };

  return (
    <div
      className="mt-3 rounded-xl border border-accent/20 overflow-hidden focus:outline-none"
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      {/* Panel header */}
      <div className="flex items-center justify-end px-4 py-2 bg-accent-soft border-b border-accent/20">
        <button
          onClick={onCollapse}
          className="text-xs text-accent hover:text-accent-hover font-medium transition-colors"
        >
          ⊟ Collapse table
        </button>
      </div>

      {/* Table — own scroll container */}
      <div
        ref={tableScrollRef}
        className="overflow-x-auto max-h-64 overflow-y-auto"
        onMouseMove={handleTableMouseMove}
        onMouseLeave={handleTableMouseLeave}
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-bg-tertiary text-xs text-text-tertiary font-medium uppercase tracking-wide select-none">
              <th className="w-10 px-3 py-2.5">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-accent cursor-pointer" />
              </th>
              <th className="w-10 px-3 py-2.5">#</th>
              <th className="w-24 px-3 py-2.5">Start</th>
              <th className="w-24 px-3 py-2.5">End</th>
              <th className="px-3 py-2.5">Word</th>
            </tr>
          </thead>
          <tbody>
            {words.map((word, wi) => {
              const isSelected = selected.has(wi);
              const isInvalid  = word.start >= word.end;
              return (
                <tr
                  key={wi}
                  data-wi={wi}
                  onClick={(e) => { if (e.target.tagName !== 'INPUT') setFocusedRow(wi); }}
                  className={`border-t border-border-secondary transition-colors cursor-default ${
                    isInvalid ? 'bg-error-soft' : isSelected ? 'bg-accent-soft' : 'hover:bg-bg-tertiary'
                  }`}
                >
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(wi)}
                      onClick={e => e.stopPropagation()}
                      className="accent-accent cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2 text-xs text-text-tertiary font-mono">{wi + 1}</td>
                  <td className="px-3 py-2">
                    <TimeCell
                      value={word.start}
                      isEditing={editingCell?.wi === wi && editingCell?.field === 'start'}
                      onStartEdit={() => startEdit(wi, 'start')}
                      onSave={v => saveStart(wi, v)}
                      onCancel={cancelEdit}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <TimeCell
                      value={word.end}
                      isEditing={editingCell?.wi === wi && editingCell?.field === 'end'}
                      onStartEdit={() => startEdit(wi, 'end')}
                      onSave={v => saveEnd(wi, v)}
                      onCancel={cancelEdit}
                    />
                  </td>
                  <td className="px-3 py-2 min-w-[160px]">
                    <WordCell
                      value={word.word}
                      isEditing={editingCell?.wi === wi && editingCell?.field === 'word'}
                      onStartEdit={() => startEdit(wi, 'word')}
                      onSave={v => saveWord(wi, v)}
                      onCancel={cancelEdit}
                      onTab={() => wi + 1 < words.length ? startEdit(wi + 1, 'word') : setEditingCell(null)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-t border-border-secondary bg-bg-tertiary">
        <button
          onClick={onAddWord}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-bg-secondary border border-border-secondary text-text-secondary rounded-lg hover:border-accent/40 hover:text-accent transition-colors"
        >
          <Plus size={12} /> Add word
        </button>
        <button
          onClick={handleMerge}
          disabled={selected.size < 2}
          className="px-3 py-1.5 text-xs font-medium bg-bg-secondary border border-border-secondary text-text-secondary rounded-lg hover:border-accent/40 hover:text-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-text-secondary disabled:hover:border-border-secondary"
        >
          Merge selected ({selected.size})
        </button>
        <button
          onClick={handleDelete}
          disabled={selected.size === 0 || selected.size >= words.length}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-bg-secondary border border-border-secondary text-text-secondary rounded-lg hover:border-error/40 hover:text-error transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-text-secondary disabled:hover:border-border-secondary"
        >
          <Trash2 size={12} /> Delete selected ({selected.size})
        </button>
      </div>

      {/* Floating hint — always in DOM, shown/hidden via direct style, rendered via portal to escape transforms */}
      {createPortal(
        <>
          <div
            ref={hintLineRef}
            style={{
              display: 'none',
              position: 'fixed',
              height: '2px',
              background: 'var(--color-accent)',
              opacity: 0.55,
              pointerEvents: 'none',
              zIndex: 9998,
              transform: 'translateY(-50%)',
            }}
          />
          <button
            ref={hintBtnRef}
            style={{
              display: 'none',
              position: 'fixed',
              transform: 'translate(-50%, -50%)',
              zIndex: 9999,
              alignItems: 'center',
              justifyContent: 'center',
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: 'var(--color-accent)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0,0,0,.25)',
            }}
            onMouseEnter={() => clearTimeout(hideTimer.current)}
            onMouseLeave={() => { hideTimer.current = setTimeout(hideHint, 120); }}
            onClick={() => { onInsertWord?.(insertIndexRef.current); hideHint(); }}
            title="Insert word here"
          >
            <Plus size={10} />
          </button>
        </>,
        document.body
      )}
    </div>
  );
};

export default TableView;
