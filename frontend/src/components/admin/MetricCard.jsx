import { motion } from 'motion/react';

const MetricCard = ({ label, value, icon: Icon, color = 'text-accent', sub, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">{label}</span>
      <Icon size={16} className={color} />
    </div>
    <p className="text-2xl font-bold text-text-primary tabular-nums">{value ?? 0}</p>
    {sub && <p className="text-xs text-text-tertiary mt-1">{sub}</p>}
  </motion.div>
);

export default MetricCard;
