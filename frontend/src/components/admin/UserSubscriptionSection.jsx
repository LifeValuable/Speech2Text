import { motion } from 'motion/react';

const PLANS = ['FREE', 'BASIC', 'REPORTER', 'EDITORIAL', 'BUREAU'];

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs text-text-tertiary mb-0.5">{label}</p>
    <p className="text-sm text-text-primary font-medium">{value ?? '—'}</p>
  </div>
);

const fmtDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const UserSubscriptionSection = ({ user, busy, onPlanChange }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.12 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
  >
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-sm font-semibold text-text-primary">Подписка</h2>
      <select
        value={user.plan}
        disabled={busy}
        onChange={(e) => onPlanChange(e.target.value)}
        className="bg-bg-tertiary border border-border-primary rounded-lg px-2 py-1 text-xs text-text-primary"
      >
        {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
      </select>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
      <Field label="Тариф"          value={user.plan} />
      <Field label="Статус"         value={user.subscriptionStatus} />
      <Field label="Конец периода"  value={user.currentPeriodEnd ? fmtDate(user.currentPeriodEnd) : 'Н/Д'} />
    </div>
  </motion.div>
);

export default UserSubscriptionSection;
