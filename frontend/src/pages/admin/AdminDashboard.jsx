import { useState, useEffect } from 'react';
import { Loader2, Timer, TrendingDown, Zap, CreditCard, Activity, BarChart2, Gauge, Users, FileAudio, CheckCircle, XCircle, Clock, UserPlus, TrendingUp } from 'lucide-react';
import { getAdminMetrics, getAdminDailyStats, getAdminTopUsers, getAdminNearLimit } from '../../api';
import MetricCard from '../../components/admin/MetricCard';
import TrendsSection from '../../components/admin/TrendsSection';
import TopUsersTable from '../../components/admin/TopUsersTable';
import NearLimitTable from '../../components/admin/NearLimitTable';

const fmtMs = (ms) => {
  if (!ms && ms !== 0) return '—';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}с`;
  return `${Math.floor(s / 60)}м ${s % 60}с`;
};

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [daily, setDaily] = useState(null);
  const [topUsers, setTopUsers] = useState(null);
  const [nearLimit, setNearLimit] = useState(null);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    Promise.all([getAdminMetrics(), getAdminTopUsers(10), getAdminNearLimit()])
      .then(([m, top, near]) => {
        setMetrics(m.data);
        setTopUsers(top.data);
        setNearLimit(near.data);
      })
      .catch(() => setError('Не удалось загрузить метрики'));
  }, []);

  useEffect(() => {
    getAdminDailyStats(days)
      .then((res) => {
        const { labels, registrations, tasks, failed } = res.data;
        setDaily(labels.map((d, i) => ({
          date: d.slice(5),
          Registrations: registrations[i],
          Tasks: tasks[i],
          Failed: failed[i],
        })));
      })
      .catch(() => {});
  }, [days]);

  const loading = !metrics && !error;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-text-primary">Панель управления</h1>

      {error && <div className="bg-error-soft text-error rounded-xl p-4 text-sm">{error}</div>}

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      )}

      {metrics && (
        <>
          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Использование</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="Всего пользователей"  value={metrics.totalUsers}           icon={Users}      />
              <MetricCard delay={0.04} label="Всего задач"          value={metrics.totalTasks}           icon={FileAudio}  />
              <MetricCard delay={0.08} label="Аудио, мин"           value={metrics.totalDurationMinutes} icon={Timer}      />
              <MetricCard delay={0.12} label="Задач сегодня"        value={metrics.tasksToday}           icon={Activity}   />
              <MetricCard delay={0.16} label="Новых сегодня"        value={metrics.newUsersToday}        icon={UserPlus}   />
              <MetricCard delay={0.20} label="DAU"                  value={metrics.activeUsersToday}     icon={Zap}        sub="Активны сегодня" />
              <MetricCard delay={0.24} label="MAU"                  value={metrics.activeUsersMonth}     icon={TrendingUp} sub="Активны 30 дней" />
              <MetricCard delay={0.28} label="В обработке"          value={metrics.processingTasks}      icon={Clock}      color="text-warning" />
            </div>
          </section>

          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Качество и производительность</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="Завершено"       value={metrics.completedTasks}                    icon={CheckCircle}  color="text-success" />
              <MetricCard delay={0.04} label="Ошибок"          value={metrics.failedTasks}                       icon={XCircle}      color="text-error" />
              <MetricCard delay={0.08} label="% ошибок"        value={`${metrics.errorRate}%`}                   icon={TrendingDown} color="text-error" sub="от завершённых" />
              <MetricCard delay={0.12} label="Ср. обработка"   value={fmtMs(metrics.avgProcessingSeconds)}  icon={Gauge}        sub="на задачу" />
              <MetricCard delay={0.16} label="P50 обработка"   value={fmtMs(metrics.p50ProcessingSeconds)}  icon={Gauge}        sub="медиана" />
              <MetricCard delay={0.20} label="P95 обработка"   value={fmtMs(metrics.p95ProcessingSeconds)}  icon={Gauge}        sub="95-й перцентиль" />
            </div>
          </section>

          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Бизнес</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="FREE пользователей"  value={metrics.freeUsers}                       icon={Users}     />
              <MetricCard delay={0.04} label="PRO пользователей"   value={metrics.proUsers}                        icon={Users}     color="text-success" />
              <MetricCard delay={0.08} label="Конверсия"            value={`${metrics.conversionRate}%`}             icon={BarChart2} color="text-success" sub="FREE → PRO" />
              <MetricCard delay={0.12} label="MRR (заглушка)"      value={`${metrics.mrr}₽`}                       icon={CreditCard} color="text-success" sub="без реального биллинга" />
            </div>
          </section>

          <TrendsSection daily={daily} days={days} onDaysChange={setDays} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TopUsersTable topUsers={topUsers} />
            <NearLimitTable nearLimit={nearLimit} />
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
