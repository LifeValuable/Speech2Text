import { Loader2 } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import ChartCard from './ChartCard';

const ACCENT = 'var(--color-accent, #6366f1)';
const SUCCESS = 'var(--color-success, #22c55e)';
const ERROR = 'var(--color-error, #ef4444)';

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

const LineChartBase = ({ data, dataKey, color }) => (
  <ResponsiveContainer width="100%" height={160}>
    <LineChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-secondary, #e5e7eb)" />
      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
      <Tooltip content={<ChartTooltip />} />
      <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} />
    </LineChart>
  </ResponsiveContainer>
);

const TrendsSection = ({ daily, days, onDaysChange }) => (
  <section>
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-xs font-semibold text-text-tertiary uppercase tracking-widest">Trends</h2>
      <div className="flex gap-1">
        {[7, 14, 30].map((d) => (
          <button
            key={d}
            onClick={() => onDaysChange(d)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              days === d ? 'bg-accent text-white' : 'text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary'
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
          <LineChartBase data={daily} dataKey="Registrations" color={ACCENT} />
        </ChartCard>
        <ChartCard title="Tasks / day" delay={0.04}>
          <LineChartBase data={daily} dataKey="Tasks" color={SUCCESS} />
        </ChartCard>
        <ChartCard title="Failed tasks / day" delay={0.08}>
          <LineChartBase data={daily} dataKey="Failed" color={ERROR} />
        </ChartCard>
      </div>
    )}
  </section>
);

export default TrendsSection;
