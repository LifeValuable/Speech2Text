import { useEffect, useState } from 'react';

const PHASES = ['idle', 'editing', 'done'];
const ORIGINAL = 'recieve';
const CORRECTED = 'receive';

const IllustrationWordEdit = () => {
  const [phase, setPhase] = useState('idle');
  const [inputVal, setInputVal] = useState(ORIGINAL);

  useEffect(() => {
    let t1, t2, t3;
    const run = () => {
      setPhase('idle');
      setInputVal(ORIGINAL);
      t1 = setTimeout(() => { setPhase('editing'); setInputVal(''); }, 1400);
      t2 = setTimeout(() => setInputVal(CORRECTED), 2200);
      t3 = setTimeout(() => { setPhase('done'); }, 3000);
    };
    run();
    const interval = setInterval(run, 4500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearInterval(interval); };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-4 h-full">
      <div className="flex items-center gap-2 p-4 bg-bg-primary/50 rounded-xl border border-border-secondary">
        <span className="text-sm text-text-secondary">The quick brown</span>
        {phase === 'idle' ? (
          <span className="px-2 py-0.5 rounded text-sm text-text-primary bg-bg-tertiary border border-border-primary cursor-text">
            {ORIGINAL}
          </span>
        ) : (
          <span className="relative inline-flex items-center">
            <input
              readOnly
              value={inputVal}
              className="w-24 px-2 py-0.5 rounded text-sm bg-bg-secondary border border-accent text-text-primary outline-none focus:ring-2 focus:ring-accent/30"
            />
            <span className="absolute right-2 w-px h-4 bg-text-primary animate-pulse" />
          </span>
        )}
        <span className="text-sm text-text-secondary">fox</span>
      </div>
      <p className="text-xs text-text-tertiary">
        {phase === 'idle' ? 'Double-click to edit…' : phase === 'editing' ? 'Typing correction…' : 'Fixed!'}
      </p>
    </div>
  );
};

export default IllustrationWordEdit;
