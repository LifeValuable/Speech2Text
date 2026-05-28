import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getTranscriptions, getProfile, deleteTask, renameTask, getTaskStatusAuth } from '../api';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle, Loader2, RefreshCw, Plus, Search, FileAudio, Trash2, CheckSquare,
} from 'lucide-react';
import { useToast } from '../components/Toast';

const POLL_INTERVAL_MS = 4000;
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import UploadModal from '../components/UploadModal';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import TaskCard, { SkeletonCard } from '../components/TaskCard';

const Dashboard = () => {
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
  const [selected, setSelected] = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const sentinelRef = useRef(null);
  const pollingRef = useRef(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const name = (t.displayName || t.originalFilename || '').toLowerCase();
      const matchesSearch = name.includes(searchQuery.toLowerCase().trim());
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
      if (!append) setError('Не удалось загрузить транскрипции.');
    }
  }, []);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await getProfile();
      setProfile(res.data);
    } catch {}
  }, []);

  useEffect(() => {
    document.title = 'Транскрипции — Transcriber Pro';
    return () => { document.title = 'Transcriber Pro — Речь в текст'; };
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchTasks(0), fetchProfile()]);
      setLoading(false);
    };
    load();
  }, [fetchTasks, fetchProfile]);

  // Poll status of PROCESSING tasks every POLL_INTERVAL_MS ms.
  // Stops automatically when no PROCESSING tasks remain.
  useEffect(() => {
    const processingIds = tasks
      .filter(t => {
        const s = (t.status || '').toUpperCase();
        return s === 'PROCESSING' || s === 'PENDING';
      })
      .map(t => t.id);

    if (processingIds.length === 0) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
      return;
    }

    if (pollingRef.current) return; // already polling

    pollingRef.current = setInterval(async () => {
      const updates = await Promise.allSettled(
        processingIds.map(id => getTaskStatusAuth(id).then(r => ({ id, data: r.data })))
      );
      setTasks(prev => {
        let changed = false;
        const next = prev.map(task => {
          const update = updates.find(u => u.status === 'fulfilled' && u.value.id === task.id);
          if (!update) return task;
          const serverData = update.value.data;
          const newStatus = (serverData.status || '').toUpperCase();
          if (newStatus === task.status?.toUpperCase()) return task;
          changed = true;
          if (newStatus === 'COMPLETED') {
            const name = task.displayName || serverData.originalFilename || task.originalFilename || 'Transcription';
            addToast(`"${name}" готова`, 'success');
          }
          return { ...task, ...serverData, status: newStatus };
        });
        return changed ? next : prev;
      });
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    };
  }, [tasks, addToast]);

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
      setSelected(prev => { const s = new Set(prev); s.delete(taskId); return s; });
      addToast('Транскрипция удалена', 'success');
    } catch {
      addToast('Не удалось удалить', 'error');
    }
    setDeletingId(null);
  };

  const handleRename = async (taskId, displayName) => {
    try {
      const res = await renameTask(taskId, displayName);
      setTasks(prev => prev.map(t => t.id === taskId
        ? { ...t, displayName: res.data.displayName || null }
        : t
      ));
    } catch {
      addToast('Не удалось переименовать', 'error');
    }
  };

  const handleSelect = (taskId) => {
    setSelected(prev => {
      const s = new Set(prev);
      if (s.has(taskId)) s.delete(taskId);
      else s.add(taskId);
      return s;
    });
  };

  const handleSelectAll = () => {
    if (selected.size === filteredTasks.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredTasks.map(t => t.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Удалить ${selected.size} транскрипцию(-ий)?`)) return;
    setBulkDeleting(true);
    const ids = [...selected];
    let failed = 0;
    for (const id of ids) {
      try {
        await deleteTask(id);
        setTasks(prev => prev.filter(t => t.id !== id));
        setSelected(prev => { const s = new Set(prev); s.delete(id); return s; });
      } catch {
        failed++;
      }
    }
    setBulkDeleting(false);
    if (failed > 0) addToast(`${failed} удалений завершились ошибкой`, 'error');
    else addToast(`Удалено ${ids.length} транскрипций`, 'success');
  };

  const monthlyUsed = profile?.monthlyMinutesUsed ?? 0;
  const monthlyLimit = profile?.monthlyMinutesLimit ?? 0;
  const hasLimit = monthlyLimit > 0;
  const usagePct = hasLimit ? Math.min((monthlyUsed / monthlyLimit) * 100, 100) : 0;
  const usageColor = usagePct >= 100 ? 'bg-error' : usagePct >= 80 ? 'bg-warning' : 'bg-accent';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Мои транскрипции — Transcriber Pro</title>
        <meta name="description" content="Просматривайте и управляйте всеми вашими аудиотранскрипциями." />
      </Helmet>
      <Nav onUpload={() => setShowUploadModal(true)} />

      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">

        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Мои транскрипции</h1>
        </div>

        {hasLimit && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-bg-secondary rounded-xl border border-border-secondary p-4 mb-6"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-text-primary">Минут использовано в этом месяце</p>
              <span className={`text-sm font-bold tabular-nums ${usagePct >= 100 ? 'text-error' : usagePct >= 80 ? 'text-warning' : 'text-text-primary'}`}>
                {monthlyUsed} / {monthlyLimit} мин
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
                <>Лимит исчерпан. <Link to="/pricing" className="text-accent font-medium hover:underline">Улучшить →</Link></>
              ) : (
                <>Осталось {monthlyLimit - monthlyUsed} мин. <Link to="/pricing" className="text-accent font-medium hover:underline">Улучшить →</Link></>
              )}
            </p>
          </motion.div>
        )}

        {!loading && !error && tasks.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="flex-1">
              <Input
                icon={Search}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по имени файла"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-bg-secondary border border-border-primary rounded-xl px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="ALL">Все</option>
              <option value="COMPLETED">Завершено</option>
              <option value="PROCESSING">Обработка</option>
              <option value="FAILED">Ошибка</option>
            </select>
          </div>
        )}

        {!loading && !error && filteredTasks.length > 0 && (
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-1.5 text-xs font-medium text-text-tertiary hover:text-text-secondary transition-colors"
            >
              <CheckSquare size={14} />
              {selected.size === filteredTasks.length ? 'Снять всё' : 'Выбрать всё'}
            </button>
            {selected.size > 0 && (
              <Button
                size="sm"
                variant="danger"
                icon={Trash2}
                loading={bulkDeleting}
                onClick={handleBulkDelete}
              >
                Удалить {selected.size} выбранных
              </Button>
            )}
          </div>
        )}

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
              Повторить
            </Button>
          </div>
        )}

        {loading && (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && !error && tasks.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <div className="w-16 h-16 rounded-2xl bg-accent-soft flex items-center justify-center mx-auto mb-4">
              <FileAudio size={28} className="text-accent" />
            </div>
            <h2 className="text-lg font-semibold text-text-primary mb-1">Нет транскрипций</h2>
            <p className="text-sm text-text-secondary mb-4">Загрузите первый аудиофайл, чтобы начать.</p>
            <Button onClick={() => setShowUploadModal(true)} icon={Plus}>
              Загрузить файл
            </Button>
          </motion.div>
        )}

        {!loading && !error && tasks.length > 0 && filteredTasks.length === 0 && (
          <div className="text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-bg-tertiary flex items-center justify-center mx-auto mb-3">
              <Search size={24} className="text-text-tertiary" />
            </div>
            <h2 className="text-base font-semibold text-text-primary mb-1">Нет результатов</h2>
            <p className="text-sm text-text-secondary">
              Транскрипции не соответствуют запросу или фильтру.
            </p>
          </div>
        )}

        {!loading && !error && filteredTasks.length > 0 && (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  deletingId={deletingId}
                  onDelete={handleDelete}
                  onRename={handleRename}
                  selected={selected.has(task.id)}
                  onSelect={handleSelect}
                />
              ))}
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
        onSuccess={(taskId, filename) => {
          setShowUploadModal(false);
          addToast('Файл загружен — транскрипция выполняется', 'success');
          setTasks(prev => [{
            id: taskId,
            status: 'PROCESSING',
            progress: 0,
            displayName: null,
            originalFilename: filename || 'Обработка…',
            createdAt: new Date().toISOString(),
          }, ...prev]);
        }}
      />
    </div>
  );
};

export default Dashboard;
