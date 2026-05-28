import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Search, RotateCcw, Ban, Trash2, ShieldOff, Clock } from 'lucide-react';
import { getDeletedUsers, restoreDeletedUser, permanentlyBanEmail, removeEmailBan } from '../../api';
import { useToast } from '../../components/Toast';

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ru-RU', { dateStyle: 'medium' });
};

const StatusBadge = ({ banned }) =>
  banned ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-error/15 text-error rounded-full">
      <Ban size={10} /> Заблокирован
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-bg-tertiary text-text-tertiary rounded-full">
      <Trash2 size={10} /> Удалён
    </span>
  );

const AdminDeletedUsers = () => {
  const addToast = useToast();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(null);
  const [banEmail, setBanEmail] = useState('');
  const [banReason, setBanReason] = useState('');
  const [addingBan, setAddingBan] = useState(false);
  const [showAddBan, setShowAddBan] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    getDeletedUsers(page, 20, search)
      .then((res) => {
        setRecords(res.data.content ?? res.data ?? []);
        setTotalPages(res.data.totalPages ?? 1);
      })
      .catch(() => addToast('Не удалось загрузить удалённые аккаунты', 'error'))
      .finally(() => setLoading(false));
  }, [page, search, addToast]);

  useEffect(() => { load(); }, [load]);

  const handleRestore = async (email) => {
    if (!window.confirm(`Разрешить «${email}» повторную регистрацию с чистым аккаунтом?`)) return;
    setBusy(email);
    try {
      await restoreDeletedUser(email);
      addToast(`${email} может снова зарегистрироваться`, 'success');
      load();
    } catch {
      addToast('Не удалось восстановить', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleBan = async (email) => {
    if (!window.confirm(`Заблокировать «${email}» навсегда? Повторная регистрация будет невозможна.`)) return;
    setBusy(email);
    try {
      await permanentlyBanEmail(email, 'Заблокирован администратором');
      addToast(`${email} заблокирован`, 'success');
      load();
    } catch {
      addToast('Не удалось заблокировать', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleRemoveBan = async (email) => {
    if (!window.confirm(`Снять блокировку с «${email}»?`)) return;
    setBusy(email);
    try {
      await removeEmailBan(email);
      addToast(`Блокировка снята: ${email}`, 'success');
      load();
    } catch {
      addToast('Не удалось снять блокировку', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleAddManualBan = async (e) => {
    e.preventDefault();
    if (!banEmail.trim()) return;
    setAddingBan(true);
    try {
      await permanentlyBanEmail(banEmail.trim(), banReason.trim());
      addToast(`${banEmail} заблокирован`, 'success');
      setBanEmail('');
      setBanReason('');
      setShowAddBan(false);
      load();
    } catch {
      addToast('Не удалось добавить блокировку', 'error');
    } finally {
      setAddingBan(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Удалённые аккаунты</h1>
          <p className="text-xs text-text-tertiary mt-1">
            Мягко удалённые аккаунты. Email заблокирован для повторной регистрации, если не восстановлен.
          </p>
        </div>
        <button
          onClick={() => setShowAddBan((v) => !v)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-error/10 text-error border border-error/20 hover:bg-error/15 transition-colors"
        >
          <Ban size={14} />
          Добавить блокировку
        </button>
      </div>

      {showAddBan && (
        <form
          onSubmit={handleAddManualBan}
          className="mb-6 p-4 bg-bg-secondary border border-border-secondary rounded-xl space-y-3"
        >
          <h3 className="text-sm font-semibold text-text-primary">Заблокировать email вручную</h3>
          <div className="flex gap-3 flex-wrap">
            <input
              type="email"
              required
              placeholder="user@example.com"
              value={banEmail}
              onChange={(e) => setBanEmail(e.target.value)}
              className="flex-1 min-w-48 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <input
              type="text"
              placeholder="Причина (необязательно)"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className="flex-1 min-w-48 bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <button
              type="submit"
              disabled={addingBan}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-error text-white hover:bg-error/90 disabled:opacity-50 transition-colors"
            >
              {addingBan ? <Loader2 size={14} className="animate-spin" /> : <Ban size={14} />}
              Заблокировать
            </button>
          </div>
        </form>
      )}

      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
        <input
          type="text"
          placeholder="Поиск по email…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="w-full pl-9 pr-4 py-2 bg-bg-secondary border border-border-secondary rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      ) : records.length === 0 ? (
        <div className="text-center py-16 text-sm text-text-tertiary">
          Удалённые аккаунты не найдены.
        </div>
      ) : (
        <div className="bg-bg-secondary rounded-xl border border-border-secondary overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-secondary text-xs text-text-tertiary uppercase tracking-wide">
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Статус</th>
                <th className="text-left px-4 py-3">Удалён</th>
                <th className="text-left px-4 py-3">Тариф</th>
                <th className="text-left px-4 py-3">Задач</th>
                <th className="text-left px-4 py-3">Причина</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-secondary">
              {records.map((r) => (
                <tr key={r.email} className="hover:bg-bg-tertiary transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary">{r.email}</td>
                  <td className="px-4 py-3"><StatusBadge banned={r.permanentlyBanned} /></td>
                  <td className="px-4 py-3 text-text-tertiary">
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {formatDate(r.deletedAt)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-tertiary">{r.previousPlan ?? '—'}</td>
                  <td className="px-4 py-3 text-text-tertiary">{r.lifetimeTaskCount ?? '—'}</td>
                  <td className="px-4 py-3 text-text-tertiary text-xs max-w-[160px] truncate">{r.banReason ?? '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      {r.permanentlyBanned ? (
                        <button
                          onClick={() => handleRemoveBan(r.email)}
                          disabled={busy === r.email}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-text-secondary hover:text-success hover:bg-success/10 disabled:opacity-40 transition-colors"
                          title="Снять блокировку"
                        >
                          {busy === r.email ? <Loader2 size={12} className="animate-spin" /> : <ShieldOff size={12} />}
                          Разблокировать
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleRestore(r.email)}
                            disabled={busy === r.email}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-text-secondary hover:text-success hover:bg-success/10 disabled:opacity-40 transition-colors"
                            title="Разрешить повторную регистрацию"
                          >
                            {busy === r.email ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                            Восстановить
                          </button>
                          <button
                            onClick={() => handleBan(r.email)}
                            disabled={busy === r.email}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-text-secondary hover:text-error hover:bg-error/10 disabled:opacity-40 transition-colors"
                            title="Заблокировать навсегда"
                          >
                            <Ban size={12} />
                            Блок
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-3 py-1.5 text-sm rounded-lg border border-border-secondary disabled:opacity-40 hover:bg-bg-tertiary transition-colors"
          >
            ← Назад
          </button>
          <span className="text-sm text-text-tertiary">{page + 1} / {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1.5 text-sm rounded-lg border border-border-secondary disabled:opacity-40 hover:bg-bg-tertiary transition-colors"
          >
            Вперёд →
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminDeletedUsers;
