import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft, Loader2, User, FileAudio, CheckCircle, XCircle,
  Clock, Timer, Mail, Shield, CreditCard, Calendar, Activity,
  ShieldCheck, Trash2,
} from 'lucide-react';
import { getAdminUserDetail, updateUserRole, updateUserPlan, deleteAdminUser } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const PLANS = ['FREE', 'PRO', 'TEAM'];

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

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs text-text-tertiary mb-0.5">{label}</p>
    <p className="text-sm text-text-primary font-medium">{value ?? '—'}</p>
  </div>
);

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

const fmtMin = (m) => {
  if (!m) return '0 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

const AdminUserDetail = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const addToast = useToast();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAdminUserDetail(userId)
      .then((res) => setUser(res.data))
      .catch(() => addToast('Failed to load user', 'error'))
      .finally(() => setLoading(false));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRole = async () => {
    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setBusy(true);
    try {
      await updateUserRole(userId, newRole);
      setUser((u) => ({ ...u, role: newRole }));
      addToast(`Role changed to ${newRole}`, 'success');
    } catch {
      addToast('Failed to change role', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePlan = async (plan) => {
    setBusy(true);
    try {
      await updateUserPlan(userId, plan);
      setUser((u) => ({ ...u, plan }));
      addToast(`Plan changed to ${plan}`, 'success');
    } catch {
      addToast('Failed to change plan', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${user.email}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await deleteAdminUser(userId);
      addToast('User deleted', 'success');
      navigate('/admin/users');
    } catch {
      addToast('Failed to delete user', 'error');
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 size={24} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-24 text-text-secondary">User not found.</div>
    );
  }

  const errorRate = (user.completedTasks + user.failedTasks) > 0
    ? Math.round(user.failedTasks * 1000.0 / (user.completedTasks + user.failedTasks)) / 10
    : 0;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back */}
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={15} />
        Back to Users
      </Link>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
              <User size={22} className="text-accent" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-text-primary">{user.name || user.email}</h1>
              {user.name && <p className="text-sm text-text-tertiary">{user.email}</p>}
              <div className="flex items-center gap-2 mt-1.5">
                <Badge variant={user.role === 'ADMIN' ? 'success' : 'default'}>{user.role}</Badge>
                <Badge variant={user.plan === 'PRO' ? 'success' : 'default'}>{user.plan}</Badge>
                <Badge variant={user.emailVerified ? 'success' : 'warning'}>
                  {user.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              icon={user.role === 'ADMIN' ? Shield : ShieldCheck}
              disabled={busy}
              onClick={handleRole}
            >
              {user.role === 'ADMIN' ? 'Demote' : 'Make Admin'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={Trash2}
              disabled={busy}
              onClick={handleDelete}
              className="text-text-tertiary hover:text-error hover:bg-error-soft"
            >
              Delete
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 }}
        className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
      >
        <h2 className="text-sm font-semibold text-text-primary mb-4">Usage Statistics</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Total Tasks"   value={user.totalTasks}           icon={FileAudio} />
          <StatCard label="Completed"     value={user.completedTasks}       icon={CheckCircle} color="text-success" />
          <StatCard label="Failed"        value={user.failedTasks}          icon={XCircle}     color="text-error" />
          <StatCard label="Processing"    value={user.processingTasks}      icon={Clock}       color="text-warning" />
          <StatCard label="This Month"    value={user.monthlyUsageCount}    icon={Activity}    sub="tasks in current month" />
          <StatCard label="Audio Total"   value={fmtMin(user.totalDurationMinutes)} icon={Timer} sub="transcribed" />
          <StatCard label="Error Rate"    value={`${errorRate}%`}           icon={XCircle}     color={errorRate > 10 ? 'text-error' : 'text-text-tertiary'} />
        </div>
      </motion.div>

      {/* Profile info */}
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

      {/* Subscription */}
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
            onChange={(e) => handlePlan(e.target.value)}
            className="bg-bg-tertiary border border-border-primary rounded-lg px-2 py-1 text-xs text-text-primary"
          >
            {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
          <Field label="Plan"           value={user.plan} />
          <Field label="Status"         value={user.subscriptionStatus} />
          <Field label="Period End"     value={user.currentPeriodEnd ? fmtDate(user.currentPeriodEnd) : 'N/A'} />
          <Field label="MRR (stub)"     value={user.plan === 'PRO' ? '$9/mo' : '$0'} />
        </div>
      </motion.div>

      {/* Recent tasks */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
        className="bg-bg-secondary rounded-xl border border-border-secondary p-6"
      >
        <h2 className="text-sm font-semibold text-text-primary mb-4">Recent Tasks (last 20)</h2>

        {(!user.recentTasks || user.recentTasks.length === 0) ? (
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
                {user.recentTasks.map((t) => (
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
    </div>
  );
};

export default AdminUserDetail;
