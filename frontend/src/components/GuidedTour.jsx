import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

const TOUR_STEPS = [
  {
    selector: null,
    title: 'Welcome to the editor',
    body: 'This quick tour shows you the key features. Takes about 60 seconds. You can skip anytime.',
    position: 'center',
  },
  {
    selector: '[data-tour="audio-player"]',
    title: 'Audio player',
    body: 'Press Space to play/pause. Use ← → arrow keys to skip ±5 seconds. Click the progress bar to seek.',
    position: 'bottom',
  },
  {
    selector: '[data-tour="transcript"]',
    title: 'Click a word to seek',
    body: 'Click any highlighted word to jump to that moment in the audio. The active word is highlighted as it plays.',
    position: 'top',
  },
  {
    selector: '[data-tour="transcript"]',
    title: 'Edit a word',
    body: 'Double-click any word to quickly edit its text. Alt+Click opens the advanced editor with precise timing controls.',
    position: 'top',
  },
  {
    selector: '[data-tour="speaker-label"]',
    title: 'Speaker labels',
    body: 'Click a speaker name to rename it. All paragraphs by that speaker update instantly. Colors are assigned automatically.',
    position: 'right',
  },
  {
    selector: '[data-tour="search-button"]',
    title: 'Search & Replace',
    body: 'Press Ctrl+F to open search, Ctrl+H for search and replace. Use Enter / Shift+Enter to navigate matches.',
    position: 'bottom',
  },
  {
    selector: '[data-tour="transcript"]',
    title: 'Select words',
    body: 'Shift+Click to select a range of words. Ctrl+Click to toggle individual words. A toolbar appears to mark quotes or delete.',
    position: 'top',
  },
  {
    selector: '[data-tour="transcript"]',
    title: 'Split paragraphs',
    body: 'Hold Alt and hover over a paragraph — thin dividers appear between words. Click one to split the paragraph at that point.',
    position: 'top',
  },
  {
    selector: '[data-tour="export"]',
    title: 'Export',
    body: 'Download as DOCX, TXT, SRT subtitles, JSON, or PDF. Copy to clipboard. Share a read-only link.',
    position: 'left',
  },
  {
    selector: '[data-tour="undo-button"]',
    title: 'Undo & history',
    body: 'Ctrl+Z to undo any change. Click the History button to see all versions and jump back to any point.',
    position: 'bottom',
  },
];

const PADDING = 12; // spotlight padding around element

const getRect = (selector) => {
  if (!selector) return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    top: r.top - PADDING,
    left: r.left - PADDING,
    width: r.width + PADDING * 2,
    height: r.height + PADDING * 2,
    bottom: r.bottom + PADDING,
    right: r.right + PADDING,
    centerX: r.left + r.width / 2,
    centerY: r.top + r.height / 2,
  };
};

const TOOLTIP_W = 320;
const TOOLTIP_H = 180; // estimated

const calcTooltipPos = (rect, preferredPos) => {
  if (!rect) return { top: '50%', left: '50%', transform: 'translate(-50%,-50%)' };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 16;

  const fits = {
    bottom: rect.bottom + TOOLTIP_H + gap < vh,
    top: rect.top - TOOLTIP_H - gap > 0,
    left: rect.left - TOOLTIP_W - gap > 0,
    right: rect.right + TOOLTIP_W + gap < vw,
  };

  let pos = preferredPos;
  if (!fits[pos]) {
    pos = Object.keys(fits).find(k => fits[k]) || 'bottom';
  }

  let style = {};
  const clampX = (x) => Math.min(Math.max(x, 8), vw - TOOLTIP_W - 8);
  const clampY = (y) => Math.min(Math.max(y, 8), vh - TOOLTIP_H - 8);

  if (pos === 'bottom') {
    style = { top: rect.bottom + gap, left: clampX(rect.centerX - TOOLTIP_W / 2) };
  } else if (pos === 'top') {
    style = { top: clampY(rect.top - TOOLTIP_H - gap), left: clampX(rect.centerX - TOOLTIP_W / 2) };
  } else if (pos === 'left') {
    style = { top: clampY(rect.centerY - TOOLTIP_H / 2), left: clampX(rect.left - TOOLTIP_W - gap) };
  } else if (pos === 'right') {
    style = { top: clampY(rect.centerY - TOOLTIP_H / 2), left: rect.right + gap };
  }

  return { position: 'fixed', width: TOOLTIP_W, ...style };
};

const GuidedTour = ({ isActive, currentStep, onNext, onPrev, onStop }) => {
  const [rect, setRect] = useState(null);
  const rafRef = useRef(null);

  const step = TOUR_STEPS[currentStep];
  const total = TOUR_STEPS.length;

  const updateRect = useCallback(() => {
    if (!step?.selector) { setRect(null); return; }
    const r = getRect(step.selector);
    setRect(r);
    if (r) {
      const el = document.querySelector(step.selector);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [step?.selector]);

  useEffect(() => {
    if (!isActive) return;
    updateRect();
    const onResize = () => updateRect();
    window.addEventListener('resize', onResize);
    // keep rect fresh (elements may reflow)
    rafRef.current = setInterval(updateRect, 500);
    return () => {
      window.removeEventListener('resize', onResize);
      clearInterval(rafRef.current);
    };
  }, [isActive, updateRect]);

  if (!isActive || !step) return null;

  const tooltipStyle = step.selector === null
    ? { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: TOOLTIP_W }
    : calcTooltipPos(rect, step.position);

  return (
    <div className="fixed inset-0 z-[9998]" style={{ pointerEvents: 'none' }}>
      {/* Overlay */}
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.55)', pointerEvents: 'auto' }} onClick={onStop} />

      {/* Spotlight cutout */}
      {rect && (
        <div
          style={{
            position: 'fixed',
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: 10,
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
            background: 'transparent',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}

      {/* Tooltip */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          style={{ ...tooltipStyle, pointerEvents: 'auto', zIndex: 2 }}
          className="bg-bg-secondary border border-border-secondary rounded-2xl shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <div className="flex items-center gap-2">
              <MapPin size={14} className="text-accent shrink-0" />
              <span className="text-sm font-semibold text-text-primary">{step.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-tertiary tabular-nums">{currentStep + 1}/{total}</span>
              <button
                onClick={onStop}
                className="p-1 rounded-lg hover:bg-bg-tertiary text-text-tertiary hover:text-text-secondary transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mx-5 h-0.5 bg-bg-tertiary rounded-full mb-3">
            <div
              className="h-full bg-accent rounded-full transition-all duration-300"
              style={{ width: `${((currentStep + 1) / total) * 100}%` }}
            />
          </div>

          {/* Body */}
          <p className="px-5 pb-4 text-sm text-text-secondary leading-relaxed">{step.body}</p>

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-border-secondary bg-bg-tertiary/50">
            <button
              onClick={onStop}
              className="text-xs text-text-tertiary hover:text-text-secondary transition-colors"
            >
              Skip tour
            </button>
            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <button
                  onClick={onPrev}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-bg-tertiary text-text-secondary transition-colors"
                >
                  <ChevronLeft size={13} />
                  Back
                </button>
              )}
              <button
                onClick={() => onNext(total)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-accent text-white hover:bg-accent-hover transition-colors"
              >
                {currentStep === total - 1 ? 'Done' : 'Next'}
                {currentStep < total - 1 && <ChevronRight size={13} />}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export { TOUR_STEPS };
export default GuidedTour;
