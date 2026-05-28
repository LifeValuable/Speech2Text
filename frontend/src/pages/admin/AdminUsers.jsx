import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, Trash2, ShieldCheck, Shield, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import {
  getAdminUsers, updateUserRole, updateUserPlan, deleteAdminUser, getAdminPlans,
} from '../../api';
import { useToast } from '../../components/Toast';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const DEFAULT_PLANS = ['FREE', 'BASIC', 'REPORTER', 'EDITORIAL', 'BUREAU'];

const AdminUsers = () => {
  const addToast = useToast();
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    getAdminPlans()
      .then((res) => setPlans((res.data ?? []).map((p) => p.id)))
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (p, q) => {
    setLoading(true);
    try {
      const res = await getAdminUsers(p, 20, q);
      const data = res.data;
      setUsers(data.content ?? data ?? []);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      addToast('Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { load(page, search); }, [page, load]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    load(0, search);
  };

  const handleRole = async (user) => {
    const newRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setBusyId(user.id);
    try {
      await updateUserRole(user.id, newRole);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u)));
      addToast(`Role changed to ${newRole}`, 'success');
    } catch {
      addToast('Failed to change role', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handlePlan = async (user, plan) => {
    setBusyId(user.id);
    try {
      await updateUserPlan(user.id, plan);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, plan } : u)));
      addToast(`Plan changed to ${plan}`, 'success');
    } catch {
      addToast('Failed to change plan', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete ${user.email}? This cannot be undone.`)) return;
    setBusyId(user.id);
    try {
      await deleteAdminUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      addToast('User deleted', 'success');
    } catch {
      addToast('Failed to delete user', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Users</h1>

      <form onSubmit={handleSearch} className="flex gap-2 mb-5 max-w-md">
        <Input
          icon={Search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email or name"
        />
        <Button type="submit">Search</Button>
      </form>

      <div className="bg-bg-secondary rounded-xl border border-border-secondary overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="text-text-tertiary animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <p className="text-center text-sm text-text-secondary py-16">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-secondary text-left text-text-tertiary">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Verified</th>
                  <th className="px-4 py-3 font-medium">Usage</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-border-secondary last:border-0">
                    <td className="px-4 py-3 text-text-primary">{u.email}</td>
                    <td className="px-4 py-3 text-text-secondary">{u.name || '—'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.plan}
                        disabled={busyId === u.id}
                        onChange={(e) => handlePlan(u, e.target.value)}
                        className="bg-bg-tertiary border border-border-primary rounded-lg px-2 py-1 text-xs text-text-primary"
                      >
                        {plans.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === 'ADMIN' ? 'success' : 'default'}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.emailVerified ? 'success' : 'warning'}>
                        {u.emailVerified ? 'Yes' : 'No'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-text-secondary tabular-nums">{u.monthlyUsageCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`/admin/users/${u.id}`}>
                          <Button size="sm" variant="ghost" icon={ExternalLink}>
                            View
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={u.role === 'ADMIN' ? Shield : ShieldCheck}
                          disabled={busyId === u.id}
                          onClick={() => handleRole(u)}
                        >
                          {u.role === 'ADMIN' ? 'Demote' : 'Make admin'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          disabled={busyId === u.id}
                          onClick={() => handleDelete(u)}
                          className="text-text-tertiary hover:text-error hover:bg-error-soft"
                          aria-label="Delete user"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-5">
          <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Prev
          </Button>
          <span className="text-sm text-text-secondary">Page {page + 1} of {totalPages}</span>
          <Button size="sm" variant="secondary" icon={ChevronRight} disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
