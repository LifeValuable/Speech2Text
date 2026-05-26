import { motion } from 'motion/react';

const PLANS = ['FREE', 'PRO', 'TEAM'];

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs text-text-tertiary mb-0.5">{label}</p>
    <p className="text-sm text-text-primary font-medium">{value ?? '—'}</p>
  </div>
);

const fmtDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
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
      <h2 className="text-sm font-semibold text-text-primary">Subscription</h2>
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
      <Field label="Plan"       value={user.plan} />
      <Field label="Status"     value={user.subscriptionStatus} />
      <Field label="Period End" value={user.currentPeriodEnd ? fmtDate(user.currentPeriodEnd) : 'N/A'} />
      <Field label="MRR (stub)" value={user.plan === 'PRO' ? '$9/mo' : '$0'} />
    </div>
  </motion.div>
);

export default UserSubscriptionSection;
