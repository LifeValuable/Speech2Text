import { motion } from 'motion/react';
import { Users, Clock, Shield } from 'lucide-react';
import Card from '../ui/Card';

const FEATURES = [
  { icon: Users, title: 'Speaker diarization', desc: 'Automatically detect and label different speakers in your audio.' },
  { icon: Clock, title: 'Word-level timestamps', desc: 'Click any word to jump to that exact moment in the audio.' },
  { icon: Shield, title: 'Private & secure', desc: 'Files are encrypted and deleted after 24 hours. Your data stays yours.' },
];

const FeaturesSection = () => (
  <section className="py-20 px-4 bg-bg-tertiary/50">
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-center mb-14"
      >
        <h2 className="text-3xl font-bold text-text-primary mb-3">Built for creators</h2>
        <p className="text-text-secondary">Everything you need to work with transcripts efficiently.</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {FEATURES.map((feat) => (
          <Card key={feat.title} className="text-center">
            <div className="w-12 h-12 rounded-xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
              <feat.icon size={22} className="text-accent" />
            </div>
            <h3 className="font-semibold text-text-primary mb-2">{feat.title}</h3>
            <p className="text-sm text-text-secondary leading-relaxed">{feat.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesSection;
