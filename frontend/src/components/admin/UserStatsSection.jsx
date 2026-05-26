import { motion } from 'motion/react';
import { FileAudio, CheckCircle, XCircle, Clock, Activity, Timer } from 'lucide-react';

const StatCard = ({ label, value, icon: Icon, color = 'text-accent', sub }) => (
  <div className="bg-bg-tertiary rounded-xl p-4">
    <div className="flex items-center justify-between mb-1">
      <span className="text-xs text-text-tertiary font-medium uppercase tracking-wide">{label}</span>
      <Icon size={14} className={color} />
    </div>
    <p className="text-xl font-bold text-text-primary tabular-nums">{value ?? 0}</p>
    {sub && <p className="text-xs text-text-tertiary mt-0.5">{sub}</p>}
  </div>
);

const fmtMin = (m) => {
  if (!m) return '0 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const UserStatsSection = ({ user }) => {
  const errorRate = (user.completedTasks + user.failedTasks) > 0
    ? Math.round(user.failedTasks * 1000.0 / (user.completedTasks + user.failedTasks)) / 10
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.04 }}
      className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
    >
      <h2 className="text-sm font-semibold text-text-primary mb-4">Usage Statistics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Tasks"  value={user.totalTasks}        icon={FileAudio} />
        <StatCard label="Completed"    value={user.completedTasks}    icon={CheckCircle} color="text-success" />
        <StatCard label="Failed"       value={user.failedTasks}       icon={XCircle}     color="text-error" />
        <StatCard label="Processing"   value={user.processingTasks}   icon={Clock}       color="text-warning" />
        <StatCard label="This Month"   value={user.monthlyUsageCount} icon={Activity}    sub="tasks in current month" />
        <StatCard label="Audio Total"  value={fmtMin(user.totalDurationMinutes)} icon={Timer} sub="transcribed" />
        <StatCard label="Error Rate"   value={`${errorRate}%`}        icon={XCircle}     color={errorRate > 10 ? 'text-error' : 'text-text-tertiary'} />
      </div>
    </motion.div>
  );
};

export default UserStatsSection;
