import { useState, useEffect } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { getAdminReviews, updateReviewStatus, deleteReview } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';

const STATUS_COLORS = {
  PENDING: 'text-warning bg-warning/10',
  APPROVED: 'text-success bg-success-soft',
  REJECTED: 'text-error bg-error-soft',
};

const STATUSES = ['', 'PENDING', 'APPROVED', 'REJECTED'];

const ReviewRow = ({ review, onStatusChange, onDelete }) => {
  const [busy, setBusy] = useState(false);

  const handle = async (fn) => {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  };

  return (
    <div className="bg-bg-secondary border border-border-secondary rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[review.status] || ''}`}>
              {review.status}
            </span>
            <span className="text-sm font-medium text-text-primary">{review.authorName}</span>
            <span className="text-xs text-text-tertiary">{review.authorEmail}</span>
          </div>
          <p className="text-xs text-text-tertiary">{new Date(review.createdAt).toLocaleString()}</p>
        </div>
        <button
          disabled={busy}
          onClick={() => handle(() => onDelete(review.id))}
          className="text-text-tertiary hover:text-error transition-colors p-1 shrink-0"
          title="Удалить отзыв"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <p className="text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">{review.body}</p>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-text-tertiary">Модерация:</span>
        {['PENDING', 'APPROVED', 'REJECTED'].map((s) => (
          <button
            key={s}
            disabled={busy || review.status === s}
            onClick={() => handle(() => onStatusChange(review.id, s))}
            className={`text-xs px-2 py-1 rounded-full border transition-colors ${
              review.status === s
                ? 'border-accent text-accent bg-accent-soft cursor-default'
                : 'border-border-primary text-text-tertiary hover:border-accent hover:text-accent'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
};

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const addToast = useToast();

  const load = (p, status) => {
    setLoading(true);
    getAdminReviews(p, 20, status)
      .then((res) => {
        setReviews(res.data.content);
        setTotalPages(res.data.totalPages);
        setPage(p);
      })
      .catch(() => addToast('Не удалось загрузить отзывы', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(0, statusFilter); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilter = (s) => { setStatusFilter(s); load(0, s); };

  const handleStatusChange = async (reviewId, status) => {
    await updateReviewStatus(reviewId, status);
    setReviews((prev) => prev.map((r) => r.id === reviewId ? { ...r, status } : r));
    addToast('Статус обновлён', 'success');
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Удалить этот отзыв?')) return;
    await deleteReview(reviewId);
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    addToast('Отзыв удалён', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-xl font-bold text-text-primary">Отзывы пользователей</h1>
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
      ) : reviews.length === 0 ? (
        <div className="text-center py-16 text-text-secondary">Отзывов не найдено.</div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <ReviewRow
              key={r.id}
              review={r}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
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

export default AdminReviews;
