import { useState, useEffect, useCallback } from 'react';
import { Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAdminTasks } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const STATUSES = ['', 'COMPLETED', 'PROCESSING', 'FAILED', 'PENDING_AUTH'];

const statusVariant = (s) => {
  if (s === 'COMPLETED') return 'success';
  if (s === 'PROCESSING') return 'warning';
  if (s === 'FAILED') return 'error';
  return 'default';
};

const formatDate = (d) => (d ? new Date(d).toLocaleString('en-US', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '—');

const AdminTasks = () => {
  const addToast = useToast();
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (p, st) => {
    setLoading(true);
    try {
      const res = await getAdminTasks(p, 20, st);
      const data = res.data;
      setTasks(data.content ?? data ?? []);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      addToast('Failed to load tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { load(page, status); }, [page, status, load]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Tasks</h1>

      <div className="flex items-center gap-2 mb-5">
        <span className="text-sm text-text-secondary">Status:</span>
        <select
          value={status}
          onChange={(e) => { setPage(0); setStatus(e.target.value); }}
          className="bg-bg-secondary border border-border-primary rounded-lg px-3 py-1.5 text-sm text-text-primary"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s || 'All'}</option>)}
        </select>
      </div>

      <div className="bg-bg-secondary rounded-xl border border-border-secondary overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="text-text-tertiary animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <p className="text-center text-sm text-text-secondary py-16">No tasks found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-secondary text-left text-text-tertiary">
                  <th className="px-4 py-3 font-medium">File</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-border-secondary last:border-0">
                    <td className="px-4 py-3 text-text-primary truncate max-w-[200px]">{t.originalFilename || '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">{t.userEmail || 'Anonymous'}</td>
                    <td className="px-4 py-3"><Badge variant={statusVariant(t.status)}>{t.status}</Badge></td>
                    <td className="px-4 py-3 text-text-secondary tabular-nums">
                      {t.duration != null ? `${Math.round(t.duration)}s` : '—'}
                    </td>
                    <td className="px-4 py-3 text-text-tertiary">{formatDate(t.createdAt)}</td>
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

export default AdminTasks;
