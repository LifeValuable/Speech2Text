import { useState } from 'react';

const WORDS_A = ['Good', 'morning', 'and', 'welcome'];
const WORDS_B = ['to', 'our', 'presentation'];

const IllustrationSplit = () => {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="flex flex-col items-center gap-4 h-full justify-center">
      <div className="bg-bg-primary/60 rounded-xl p-4 border border-border-secondary max-w-xs w-full"
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-500 mb-2 inline-block">Speaker A</span>
        <div className="flex flex-wrap items-center gap-1 mt-1">
          {WORDS_A.map((w, i) => (
            <span key={i} className="text-sm text-text-primary">{w}</span>
          ))}
          <div
            className="inline-flex items-center justify-center mx-1"
            style={{ transition: 'opacity 0.15s' }}
          >
            <div
              className="w-0.5 rounded-full bg-accent"
              style={{
                height: hovered ? 18 : 0,
                opacity: hovered ? 1 : 0,
                transition: 'height 0.2s, opacity 0.2s',
              }}
            />
          </div>
          {WORDS_B.map((w, i) => (
            <span key={i} className="text-sm text-text-primary">{w}</span>
          ))}
        </div>
      </div>
      <p className="text-xs text-text-tertiary">Hover + hold Alt to reveal dividers</p>
    </div>
  );
};

export default IllustrationSplit;
