import { useState, useEffect, useCallback } from 'react';
import { Loader2, ChevronLeft, ChevronRight, RotateCcw, XCircle } from 'lucide-react';
import { getAdminTasks, retryAdminTask, cancelAdminTask } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const STATUSES = ['', 'COMPLETED', 'PROCESSING', 'FAILED', 'PENDING_AUTH'];

const STATUS_LABELS = {
  '': 'Все',
  COMPLETED: 'Завершено',
  PROCESSING: 'Обработка',
  FAILED: 'Ошибка',
  PENDING_AUTH: 'Ожидание',
};

const statusVariant = (s) => {
  if (s === 'COMPLETED') return 'success';
  if (s === 'PROCESSING') return 'warning';
  if (s === 'FAILED') return 'error';
  return 'default';
};

const formatDate = (d) => (d ? new Date(d).toLocaleString('ru-RU', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '—');

const AdminTasks = () => {
  const addToast = useToast();
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const load = useCallback(async (p, st) => {
    setLoading(true);
    try {
      const res = await getAdminTasks(p, 20, st);
      const data = res.data;
      setTasks(data.content ?? data ?? []);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      addToast('Не удалось загрузить задачи', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { load(page, status); }, [page, status, load]);

  const handleRetry = async (taskId) => {
    setActionId(taskId);
    try {
      await retryAdminTask(taskId);
      addToast('Задача поставлена в очередь на обработку', 'success');
      setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: 'PROCESSING', progress: 0 } : t));
    } catch (err) {
      addToast(err.response?.data?.error || 'Не удалось перезапустить задачу', 'error');
    } finally {
      setActionId(null);
    }
  };

  const handleCancel = async (taskId) => {
    if (!window.confirm('Принудительно отменить эту задачу?')) return;
    setActionId(taskId);
    try {
      await cancelAdminTask(taskId);
      addToast('Задача отменена', 'success');
      setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: 'FAILED' } : t));
    } catch {
      addToast('Не удалось отменить задачу', 'error');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Задачи</h1>

      <div className="flex items-center gap-2 mb-5">
        <span className="text-sm text-text-secondary">Статус:</span>
        <select
          value={status}
          onChange={(e) => { setPage(0); setStatus(e.target.value); }}
          className="bg-bg-secondary border border-border-primary rounded-lg px-3 py-1.5 text-sm text-text-primary"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      <div className="bg-bg-secondary rounded-xl border border-border-secondary overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="text-text-tertiary animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <p className="text-center text-sm text-text-secondary py-16">Задачи не найдены.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-secondary text-left text-text-tertiary">
                  <th className="px-4 py-3 font-medium">Файл</th>
                  <th className="px-4 py-3 font-medium">Пользователь</th>
                  <th className="px-4 py-3 font-medium">Статус</th>
                  <th className="px-4 py-3 font-medium">Длительность</th>
                  <th className="px-4 py-3 font-medium">Создано</th>
                  <th className="px-4 py-3 font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-border-secondary last:border-0">
                    <td className="px-4 py-3 text-text-primary truncate max-w-[180px]">
                      {t.displayName || t.originalFilename || '—'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{t.userEmail || 'Аноним'}</td>
                    <td className="px-4 py-3"><Badge variant={statusVariant(t.status)}>{t.status}</Badge></td>
                    <td className="px-4 py-3 text-text-secondary tabular-nums">
                      {t.duration != null ? `${Math.round(t.duration)}с` : '—'}
                    </td>
                    <td className="px-4 py-3 text-text-tertiary">{formatDate(t.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {(t.status === 'FAILED' || t.status === 'PENDING_AUTH') && (
                          <button
                            title="Перезапустить"
                            disabled={actionId === t.id}
                            onClick={() => handleRetry(t.id)}
                            className="p-1.5 rounded-lg text-text-tertiary hover:text-accent hover:bg-accent-soft transition-colors disabled:opacity-50"
                          >
                            <RotateCcw size={14} />
                          </button>
                        )}
                        {t.status === 'PROCESSING' && (
                          <button
                            title="Принудительно отменить"
                            disabled={actionId === t.id}
                            onClick={() => handleCancel(t.id)}
                            className="p-1.5 rounded-lg text-text-tertiary hover:text-error hover:bg-error-soft transition-colors disabled:opacity-50"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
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
            Назад
          </Button>
          <span className="text-sm text-text-secondary">Стр. {page + 1} из {totalPages}</span>
          <Button size="sm" variant="secondary" icon={ChevronRight} disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
            Вперёд
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminTasks;
