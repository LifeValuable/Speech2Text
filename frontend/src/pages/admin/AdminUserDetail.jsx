import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { getAdminUserDetail, updateUserRole, updateUserPlan, deleteAdminUser } from '../../api';
import { useToast } from '../../components/Toast';
import UserHeader from '../../components/admin/UserHeader';
import UserStatsSection from '../../components/admin/UserStatsSection';
import UserAccountSection from '../../components/admin/UserAccountSection';
import UserSubscriptionSection from '../../components/admin/UserSubscriptionSection';
import UserTasksTable from '../../components/admin/UserTasksTable';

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
      <UserSubscriptionSection user={user} busy={busy} onPlanChange={handlePlan} />
      <UserTasksTable recentTasks={user.recentTasks} />
    </div>
  );
};

export default AdminUserDetail;
