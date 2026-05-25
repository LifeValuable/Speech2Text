import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Users, FileAudio, CheckCircle, XCircle,
  Clock, UserPlus, Timer, Loader2,
} from 'lucide-react';
import { getAdminMetrics } from '../../api';

const cards = [
  { key: 'totalUsers', label: 'Total Users', icon: Users, color: 'text-accent' },
  { key: 'totalTasks', label: 'Total Tasks', icon: FileAudio, color: 'text-accent' },
  { key: 'completedTasks', label: 'Completed', icon: CheckCircle, color: 'text-success' },
  { key: 'failedTasks', label: 'Failed', icon: XCircle, color: 'text-error' },
  { key: 'processingTasks', label: 'Processing', icon: Clock, color: 'text-warning' },
  { key: 'tasksToday', label: 'Tasks Today', icon: FileAudio, color: 'text-accent' },
  { key: 'newUsersToday', label: 'New Users Today', icon: UserPlus, color: 'text-accent' },
  { key: 'totalDurationMinutes', label: 'Total Minutes', icon: Timer, color: 'text-accent' },
];

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAdminMetrics()
      .then((res) => setMetrics(res.data))
      .catch(() => setError('Failed to load metrics'));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Dashboard</h1>

      {error && (
        <div className="bg-error-soft text-error rounded-xl p-4 text-sm mb-6">{error}</div>
      )}

      {!metrics && !error && (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      )}

      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(({ key, label, icon: Icon, color }, i) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">
                  {label}
                </span>
                <Icon size={16} className={color} />
              </div>
              <p className="text-2xl font-bold text-text-primary tabular-nums">
                {metrics[key] ?? 0}
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
