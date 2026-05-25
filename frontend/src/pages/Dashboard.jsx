import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getTranscriptions, getProfile, deleteTask } from '../api';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileAudio, AlertCircle, Trash2, ExternalLink,
  Loader2, RefreshCw, Plus, Search,
} from 'lucide-react';
import { useToast } from '../components/Toast';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import UploadModal from '../components/UploadModal';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';

/* ─── helpers ─────────────────────────────────────── */
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (sec) => {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m === 0 ? `${s}s` : `${m}min ${s}s`;
};

const truncate = (str, max = 42) =>
  str.length > max ? str.slice(0, max) + '…' : str;

const statusVariant = (status) => {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') return { variant: 'success', label: 'Done' };
  if (s === 'PROCESSING') return { variant: 'warning', label: 'Processing' };
  return { variant: 'error', label: 'Error' };
};

/* ─── Skeleton card ───────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-bg-secondary rounded-xl border border-border-secondary p-5 animate-pulse">
    <div className="flex items-start justify-between mb-3">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-bg-tertiary rounded-lg" />
        <div className="space-y-1.5">
          <div className="h-4 w-40 bg-bg-tertiary rounded" />
          <div className="h-3 w-24 bg-bg-tertiary rounded" />
        </div>
      </div>
      <div className="h-5 w-16 bg-bg-tertiary rounded-full" />
    </div>
    <div className="flex gap-2">
      <div className="h-8 w-16 bg-bg-tertiary rounded-lg" />
      <div className="h-8 w-16 bg-bg-tertiary rounded-lg" />
    </div>
  </div>
);

/* ─── Main component ───────────────────────────────── */
const Dashboard = () => {
  const navigate = useNavigate();
  const addToast = useToast();
  const [tasks, setTasks] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const sentinelRef = useRef(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch = (t.originalFilename || '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase().trim());
      const status = (t.status || '').toUpperCase();
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'COMPLETED' && status === 'COMPLETED') ||
        (statusFilter === 'PROCESSING' && status === 'PROCESSING') ||
        (statusFilter === 'FAILED' && status !== 'COMPLETED' && status !== 'PROCESSING');
      return matchesSearch && matchesStatus;
    });
  }, [tasks, searchQuery, statusFilter]);

  const fetchTasks = useCallback(async (pageNum = 0, append = false) => {
    try {
      const res = await getTranscriptions(pageNum, 20);
      const list = res.data?.content ?? res.data ?? [];
      if (append) setTasks(prev => [...prev, ...list]);
      else setTasks(list);
      setHasMore(list.length === 20);
    } catch {
      if (!append) setError('Failed to load transcriptions.');
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await getProfile();
      setProfile(res.data);
    } catch {
      // профиль не критичен
    }
  }, []);

  useEffect(() => {
    document.title = 'Transcriber — My transcriptions';
    return () => { document.title = 'Transcriber Pro — Speech to Text'; };
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchTasks(0), fetchProfile()]);
      setLoading(false);
    };
    load();
  }, [fetchTasks, fetchProfile]);

  useEffect(() => {
    if (!hasMore || loadingMore || loading) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoadingMore(true);
          const next = page + 1;
          fetchTasks(next, true).then(() => {
            setPage(next);
            setLoadingMore(false);
          });
        }
      },
      { threshold: 0.1 }
    );
    const el = sentinelRef.current;
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, page, fetchTasks]);

  const handleDelete = async (taskId) => {
    setDeletingId(taskId);
    try {
      await deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      addToast('Transcription deleted', 'success');
    } catch {
      addToast('Failed to delete', 'error');
    }
    setDeletingId(null);
  };

  const monthlyUsed = profile?.monthlyUsageCount ?? 0;
  const monthlyLimit = profile?.monthlyLimit ?? 5;
  const isFree = (profile?.plan || 'FREE') === 'FREE';
  const usagePct = Math.min((monthlyUsed / monthlyLimit) * 100, 100);
  const usageColor = usagePct >= 100 ? 'bg-error' : usagePct >= 80 ? 'bg-warning' : 'bg-accent';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>My transcriptions — Transcriber Pro</title>
        <meta name="description" content="View and manage all your audio transcriptions." />
      </Helmet>
      <Nav onUpload={() => setShowUploadModal(true)} />

      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">

        {/* ── HEADER ──────────────────────────────── */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">My transcriptions</h1>
        </div>

        {/* ── LIMIT TRACKER ────────────────────────── */}
        {isFree && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-bg-secondary rounded-xl border border-border-secondary p-4 mb-6"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-text-primary">Used this month</p>
              <span className={`text-sm font-bold tabular-nums ${usagePct >= 100 ? 'text-error' : usagePct >= 80 ? 'text-warning' : 'text-text-primary'}`}>
                {monthlyUsed} / {monthlyLimit}
              </span>
            </div>
            <div className="h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${usageColor}`}
                initial={{ width: 0 }}
                animate={{ width: `${usagePct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="text-xs text-text-tertiary mt-2">
              {usagePct >= 100 ? (
                <>Limit reached. <Link to="/pricing" className="text-accent font-medium hover:underline">Upgrade →</Link></>
              ) : (
                <>{monthlyLimit - monthlyUsed} remaining. <Link to="/pricing" className="text-accent font-medium hover:underline">Upgrade →</Link></>
              )}
            </p>
          </motion.div>
        )}

        {/* ── SEARCH & FILTER ──────────────────────── */}
        {!loading && !error && tasks.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="flex-1">
              <Input
                icon={Search}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by filename"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-bg-secondary border border-border-primary rounded-xl px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="ALL">All</option>
              <option value="COMPLETED">Completed</option>
              <option value="PROCESSING">Processing</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
        )}

        {/* ── ERROR ────────────────────────────────── */}
        {error && (
          <div className="bg-error-soft rounded-xl border border-error/20 p-6 text-center mb-6">
            <AlertCircle size={24} className="text-error mx-auto mb-2" />
            <p className="text-error text-sm mb-3">{error}</p>
            <Button
              variant="danger"
              size="sm"
              icon={RefreshCw}
              onClick={() => {
                setError(null);
                setLoading(true);
                fetchTasks(0).finally(() => setLoading(false));
              }}
            >
              Retry
            </Button>
          </div>
        )}

        {/* ── LOADING ──────────────────────────────── */}
        {loading && (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* ── EMPTY ────────────────────────────────── */}
        {!loading && !error && tasks.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-16 h-16 rounded-2xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
              <FileAudio size={28} className="text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-text-primary mb-1">No transcriptions yet</h2>
            <p className="text-sm text-text-secondary mb-4">Upload your first audio file to get started.</p>
            <Button onClick={() => setShowUploadModal(true)} icon={Plus}>
              Upload first file
            </Button>
          </motion.div>
        )}

        {/* ── NO RESULTS (filtered) ────────────────── */}
        {!loading && !error && tasks.length > 0 && filteredTasks.length === 0 && (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-bg-tertiary flex items-center justify-center mx-auto mb-3">
              <Search size={24} className="text-text-tertiary" />
            </div>
            <h2 className="text-base font-semibold text-text-primary mb-1">No results</h2>
            <p className="text-sm text-text-secondary">
              No transcriptions match your search or filter.
            </p>
          </div>
        )}

        {/* ─── TASKS LIST ──────────────────────────── */}
        {!loading && !error && filteredTasks.length > 0 && (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredTasks.map((task) => {
                const { variant, label } = statusVariant(task.status);
                const isProcessing = (task.status || '').toUpperCase() === 'PROCESSING';
                const isCompleted = (task.status || '').toUpperCase() === 'COMPLETED';
                const isDeleting = deletingId === task.id;

                return (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <Card className="flex items-start justify-between gap-4">
                      {/* Left: icon + info */}
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
                          <FileAudio size={17} className="text-accent" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-text-primary text-sm truncate" title={task.originalFilename}>
                            {truncate(task.originalFilename || 'Unknown file')}
                          </p>
                          <p className="text-xs text-text-tertiary mt-0.5">
                            {formatDate(task.createdAt)}
                            {task.duration != null && <span> · {formatDuration(task.duration)}</span>}
                          </p>
                        </div>
                      </div>

                      {/* Right: badge + actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={variant} dot>
                          {isProcessing && <Loader2 size={10} className="animate-spin mr-1" />}
                          {label}
                        </Badge>
                        {isCompleted ? (
                          <Button
                            size="sm"
                            icon={ExternalLink}
                            onClick={() => navigate(`/editor/${task.id}`)}
                          >
                            Open
                          </Button>
                        ) : (
                          <Button size="sm" variant="secondary" icon={ExternalLink} disabled>
                            Open
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={Trash2}
                          loading={isDeleting}
                          disabled={isDeleting}
                          onClick={() => handleDelete(task.id)}
                          className="text-text-tertiary hover:text-error hover:bg-error-soft"
                          aria-label="Delete"
                        />
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <div ref={sentinelRef} className="flex justify-center py-6">
              {loadingMore && (
                <Loader2 size={20} className="animate-spin text-text-tertiary" />
              )}
            </div>
          </div>
        )}
      </div>

      <Footer />

      <UploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={(taskId) => {
          setShowUploadModal(false);
          navigate(`/editor/${taskId}`);
        }}
      />
    </div>
  );
};

export default Dashboard;
