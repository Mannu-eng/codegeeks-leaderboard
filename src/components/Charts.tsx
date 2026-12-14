"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Categorical order validated for dark surfaces (blue, orange, aqua, yellow, magenta) — assigned per entity, never cycled.
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
const AXIS = "#6b6b75", GRID = "rgba(255,255,255,0.06)";

const tick = { fill: AXIS, fontSize: 11, fontFamily: "var(--font-mono, 'JetBrains Mono Variable', monospace)" };

function Tip({ active, payload, label, unit }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-edge bg-[#101014]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label != null && <p className="mb-1 font-display text-[13px] font-semibold uppercase tracking-wider text-zinc-300">{label}</p>}
      {payload.map((p: any) => (
        <p key={p.dataKey ?? p.name} className="flex items-center gap-2 text-zinc-400">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color ?? p.payload?.fill }} />
          <span>{p.name}</span>
          <span className="num ml-auto pl-4 font-semibold text-white">{p.value}{unit ? ` ${unit}` : ""}</span>
        </p>
      ))}
    </div>
  );
}
const cursor = { stroke: "rgba(255,255,255,0.18)", strokeWidth: 1 };

export function Empty({ text = "Not enough data yet" }: { text?: string }) {
  return <div className="grid h-full min-h-[200px] place-items-center text-sm text-zinc-600">{text}</div>;
}

export interface Series { key: string; name: string; color?: string }

export function TrendChart({ data, series, kind = "area", height = 260, xKey = "label" }: { data: any[]; series: Series[]; kind?: "area" | "line"; height?: number; xKey?: string }) {
  const Chart: any = kind === "area" ? AreaChart : LineChart;
  return (
    <div style={{ height }} role="img" aria-label={`${series.map((s) => s.name).join(", ")} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? SERIES[i]} stopOpacity={0.28} /><stop offset="100%" stopColor={s.color ?? SERIES[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} tick={tick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip content={<Tip />} cursor={cursor} />
          {series.length > 1 && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: "#9c9c9c", paddingTop: 8 }} />}
          {series.map((s, i) =>
            kind === "area" ? (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? SERIES[i]} strokeWidth={2} fill={`url(#g-${s.key})`} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#141418" }} />
            ) : (
              <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#141418" }} />
            )
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}

export function RankChart({ data, maxRank }: { data: { label: string; rank: number | null }[]; maxRank: number }) {
  if (!data.some((d) => d.rank != null)) return <Empty text="No ranking history yet" />;
  return (
    <div className="h-[220px]" role="img" aria-label="Leaderboard position over the last 14 days">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis reversed domain={[1, Math.max(2, maxRank)]} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip />} cursor={cursor} formatter={(v: any) => `P${v}`} />
          <Line type="stepAfter" dataKey="rank" name="Position" stroke={SERIES[0]} strokeWidth={2.5} dot={{ r: 3, fill: SERIES[0], stroke: "#141418", strokeWidth: 2 }} activeDot={{ r: 5 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompareBars({ data, valueKey, name, color = SERIES[0] }: { data: { name: string; [k: string]: any }[]; valueKey: string; name: string; color?: string }) {
  if (!data.length) return <Empty />;
  const h = Math.max(220, data.length * 34 + 30);
  return (
    <div style={{ height: h }} role="img" aria-label={`${name} by community partner`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={8}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ ...tick, fill: "#a1a1aa", fontFamily: "inherit" }} tickLine={false} axisLine={false} />
          <Tooltip content={<Tip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
          <Bar dataKey={valueKey} name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Donut({ data }: { data: { name: string; value: number }[] }) {
  const rows = data.filter((d) => d.value > 0);
  if (!rows.length) return <Empty />;
  const total = rows.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-5" role="img" aria-label="Points distribution by source">
      <div className="relative h-[200px] w-[200px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2} stroke="#141418" strokeWidth={2}>
              {rows.map((_, i) => <Cell key={i} fill={SERIES[i % SERIES.length]} />)}
            </Pie>
            <Tooltip content={<Tip unit="pts" />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div><p className="num text-2xl font-semibold text-white">{total}</p><p className="eyebrow !text-[10px]">total pts</p></div>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {rows.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[i % SERIES.length] }} />
            <span className="text-zinc-300">{d.name}</span>
            <span className="num ml-auto whitespace-nowrap text-zinc-400">{d.value} <span className="text-zinc-600">· {Math.round((d.value / total) * 100)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
