import { useState, useEffect } from 'react';
import { Loader2, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { getAdminReports, updateReportStatus, getReportScreenshotUrl } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';

const STATUS_COLORS = {
  NEW: 'text-accent bg-accent-soft',
  IN_PROGRESS: 'text-warning bg-warning/10',
  RESOLVED: 'text-success bg-success-soft',
  CLOSED: 'text-text-tertiary bg-bg-tertiary',
};

const STATUSES = ['', 'NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const ReportRow = ({ report, onStatusChange }) => {
  const [expanded, setExpanded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const addToast = useToast();

  const handleStatus = async (status) => {
    setUpdating(true);
    try {
      await onStatusChange(report.id, status);
    } catch {
      addToast('Не удалось обновить статус', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-bg-secondary border border-border-secondary rounded-xl overflow-hidden">
      <div
        className="flex items-start gap-3 p-4 cursor-pointer hover:bg-bg-tertiary/50 transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[report.status] || 'text-text-tertiary bg-bg-tertiary'}`}>
              {report.status}
            </span>
            <span className="text-sm font-medium text-text-primary truncate">{report.subject}</span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-text-tertiary flex-wrap">
            {report.userEmail && <span>{report.userEmail}</span>}
            {report.contactEmail && report.contactEmail !== report.userEmail && (
              <span>Контакт: {report.contactEmail}</span>
            )}
            <span>{new Date(report.createdAt).toLocaleString('ru-RU')}</span>
            {report.hasScreenshot && <span className="text-accent">Есть скриншот</span>}
          </div>
        </div>
        {expanded ? <ChevronUp size={16} className="text-text-tertiary shrink-0 mt-0.5" /> : <ChevronDown size={16} className="text-text-tertiary shrink-0 mt-0.5" />}
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-border-secondary space-y-3 pt-3">
          <p className="text-sm text-text-secondary whitespace-pre-wrap">{report.body}</p>

          {report.hasScreenshot && (
            <a
              href={getReportScreenshotUrl(report.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
            >
              <ExternalLink size={12} />
              Просмотреть скриншот
            </a>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-text-tertiary">Изменить статус:</span>
            {['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((s) => (
              <button
                key={s}
                disabled={updating || report.status === s}
                onClick={(e) => { e.stopPropagation(); handleStatus(s); }}
                className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                  report.status === s
                    ? 'border-accent text-accent bg-accent-soft cursor-default'
                    : 'border-border-primary text-text-tertiary hover:border-accent hover:text-accent'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const AdminReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const addToast = useToast();

  const load = (p, status) => {
    setLoading(true);
    getAdminReports(p, 20, status)
      .then((res) => {
        setReports(res.data.content);
        setTotalPages(res.data.totalPages);
        setPage(p);
      })
      .catch(() => addToast('Не удалось загрузить отчёты', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(0, statusFilter); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilter = (s) => { setStatusFilter(s); load(0, s); };

  const handleStatusChange = async (reportId, status) => {
    await updateReportStatus(reportId, status);
    setReports((prev) => prev.map((r) => r.id === reportId ? { ...r, status } : r));
    addToast('Статус обновлён', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-xl font-bold text-text-primary">Отчёты об ошибках</h1>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s || 'all'}
              onClick={() => handleFilter(s)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                statusFilter === s
                  ? 'border-accent text-accent bg-accent-soft'
                  : 'border-border-primary text-text-tertiary hover:border-accent hover:text-accent'
              }`}
            >
              {s || 'Все'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-16 text-text-secondary">Отчётов об ошибках не найдено.</div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <ReportRow key={r.id} report={r} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => load(page - 1, statusFilter)}>Назад</Button>
          <span className="text-sm text-text-tertiary">Страница {page + 1} из {totalPages}</span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages - 1} onClick={() => load(page + 1, statusFilter)}>Вперёд</Button>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
