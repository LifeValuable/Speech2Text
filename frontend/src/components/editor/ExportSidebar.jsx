import { motion } from 'motion/react';

const FORMATS = ['txt', 'srt', 'vtt', 'json', 'pdf'];

const ExportSidebar = ({ onExport, onOpenEmailModal }) => (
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

export default ExportSidebar;
