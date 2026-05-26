import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import {
  getAdminUserDetail, updateUserRole, updateUserPlan, deleteAdminUser,
  setUserBlocked, overrideUserLimit,
} from '../../api';
import { useToast } from '../../components/Toast';
import UserHeader from '../../components/admin/UserHeader';
import UserStatsSection from '../../components/admin/UserStatsSection';
import UserAccountSection from '../../components/admin/UserAccountSection';
import UserSubscriptionSection from '../../components/admin/UserSubscriptionSection';
import UserTasksTable from '../../components/admin/UserTasksTable';
import Button from '../../components/ui/Button';

const AdminUserDetail = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const addToast = useToast();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [limitInput, setLimitInput] = useState('');

  useEffect(() => {
    getAdminUserDetail(userId)
      .then((res) => {
        setUser(res.data);
        setLimitInput(res.data.monthlyLimitOverride != null ? String(res.data.monthlyLimitOverride) : '');
      })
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

  const handleBlocked = async () => {
    const newBlocked = !user.blocked;
    setBusy(true);
    try {
      await setUserBlocked(userId, newBlocked);
      setUser((u) => ({ ...u, blocked: newBlocked }));
      addToast(newBlocked ? 'User blocked' : 'User unblocked', 'success');
    } catch {
      addToast('Failed to update block status', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleLimitOverride = async () => {
    const val = limitInput.trim();
    const limit = val === '' ? null : parseInt(val, 10);
    if (val !== '' && (isNaN(limit) || limit < 0)) {
      addToast('Invalid limit value', 'error');
      return;
    }
    setBusy(true);
    try {
      await overrideUserLimit(userId, limit);
      setUser((u) => ({ ...u, monthlyLimitOverride: limit }));
      addToast(limit === null ? 'Limit reset to default' : `Limit set to ${limit}`, 'success');
    } catch {
      addToast('Failed to update limit', 'error');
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
    return <div className="flex justify-center py-24"><Loader2 size={24} className="text-text-tertiary animate-spin" /></div>;
  }

  if (!user) {
    return <div className="text-center py-24 text-text-secondary">User not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={15} />
        Back to Users
      </Link>

      <UserHeader user={user} busy={busy} onRole={handleRole} onDelete={handleDelete} />
      <UserStatsSection user={user} />
      <UserAccountSection user={user} />

      {/* Block / Limit override section */}
      <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-4">
        <h2 className="text-sm font-semibold text-text-primary">Access Control</h2>

        <div className="flex items-center gap-3">
          <Button
            variant={user.blocked ? 'primary' : 'danger'}
            size="sm"
            onClick={handleBlocked}
            loading={busy}
          >
            {user.blocked ? 'Unblock user' : 'Block user'}
          </Button>
          {user.blocked && (
            <span className="text-xs font-medium text-error bg-error-soft px-2 py-0.5 rounded-full">
              Blocked
            </span>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-text-secondary">
            Monthly limit override <span className="text-text-tertiary">(leave empty to use plan default)</span>
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              placeholder="e.g. 20"
              className="w-28 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button size="sm" variant="secondary" onClick={handleLimitOverride} loading={busy}>
              Set
            </Button>
          </div>
          {user.monthlyLimitOverride != null && (
            <p className="text-xs text-warning">Current override: {user.monthlyLimitOverride} tasks/month</p>
          )}
        </div>
      </div>

      <UserSubscriptionSection user={user} busy={busy} onPlanChange={handlePlan} />
      <UserTasksTable recentTasks={user.recentTasks} />
    </div>
  );
};

export default AdminUserDetail;
