import { useEffect, useRef, useState } from 'react';

const WORDS = ['The', 'quick', 'brown', 'fox', 'jumps', 'over', 'the', 'lazy', 'dog'];

const IllustrationPlayback = () => {
  const [active, setActive] = useState(1);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setActive(prev => (prev + 1) % WORDS.length);
    }, 700);
    return () => clearInterval(intervalRef.current);
  }, []);

  return (
    <div className="flex flex-col items-center gap-5 h-full justify-center">
      {/* Waveform */}
      <div className="flex items-end gap-0.5 h-10">
        {Array.from({ length: 32 }, (_, i) => {
          const h = Math.round(8 + Math.abs(Math.sin(i * 0.6)) * 28);
          return (
            <div
              key={i}
              className="w-1 rounded-full transition-all duration-300"
              style={{
                height: h,
                background: `var(--color-accent)`,
                opacity: 0.3 + (i / 32) * 0.5,
              }}
            />
          );
        })}
      </div>
      {/* Progress bar */}
      <div className="w-48 h-1 bg-bg-tertiary rounded-full overflow-hidden">
        <div className="h-full bg-accent rounded-full" style={{ width: `${(active / WORDS.length) * 100}%`, transition: 'width 0.7s linear' }} />
      </div>
      {/* Words */}
      <div className="flex flex-wrap justify-center gap-1.5 max-w-xs">
        {WORDS.map((w, i) => (
          <span
            key={i}
            className={`px-2 py-0.5 rounded-md text-sm transition-all duration-200 ${
              i === active
                ? 'bg-amber-400/20 text-amber-600 ring-1 ring-amber-400/40 scale-105'
                : i < active
                ? 'text-text-tertiary'
                : 'text-text-primary'
            }`}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

export default IllustrationPlayback;
