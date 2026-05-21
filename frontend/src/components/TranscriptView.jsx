import { useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';

const TranscriptView = ({
  paragraphs,
  currentTime,
  onWordClick,
  onSpeakerRename,
  speakerColors = {},
}) => {
  const containerRef = useRef(null);

  // Автоскролл к активному слову
  const scrollToActive = useCallback(() => {
    const active = containerRef.current?.querySelector('[data-active="true"]');
    if (active) {
      active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  useEffect(() => {
    scrollToActive();
  }, [currentTime, scrollToActive]);

  // Определение активного абзаца: если хотя бы одно слово активно
  const getActiveParagraphIndex = () => {
    for (let i = 0; i < paragraphs.length; i++) {
      const para = paragraphs[i];
      if (
        para.words.some(
          (w) => currentTime >= w.start && currentTime <= w.end
        )
      ) {
        return i;
      }
    }
    return -1;
  };

  const activeParagraphIndex = getActiveParagraphIndex();

  return (
    <div
      ref={containerRef}
      className="bg-white rounded-2xl p-6 border border-[var(--color-border)] shadow-[var(--shadow-sm)] max-h-[65vh] overflow-y-auto font-sans leading-7 text-base"
    >
      {paragraphs.map((para, pi) => {
        const isActiveParagraph = pi === activeParagraphIndex;
        const speakerColorClass =
          speakerColors[para.speaker] || 'border-violet-400';
        const pillBgClass =
          speakerColors[para.speaker]
            ? `bg-${speakerColors[para.speaker]}-100 text-${speakerColors[para.speaker]}-700`
            : 'bg-violet-100 text-violet-700';

        return (
          <motion.div
            key={pi}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`relative pl-4 border-l-4 ${speakerColorClass} rounded-r-xl p-4 mb-3 transition-colors duration-200 ${
              isActiveParagraph ? 'bg-violet-50' : 'bg-white hover:bg-gray-50'
            }`}
          >
            {/* Бейдж спикера */}
            <div className="flex items-center justify-between mb-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${pillBgClass} cursor-pointer`}
                onDoubleClick={() => {
                  const newName = prompt(
                    'Enter new speaker name:',
                    para.speaker
                  );
                  if (newName) onSpeakerRename?.(para.speaker, newName);
                }}
                title="Double-click to rename"
              >
                {para.speaker}
              </span>
              {/* Таймкод */}
              <span className="text-xs text-[var(--color-text-muted)]">
                {formatTime(para.start)}
              </span>
            </div>
            {/* Текст абзаца */}
            <p className="text-[var(--color-text-primary)]">
              {para.words.map((word, wi) => {
                const isActive =
                  currentTime >= word.start && currentTime <= word.end;
                return (
                  <span
                    key={wi}
                    data-active={isActive}
                    onClick={() => onWordClick?.(word.start)}
                    contentEditable
                    suppressContentEditableWarning
                    className={`inline-block mr-1 px-1 rounded transition-all duration-200 cursor-pointer
                      ${
                        isActive
                          ? 'bg-yellow-200 shadow-[0_0_0_2px_#fbbf24] scale-105'
                          : 'hover:bg-gray-100'
                      }
                    `}
                  >
                    {word.word}
                  </span>
                );
              })}
            </p>
          </motion.div>
        );
      })}
    </div>
  );
};

// Вспомогательная функция форматирования времени (MM:SS)
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default TranscriptView;