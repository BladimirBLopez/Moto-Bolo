'use client';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { money } from '../lib/format';

const tickColor = 'var(--muted)';
const gridColor = 'var(--line)';
const moneyTick = value => {
  const amount = Number(value) || 0;
  return amount >= 1000 ? `Bs ${(amount / 1000).toLocaleString('es-BO', { maximumFractionDigits: 1 })}k` : `Bs ${amount}`;
};

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="report-chart-tooltip">
    <b>{label}</b>
    {payload.map(item => <div className="report-chart-tooltip-row" key={item.dataKey}>
      <i style={{ background: item.color || item.stroke }}/>
      <span>{item.name}</span>
      <strong>{money(item.value)}</strong>
    </div>)}
  </div>;
}

const sharedAxis = {
  axisLine: false,
  tickLine: false,
  tick: { fill: tickColor, fontSize: 10 },
};

export function RevenueChart({ data }) {
  return <div className="report-chart-plot" role="img" aria-label="Gráfica de ventas netas por día">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 2 }}>
        <defs>
          <linearGradient id="reportRevenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0c987b" stopOpacity={0.24}/>
            <stop offset="95%" stopColor="#0c987b" stopOpacity={0.015}/>
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 5"/>
        <XAxis dataKey="label" {...sharedAxis} minTickGap={16} tickMargin={10}/>
        <YAxis {...sharedAxis} width={58} tickFormatter={moneyTick} tickMargin={7} />
        <Tooltip content={<ChartTooltip/>} cursor={{ stroke: gridColor, strokeDasharray: '4 4' }}/>
        <Area
          type="monotone"
          dataKey="sales"
          name="Ventas netas"
          stroke="#0c987b"
          strokeWidth={2.5}
          fill="url(#reportRevenueFill)"
          activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)' }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}

export function ProfitChart({ data }) {
  return <div className="report-chart-plot" role="img" aria-label="Gráfica de utilidad neta por día">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 2 }}>
        <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 5"/>
        <XAxis dataKey="label" {...sharedAxis} minTickGap={16} tickMargin={10}/>
        <YAxis {...sharedAxis} width={58} tickFormatter={moneyTick} tickMargin={7}/>
        <ReferenceLine y={0} stroke={tickColor} strokeOpacity={0.45}/>
        <Tooltip content={<ChartTooltip/>} cursor={{ fill: 'var(--accent-soft)', fillOpacity: 0.55 }}/>
        <Bar dataKey="net" name="Utilidad neta" fill="#d39b36" radius={[5, 5, 0, 0]} maxBarSize={34} isAnimationActive={false}/>
      </BarChart>
    </ResponsiveContainer>
  </div>;
}
