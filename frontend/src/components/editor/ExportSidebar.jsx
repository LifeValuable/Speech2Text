import { useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Check } from 'lucide-react';

const FORMATS = ['txt', 'srt', 'vtt', 'json', 'pdf'];

const ExportSidebar = ({ onExport, onOpenEmailModal, onCopyText }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (onCopyText) {
      await onCopyText();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <div className="bg-bg-secondary rounded-2xl p-5 border border-border-secondary shadow-sm">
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
