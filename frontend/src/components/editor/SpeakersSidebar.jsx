import React, { useState, useEffect, useRef } from 'react';
import { Merge } from 'lucide-react';
import { SPEAKER_PALETTE } from '../../hooks/useTranscriptEditor';

const SpeakersSidebar = ({ speakers, speakerNames, speakerColorMap, onRenameCommit, onMerge }) => {
  const [mergeFrom, setMergeFrom] = useState(null);
  const [localNames, setLocalNames] = useState({});
  const focusedKeyRef = useRef(null);
  // Prevents onBlur from double-committing when blur was triggered by Enter key
  const suppressBlurRef = useRef(false);

  // Sync local names from speakerNames whenever it changes externally (undo/redo/merge),
  // but preserve the value of whichever input the user is currently typing in.
  useEffect(() => {
    const focused = focusedKeyRef.current;
    setLocalNames(prev =>
      Object.fromEntries(speakers.map(key => [
        key,
        key === focused ? (prev[key] ?? speakerNames[key] ?? key) : (speakerNames[key] ?? key),
      ]))
    );
  }, [speakers, speakerNames]);

  const handleMerge = (fromKey, toKey) => {
    onMerge?.(fromKey, toKey);
    setMergeFrom(null);
  };

  return (
    <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
      <h3 className="font-semibold text-text-primary mb-3 text-sm">Спикеры</h3>
      <div className="space-y-2">
        {speakers.map((originalKey) => {
          const palette = SPEAKER_PALETTE[speakerColorMap[originalKey] ?? 0];
          return (
            <div key={originalKey} className="group flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} />
                <input
                  value={localNames[originalKey] ?? speakerNames[originalKey] ?? originalKey}
                  onChange={(e) => setLocalNames(prev => ({ ...prev, [originalKey]: e.target.value }))}
                  onFocus={() => { focusedKeyRef.current = originalKey; }}
                  onBlur={(e) => {
                    focusedKeyRef.current = null;
                    if (suppressBlurRef.current) {
                      suppressBlurRef.current = false;
                      return;
                    }
                    onRenameCommit?.(originalKey, e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      suppressBlurRef.current = true;
                      onRenameCommit?.(originalKey, e.target.value);
                      e.target.blur();
                    }
                  }}
                  className="flex-1 text-sm bg-bg-tertiary border border-border-secondary rounded-lg px-2 py-1.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-accent transition"
                  aria-label={`Переименовать спикера ${originalKey}`}
                />
                {speakers.length > 1 && (
                  <button
                    onClick={() => setMergeFrom(prev => prev === originalKey ? null : originalKey)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      mergeFrom === originalKey
                        ? 'bg-accent-soft text-accent'
                        : 'opacity-0 group-hover:opacity-100 hover:bg-bg-tertiary text-text-tertiary'
                    }`}
                    title="Объединить с другим спикером"
                  >
                    <Merge size={13} />
                  </button>
                )}
              </div>

              {/* Merge target dropdown */}
              {mergeFrom === originalKey && (
                <div className="ml-5 flex flex-col gap-1 pl-2 border-l-2 border-accent/30">
                  <p className="text-xs text-text-tertiary">Объединить с:</p>
                  {speakers.filter(s => s !== originalKey).map(targetKey => (
                    <button
                      key={targetKey}
                      onClick={() => handleMerge(originalKey, targetKey)}
                      className="text-left text-xs px-2 py-1 rounded hover:bg-accent-soft hover:text-accent transition-colors text-text-secondary"
                    >
                      → {speakerNames[targetKey] ?? targetKey}
                    </button>
                  ))}
                  <button
                    onClick={() => setMergeFrom(null)}
                    className="text-xs text-text-tertiary hover:text-text-primary mt-1"
                  >
                    Отмена
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SpeakersSidebar;
