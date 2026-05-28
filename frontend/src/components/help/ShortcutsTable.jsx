import { useState } from 'react';
import shortcuts from '../../data/shortcuts';

const ShortcutsTable = () => {
  const [filter, setFilter] = useState('');

  const filtered = shortcuts.map(section => ({
    ...section,
    items: section.items.filter(item =>
      !filter || item.desc.toLowerCase().includes(filter.toLowerCase()) ||
      item.keys.some(k => k.toLowerCase().includes(filter.toLowerCase()))
    ),
  })).filter(s => s.items.length > 0);

  return (
    <div className="space-y-4">
      <input
        type="text"
        placeholder="Фильтр горячих клавиш…"
        value={filter}
        onChange={e => setFilter(e.target.value)}
        className="w-full max-w-xs px-3 py-2 rounded-lg bg-bg-tertiary border border-border-primary text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-accent/30"
        autoComplete="off"
      />
      {filtered.map(section => (
        <div key={section.section}>
          <h4 className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">{section.section}</h4>
          <div className="rounded-xl border border-border-secondary overflow-hidden">
            {section.items.map((item, i) => (
              <div key={i} className={`flex items-center justify-between px-4 py-2.5 ${i > 0 ? 'border-t border-border-secondary' : ''} bg-bg-secondary`}>
                <span className="text-sm text-text-primary">{item.desc}</span>
                <div className="flex items-center gap-1 shrink-0 ml-4">
                  {item.keys.map((key, j) => (
                    <span key={j} className="flex items-center gap-1">
                      <kbd className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-bg-tertiary border border-border-primary text-xs font-mono text-text-secondary">
                        {key}
                      </kbd>
                      {j < item.keys.length - 1 && <span className="text-text-tertiary text-xs">+</span>}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ShortcutsTable;
