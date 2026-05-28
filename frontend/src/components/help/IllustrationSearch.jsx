import { useEffect, useState } from 'react';

const TEXT = 'The quick brown fox jumps over the lazy dog. The fox was very quick.';
const QUERY = 'fox';

const IllustrationSearch = () => {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setInterval(() => setVisible(v => !v), 2000);
    return () => clearInterval(t);
  }, []);

  const parts = [];
  let rest = TEXT;
  let idx;
  while ((idx = rest.toLowerCase().indexOf(QUERY)) !== -1) {
    if (idx > 0) parts.push({ text: rest.slice(0, idx), highlight: false });
    parts.push({ text: rest.slice(idx, idx + QUERY.length), highlight: true });
    rest = rest.slice(idx + QUERY.length);
  }
  if (rest) parts.push({ text: rest, highlight: false });

  return (
    <div className="flex flex-col gap-3 w-full max-w-xs">
      <div className="flex items-center gap-2 p-2 bg-bg-secondary border border-accent/40 rounded-lg">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-text-tertiary shrink-0">
          <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 10l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="text-sm text-text-primary font-mono">{QUERY}</span>
        <span className="ml-auto text-xs text-text-tertiary">2 matches</span>
      </div>
      <div className="p-3 bg-bg-primary/60 rounded-xl border border-border-secondary text-sm text-text-secondary leading-relaxed">
        {parts.map((p, i) => (
          p.highlight
            ? <mark key={i} className={`rounded px-0.5 transition-colors duration-500 ${visible ? 'bg-amber-400/30 text-amber-700' : 'bg-accent/20 text-accent'}`}>{p.text}</mark>
            : <span key={i}>{p.text}</span>
        ))}
      </div>
    </div>
  );
};

export default IllustrationSearch;
