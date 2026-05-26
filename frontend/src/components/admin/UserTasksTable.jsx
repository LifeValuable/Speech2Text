import { motion } from 'motion/react';

const statusColor = (s) => {
  if (s === 'COMPLETED') return 'text-success';
  if (s === 'FAILED') return 'text-error';
  if (s === 'PROCESSING') return 'text-warning';
  return 'text-text-tertiary';
};

const fmtDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const UserTasksTable = ({ recentTasks }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.16 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
  >
    <h2 className="text-sm font-semibold text-text-primary mb-4">Recent Tasks (last 20)</h2>

    {(!recentTasks || recentTasks.length === 0) ? (
      <p className="text-sm text-text-tertiary">No tasks yet.</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-text-tertiary border-b border-border-secondary">
              <th className="text-left py-2 font-medium">File</th>
              <th className="text-left py-2 font-medium">Status</th>
              <th className="text-right py-2 font-medium">Duration</th>
              <th className="text-right py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {recentTasks.map((t) => (
              <tr key={t.id} className="border-b border-border-secondary last:border-0">
                <td className="py-2 text-text-primary max-w-[200px] truncate">
                  {t.originalFilename || '—'}
                </td>
                <td className="py-2">
                  <span className={`font-medium ${statusColor(t.status)}`}>{t.status}</span>
                  {t.status === 'PROCESSING' && (
                    <span className="text-text-tertiary ml-1">({t.progress}%)</span>
                  )}
                </td>
                <td className="py-2 text-right text-text-tertiary tabular-nums">
                  {t.duration ? `${Math.round(t.duration / 60)}m` : '—'}
                </td>
                <td className="py-2 text-right text-text-tertiary tabular-nums whitespace-nowrap">
                  {fmtDate(t.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </motion.div>
);

export default UserTasksTable;
