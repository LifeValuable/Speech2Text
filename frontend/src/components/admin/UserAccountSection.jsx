import { motion } from 'motion/react';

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

const UserAccountSection = ({ user }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.08 }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
  >
    <h2 className="text-sm font-semibold text-text-primary mb-4">Account Details</h2>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
      <Field label="Email"         value={user.email} />
      <Field label="Name"          value={user.name} />
      <Field label="Auth Provider" value={user.authProvider || 'email'} />
      <Field label="Role"          value={user.role} />
      <Field label="Created"       value={fmtDate(user.createdAt)} />
      <Field label="Updated"       value={fmtDate(user.updatedAt)} />
    </div>
  </motion.div>
);

export default UserAccountSection;
