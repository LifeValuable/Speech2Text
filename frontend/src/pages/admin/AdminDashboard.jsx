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
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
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
      .catch(() => setError('Failed to load metrics'));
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
      <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>

      {error && <div className="bg-error-soft text-error rounded-xl p-4 text-sm">{error}</div>}

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      )}

      {metrics && (
        <>
          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Usage</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="Total Users"       value={metrics.totalUsers}           icon={Users}      />
              <MetricCard delay={0.04} label="Total Tasks"       value={metrics.totalTasks}           icon={FileAudio}  />
              <MetricCard delay={0.08} label="Total Audio, min"  value={metrics.totalDurationMinutes} icon={Timer}      />
              <MetricCard delay={0.12} label="Tasks Today"       value={metrics.tasksToday}           icon={Activity}   />
              <MetricCard delay={0.16} label="New Users Today"   value={metrics.newUsersToday}        icon={UserPlus}   />
              <MetricCard delay={0.20} label="DAU"               value={metrics.activeUsersToday}     icon={Zap}        sub="Active today" />
              <MetricCard delay={0.24} label="MAU"               value={metrics.activeUsersMonth}     icon={TrendingUp} sub="Active last 30d" />
              <MetricCard delay={0.28} label="Processing Now"    value={metrics.processingTasks}      icon={Clock}      color="text-warning" />
            </div>
          </section>

          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Quality & Performance</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="Completed"       value={metrics.completedTasks}                    icon={CheckCircle}  color="text-success" />
              <MetricCard delay={0.04} label="Failed"          value={metrics.failedTasks}                       icon={XCircle}      color="text-error" />
              <MetricCard delay={0.08} label="Error Rate"      value={`${metrics.errorRate}%`}                   icon={TrendingDown} color="text-error" sub="of all finished" />
              <MetricCard delay={0.12} label="Avg Processing"  value={fmtMs(metrics.avgProcessingSeconds)}  icon={Gauge}        sub="per task" />
              <MetricCard delay={0.16} label="P50 Processing"  value={fmtMs(metrics.p50ProcessingSeconds)}  icon={Gauge}        sub="median" />
              <MetricCard delay={0.20} label="P95 Processing"  value={fmtMs(metrics.p95ProcessingSeconds)}  icon={Gauge}        sub="95th percentile" />
            </div>
          </section>

          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Business</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard delay={0.00} label="FREE Users"      value={metrics.freeUsers}                       icon={Users}     />
              <MetricCard delay={0.04} label="PRO Users"       value={metrics.proUsers}                        icon={Users}     color="text-success" />
              <MetricCard delay={0.08} label="Conversion Rate" value={`${metrics.conversionRate}%`}             icon={BarChart2} color="text-success" sub="FREE → PRO" />
              <MetricCard delay={0.12} label="MRR (stub)"      value={`$${metrics.mrr}`}                       icon={CreditCard} color="text-success" sub="$9/user · no real billing" />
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
