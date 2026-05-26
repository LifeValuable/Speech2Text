import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Users, FileAudio, CheckCircle, XCircle, Clock, UserPlus,
  Timer, Loader2, TrendingUp, TrendingDown, Zap, CreditCard,
  Activity, AlertTriangle, BarChart2, Gauge,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { getAdminMetrics, getAdminDailyStats, getAdminTopUsers, getAdminNearLimit } from '../../api';

/* ─── Metric card ─────────────────────────────────────── */
const Card = ({ label, value, icon: Icon, color = 'text-accent', sub, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">{label}</span>
      <Icon size={16} className={color} />
    </div>
    <p className="text-2xl font-bold text-text-primary tabular-nums">{value ?? 0}</p>
    {sub && <p className="text-xs text-text-tertiary mt-1">{sub}</p>}
  </motion.div>
);

/* ─── Custom tooltip for recharts ────────────────────── */
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-bg-secondary border border-border-secondary rounded-xl px-3 py-2 text-xs shadow-lg">
      <p className="text-text-tertiary mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

/* ─── Chart section wrapper ───────────────────────────── */
const ChartCard = ({ title, children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
  >
    <h3 className="text-sm font-semibold text-text-primary mb-4">{title}</h3>
    {children}
  </motion.div>
);

const ACCENT = 'var(--color-accent, #6366f1)';
const SUCCESS = 'var(--color-success, #22c55e)';
const ERROR = 'var(--color-error, #ef4444)';

const fmtSeconds = (s) => {
  if (!s) return '—';
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
};

/* ─── Main component ──────────────────────────────────── */
const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [daily, setDaily] = useState(null);
  const [topUsers, setTopUsers] = useState(null);
  const [nearLimit, setNearLimit] = useState(null);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    Promise.all([
      getAdminMetrics(),
      getAdminTopUsers(10),
      getAdminNearLimit(),
    ])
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
        const shortLabel = (d) => d.slice(5); // MM-DD
        setDaily(labels.map((d, i) => ({
          date: shortLabel(d),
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
      </div>

      {error && (
        <div className="bg-error-soft text-error rounded-xl p-4 text-sm">{error}</div>
      )}

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 size={24} className="text-text-tertiary animate-spin" />
        </div>
      )}

      {metrics && (
        <>
          {/* ── Section: Usage ─────────────────────────── */}
          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Usage</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card delay={0.00} label="Total Users"      value={metrics.totalUsers}      icon={Users}      />
              <Card delay={0.04} label="Total Tasks"      value={metrics.totalTasks}      icon={FileAudio}  />
              <Card delay={0.08} label="Total Audio, min" value={metrics.totalDurationMinutes} icon={Timer} />
              <Card delay={0.12} label="Tasks Today"      value={metrics.tasksToday}      icon={Activity}   />
              <Card delay={0.16} label="New Users Today"  value={metrics.newUsersToday}   icon={UserPlus}   />
              <Card delay={0.20} label="DAU"              value={metrics.activeUsersToday} icon={Zap}       sub="Active today" />
              <Card delay={0.24} label="MAU"              value={metrics.activeUsersMonth} icon={TrendingUp} sub="Active last 30d" />
              <Card delay={0.28} label="Processing Now"   value={metrics.processingTasks} icon={Clock}      color="text-warning" />
            </div>
          </section>

          {/* ── Section: Quality ───────────────────────── */}
          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Quality & Performance</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card delay={0.00} label="Completed"        value={metrics.completedTasks}  icon={CheckCircle} color="text-success" />
              <Card delay={0.04} label="Failed"           value={metrics.failedTasks}     icon={XCircle}     color="text-error" />
              <Card delay={0.08} label="Error Rate"       value={`${metrics.errorRate}%`} icon={TrendingDown} color="text-error" sub="of all finished" />
              <Card delay={0.12} label="Avg Processing"   value={fmtSeconds(metrics.avgProcessingSeconds)} icon={Gauge} sub="per task" />
              <Card delay={0.16} label="P50 Processing"   value={fmtSeconds(metrics.p50ProcessingSeconds)} icon={Gauge} sub="median" />
              <Card delay={0.20} label="P95 Processing"   value={fmtSeconds(metrics.p95ProcessingSeconds)} icon={Gauge} sub="95th percentile" />
            </div>
          </section>

          {/* ── Section: Business ──────────────────────── */}
          <section>
            <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest mb-3">Business</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card delay={0.00} label="FREE Users"       value={metrics.freeUsers}       icon={Users}        />
              <Card delay={0.04} label="PRO Users"        value={metrics.proUsers}        icon={Users}        color="text-success" />
              <Card delay={0.08} label="Conversion Rate"  value={`${metrics.conversionRate}%`} icon={BarChart2} color="text-success" sub="FREE → PRO" />
              <Card delay={0.12} label="MRR (stub)"       value={`$${metrics.mrr}`}       icon={CreditCard}   color="text-success" sub="$9/user · no real billing" />
            </div>
          </section>

          {/* ── Section: Trends ────────────────────────── */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest">Trends</h2>
              <div className="flex gap-1">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDays(d)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      days === d
                        ? 'bg-accent text-white'
                        : 'text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>

            {!daily && (
              <div className="flex justify-center py-8">
                <Loader2 size={20} className="text-text-tertiary animate-spin" />
              </div>
            )}

            {daily && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <ChartCard title="Registrations / day" delay={0.00}>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={daily} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-secondary, #e5e7eb)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="Registrations" stroke={ACCENT} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Tasks / day" delay={0.04}>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={daily} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-secondary, #e5e7eb)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="Tasks" stroke={SUCCESS} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Failed tasks / day" delay={0.08}>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={daily} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-secondary, #e5e7eb)" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="Failed" stroke={ERROR} strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            )}
          </section>

          {/* ── Section: Tables ────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top users */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
            >
              <h3 className="text-sm font-semibold text-text-primary mb-4">Top Users This Month</h3>
              {!topUsers && <Loader2 size={16} className="text-text-tertiary animate-spin" />}
              {topUsers && topUsers.length === 0 && (
                <p className="text-sm text-text-tertiary">No activity yet this month.</p>
              )}
              {topUsers && topUsers.length > 0 && (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-text-tertiary">
                      <th className="text-left pb-2 font-medium">#</th>
                      <th className="text-left pb-2 font-medium">Email</th>
                      <th className="text-right pb-2 font-medium">Tasks</th>
                      <th className="text-right pb-2 font-medium">Min</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topUsers.map((u, i) => (
                      <tr key={u.userId} className="border-t border-border-secondary">
                        <td className="py-2 text-text-tertiary">{i + 1}</td>
                        <td className="py-2 text-text-primary truncate max-w-[160px]">{u.email}</td>
                        <td className="py-2 text-right tabular-nums text-text-primary">{u.taskCount}</td>
                        <td className="py-2 text-right tabular-nums text-text-tertiary">{u.totalDurationMinutes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </motion.div>

            {/* Near limit */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 }}
              className="bg-bg-secondary rounded-xl border border-border-secondary p-5"
            >
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-sm font-semibold text-text-primary">FREE Users Near Limit</h3>
                <AlertTriangle size={14} className="text-warning" />
              </div>
              {!nearLimit && <Loader2 size={16} className="text-text-tertiary animate-spin" />}
              {nearLimit && nearLimit.length === 0 && (
                <p className="text-sm text-text-tertiary">No users near limit this month.</p>
              )}
              {nearLimit && nearLimit.length > 0 && (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-text-tertiary">
                      <th className="text-left pb-2 font-medium">Email</th>
                      <th className="text-right pb-2 font-medium">Used / 5</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nearLimit.map((u) => (
                      <tr key={u.userId} className="border-t border-border-secondary">
                        <td className="py-2 text-text-primary truncate max-w-[220px]">{u.email}</td>
                        <td className="py-2 text-right">
                          <span className={`tabular-nums font-semibold ${u.monthlyCount >= 5 ? 'text-error' : 'text-warning'}`}>
                            {u.monthlyCount}
                          </span>
                          <span className="text-text-tertiary"> / 5</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </motion.div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
