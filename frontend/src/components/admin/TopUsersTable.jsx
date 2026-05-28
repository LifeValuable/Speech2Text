import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';

const TopUsersTable = ({ topUsers }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.1 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <h3 className="text-sm font-semibold text-text-primary mb-4">Топ пользователей за месяц</h3>
    {!topUsers && <Loader2 size={16} className="text-text-tertiary animate-spin" />}
    {topUsers && topUsers.length === 0 && (
      <p className="text-sm text-text-tertiary">Активности в этом месяце нет.</p>
    )}
    {topUsers && topUsers.length > 0 && (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-text-tertiary">
            <th className="text-left pb-2 font-medium">#</th>
            <th className="text-left pb-2 font-medium">Email</th>
            <th className="text-right pb-2 font-medium">Задач</th>
            <th className="text-right pb-2 font-medium">Мин</th>
          </tr>
        </thead>
        <tbody>
          {topUsers.map((u, i) => (
            <tr key={u.userId} className="border-t border-border-secondary">
              <td className="py-2 text-text-tertiary">{i + 1}</td>
              <td className="py-2 text-text-primary truncate max-w-[160px]">{u.email}</td>
              <td className="py-2 text-right tabular-nums text-text-primary">{u.taskCount}</td>
              <td className="py-2 text-right tabular-nums text-text-tertiary">{u.totalDurationMinutes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </motion.div>
);

export default TopUsersTable;
