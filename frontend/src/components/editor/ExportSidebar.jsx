import { useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Check, Quote, Trash2, Play, ClipboardCopy } from 'lucide-react';
import { formatTime } from '../../utils/export';

const FORMATS = ['txt', 'srt', 'vtt', 'json', 'pdf', 'docx'];

const ExportSidebar = ({ onExport, onOpenEmailModal, onCopyText, quotes = [], onRemoveQuote, onSeekToQuote }) => {
  const [copied, setCopied] = useState(false);
  const [quotesCopied, setQuotesCopied] = useState(false);

  const handleCopy = async () => {
    if (onCopyText) {
      await onCopyText();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyQuotes = async () => {
    if (!quotes.length) return;
    const text = quotes.map(q =>
      `[${q.speaker}, ${formatTime(q.startTime)}]\n"${q.text}"`
    ).join('\n\n');
    await navigator.clipboard.writeText(text);
    setQuotesCopied(true);
    setTimeout(() => setQuotesCopied(false), 2000);
  };

  return (
    <>
      <div data-tour="export" className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
        <h3 className="font-semibold text-text-primary mb-3 text-sm">Export</h3>
        <div className="grid grid-cols-2 gap-2">
          {FORMATS.map(fmt => (
            <motion.button
              key={fmt}
              whileTap={{ scale: 0.96 }}
              onClick={() => onExport(fmt)}
              className="py-2.5 bg-accent text-white text-sm font-semibold rounded-xl hover:bg-accent-hover transition-colors"
              aria-label={`Export as ${fmt.toUpperCase()}`}
            >
              {fmt.toUpperCase()}
            </motion.button>
          ))}
        </div>

        <div className="mt-3">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleCopy}
            className="w-full py-2.5 flex items-center justify-center gap-2 border border-border-primary rounded-xl text-sm font-medium text-text-secondary hover:text-text-primary hover:border-border-secondary transition-colors"
          >
            {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy text'}
          </motion.button>
        </div>
      </div>

      {/* Quotes section */}
      {quotes.length > 0 && (
        <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-text-primary text-sm flex items-center gap-1.5">
              <Quote size={14} className="text-accent" />
              Quotes ({quotes.length})
            </h3>
            <button
              onClick={handleCopyQuotes}
              className="flex items-center gap-1 text-xs text-text-tertiary hover:text-accent transition-colors"
              title="Copy all quotes"
            >
              {quotesCopied ? <Check size={12} className="text-success" /> : <ClipboardCopy size={12} />}
              {quotesCopied ? 'Copied' : 'Copy all'}
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {quotes.map(q => (
              <div
                key={q.id}
                className="group flex items-start gap-2 p-2 rounded-lg bg-bg-tertiary border border-border-secondary"
              >
                <Quote size={12} className="text-amber-500 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-text-primary line-clamp-2">"{q.text}"</p>
                  <p className="text-xs text-text-tertiary mt-0.5">
                    {q.speaker} · {formatTime(q.startTime)}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => onSeekToQuote?.(q.startTime)}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:text-accent text-text-tertiary transition-colors"
                    title="Jump to quote"
                  >
                    <Play size={10} />
                  </button>
                  <button
                    onClick={() => onRemoveQuote?.(q.id)}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:text-error text-text-tertiary transition-colors"
                    title="Remove quote"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-accent-soft rounded-2xl p-5 border border-accent/10">
        <h3 className="font-semibold text-accent mb-1 text-sm">Get Early Access</h3>
        <p className="text-xs text-text-secondary mb-3">Unlimited transcriptions + launch notifications.</p>
        <button
          onClick={onOpenEmailModal}
          className="w-full py-2.5 bg-accent text-white rounded-xl hover:bg-accent-hover transition-colors text-sm font-semibold"
        >
          Subscribe
        </button>
      </div>
    </>
  );
};

export default ExportSidebar;
