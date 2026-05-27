import { useRef, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { History, X } from 'lucide-react';

const HistoryPanel = ({ historyList, serverHistory, jumpTo, onClose }) => {
    const panelRef = useRef(null);

  useEffect(() => {
    const handleMouseDown = (e) => {
      if (panelRef.current && panelRef.current.contains(e.target)) return;
      if (e.target.closest('[data-history-trigger]')) return;
      setTimeout(() => onClose(), 100);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [onClose]);

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const allHistory = useMemo(() => {
    if (!serverHistory?.length) return historyList;
    // Серверная история показывает сохранённые версии
    // Можно показать индикатор "сохранено на сервере"
    return historyList.map(item => ({
      ...item,
      savedOnServer: serverHistory.some(sh => sh.actionName === item.name),
    }));
  }, [historyList, serverHistory]);

  const reversed = [...historyList].reverse();

  return (
    <motion.div
      ref={panelRef}
      initial={{ opacity: 0, x: 16, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 16, scale: 0.97 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="absolute right-0 top-12 w-72 bg-bg-secondary rounded-xl shadow-lg border border-border-secondary z-50 max-h-96 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-secondary">
        <div className="flex items-center gap-2">
          <History size={15} className="text-text-tertiary" />
          <span className="text-sm font-semibold text-text-primary">History</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-bg-tertiary rounded-lg transition-colors"
          aria-label="Close history"
        >
          <X size={15} className="text-text-tertiary" />
        </button>
      </div>

      <div className="overflow-y-auto max-h-80 py-2 px-3">
        {historyList.length === 0 ? (
          <p className="text-sm text-text-tertiary text-center py-4">No history yet</p>
        ) : (
          <div className="relative">
            {/* Vertical timeline line */}
            <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border-secondary" />

            {reversed.map((item, i) => (
              <button
                key={item.index}
                onClick={() => jumpTo(item.index)}
                className={`relative w-full text-left pl-7 pr-2 py-2 rounded-lg text-sm transition-colors mb-0.5 group ${
                  item.isCurrent
                    ? 'bg-accent-soft'
                    : 'hover:bg-bg-tertiary'
                }`}
              >
                {/* Timeline dot */}
                <span
                  className={`absolute left-[7px] top-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full border-2 transition-all duration-150 ${
                    item.isCurrent
                      ? 'bg-accent border-accent scale-125'
                      : 'bg-bg-secondary border-border-primary group-hover:border-accent/50'
                  }`}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className={`flex-1 truncate ${item.isCurrent ? 'text-accent font-medium' : 'text-text-secondary'}`}>
                    {item.name}
                  </span>
                  {item.timestamp && (
                    <span className="text-xs text-text-tertiary font-mono shrink-0">
                      {formatTime(item.timestamp)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default HistoryPanel;
