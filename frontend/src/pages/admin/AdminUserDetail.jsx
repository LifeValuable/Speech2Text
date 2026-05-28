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
      .catch(() => addToast('Не удалось загрузить пользователя', 'error'))
      .finally(() => setLoading(false));
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRole = async () => {
    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setBusy(true);
    try {
      await updateUserRole(userId, newRole);
      setUser((u) => ({ ...u, role: newRole }));
      addToast(`Роль изменена на ${newRole}`, 'success');
    } catch {
      addToast('Не удалось изменить роль', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePlan = async (plan) => {
    setBusy(true);
    try {
      await updateUserPlan(userId, plan);
      setUser((u) => ({ ...u, plan }));
      addToast(`Тариф изменён на ${plan}`, 'success');
    } catch {
      addToast('Не удалось изменить тариф', 'error');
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
      addToast(newBlocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован', 'success');
    } catch {
      addToast('Не удалось обновить статус блокировки', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleLimitOverride = async () => {
    const val = limitInput.trim();
    const limit = val === '' ? null : parseInt(val, 10);
    if (val !== '' && (isNaN(limit) || limit < 0)) {
      addToast('Неверное значение лимита', 'error');
      return;
    }
    setBusy(true);
    try {
      await overrideUserLimit(userId, limit);
      setUser((u) => ({ ...u, monthlyLimitOverride: limit }));
      addToast(limit === null ? 'Лимит сброшен до стандартного' : `Лимит установлен: ${limit}`, 'success');
    } catch {
      addToast('Не удалось обновить лимит', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Удалить ${user.email}? Это действие необратимо.`)) return;
    setBusy(true);
    try {
      await deleteAdminUser(userId);
      addToast('Пользователь удалён', 'success');
      navigate('/admin/users');
    } catch {
      addToast('Не удалось удалить пользователя', 'error');
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 size={24} className="text-text-tertiary animate-spin" /></div>;
  }

  if (!user) {
    return <div className="text-center py-24 text-text-secondary">Пользователь не найден.</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={15} />
        Назад к пользователям
      </Link>

      <UserHeader user={user} busy={busy} onDelete={handleDelete} />
      <UserStatsSection user={user} />
      <UserAccountSection user={user} />

      {/* Block / Limit override section */}
      <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-4">
        <h2 className="text-sm font-semibold text-text-primary">Управление доступом</h2>

        <div className="flex items-center gap-3">
          <Button
            variant={user.blocked ? 'primary' : 'danger'}
            size="sm"
            onClick={handleBlocked}
            loading={busy}
          >
            {user.blocked ? 'Разблокировать' : 'Заблокировать'}
          </Button>
          {user.blocked && (
            <span className="text-xs font-medium text-error bg-error-soft px-2 py-0.5 rounded-full">
              Заблокирован
            </span>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-text-secondary">
            Переопределение месячного лимита <span className="text-text-tertiary">(оставьте пустым для стандарта тарифа)</span>
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              placeholder="напр. 20"
              className="w-28 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <Button size="sm" variant="secondary" onClick={handleLimitOverride} loading={busy}>
              Применить
            </Button>
          </div>
          {user.monthlyLimitOverride != null && (
            <p className="text-xs text-warning">Переопределение: {user.monthlyLimitOverride} мин/мес</p>
          )}
        </div>
      </div>

      <UserSubscriptionSection user={user} busy={busy} onPlanChange={handlePlan} />
      <UserTasksTable recentTasks={user.recentTasks} />
    </div>
  );
};

export default AdminUserDetail;
