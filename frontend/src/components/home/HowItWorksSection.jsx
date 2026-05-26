import { motion } from 'motion/react';
import { Upload, Cpu, FileEdit } from 'lucide-react';

const STEPS = [
  { icon: Upload, title: 'Upload', desc: 'Drag and drop your audio file. We support MP3, WAV, and M4A formats.' },
  { icon: Cpu, title: 'Process', desc: 'Our AI transcribes your audio with speaker detection and word timestamps.' },
  { icon: FileEdit, title: 'Export', desc: 'Edit the transcript and download in TXT, SRT, VTT, JSON, or PDF.' },
];

const HowItWorksSection = () => (
  <section className="py-20 px-4">
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-14"
      >
        <h2 className="text-3xl font-bold text-text-primary mb-3">How it works</h2>
        <p className="text-text-secondary">Three simple steps to get your transcript.</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {STEPS.map((step, i) => (
          <motion.div
            key={step.title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className="text-center"
          >
            <div className="w-14 h-14 rounded-2xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
              <step.icon size={24} className="text-accent" />
            </div>
            <h3 className="font-semibold text-text-primary mb-2">{step.title}</h3>
            <p className="text-sm text-text-secondary leading-relaxed">{step.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorksSection;
