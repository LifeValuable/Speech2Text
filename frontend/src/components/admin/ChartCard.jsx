import { motion } from 'motion/react';

const ChartCard = ({ title, children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <h3 className="text-sm font-semibold text-text-primary mb-4">{title}</h3>
    {children}
  </motion.div>
);

export default ChartCard;
