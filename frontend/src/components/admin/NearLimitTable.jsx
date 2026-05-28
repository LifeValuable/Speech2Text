import { motion } from 'motion/react';
import { AlertTriangle, Loader2 } from 'lucide-react';

const NearLimitTable = ({ nearLimit }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.14 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <div className="flex items-center gap-2 mb-4">
      <h3 className="text-sm font-semibold text-text-primary">FREE-пользователи у лимита</h3>
      <AlertTriangle size={14} className="text-warning" />
    </div>
    {!nearLimit && <Loader2 size={16} className="text-text-tertiary animate-spin" />}
    {nearLimit && nearLimit.length === 0 && (
      <p className="text-sm text-text-tertiary">Никто не близко к лимиту в этом месяце.</p>
    )}
    {nearLimit && nearLimit.length > 0 && (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-text-tertiary">
            <th className="text-left pb-2 font-medium">Email</th>
            <th className="text-right pb-2 font-medium">Использовано</th>
          </tr>
        </thead>
        <tbody>
          {nearLimit.map((u) => (
            <tr key={u.userId} className="border-t border-border-secondary">
              <td className="py-2 text-text-primary truncate max-w-[220px]">{u.email}</td>
              <td className="py-2 text-right">
                <span className={`tabular-nums font-semibold ${u.monthlyCount >= 5 ? 'text-error' : 'text-warning'}`}>
                  {u.monthlyCount}
                </span>
                <span className="text-text-tertiary"> / {u.limit ?? 5}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </motion.div>
);

export default NearLimitTable;
