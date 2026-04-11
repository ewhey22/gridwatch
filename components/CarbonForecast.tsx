"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import Card from "@/components/Card";

interface ForecastData {
  data: Array<{
    from: string;
    to: string;
    intensity: { forecast: number; actual: number | null; index: string };
  }>;
}

export default function CarbonForecast({ data }: { data: ForecastData | null }) {
  if (!data?.data?.length) {
    return <Card title="48h Carbon Forecast"><p className="text-zinc-500 text-sm">No data</p></Card>;
  }

  const now = new Date();

  const chartData = data.data.map((d, i) => {
    const date = new Date(d.from);
    return {
      idx: i,
      label: date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      isMidnight: date.getHours() === 0 && date.getMinutes() === 0,
      dayLabel: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      shortTime: date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      ts: date.getTime(),
      value: d.intensity.actual ?? d.intensity.forecast,
    };
  });

  // Show a tick every 16 slots (8 h) — sparse enough to never collide even on narrow cards
  const tickIndices = chartData
    .filter((_, i) => i % 16 === 0)
    .map((d) => d.idx);

  const tickFormatter = (idx: number) => {
    const entry = chartData[idx];
    if (!entry) return "";
    // If this slot is midnight (or within 30 min of it), show the day name instead of time
    return entry.isMidnight ? entry.dayLabel : entry.shortTime;
  };

  // Find the index closest to now for the reference line
  const nowIdx = chartData.reduce((best, d) =>
    Math.abs(d.ts - now.getTime()) < Math.abs(chartData[best].ts - now.getTime()) ? d.idx : best, 0
  );

  const min = Math.min(...chartData.map((d) => d.value));
  const minEntry = chartData.find((d) => d.value === min);

  return (
    <Card title="48h Carbon Forecast">
      {minEntry && (
        <p className="text-zinc-400 text-xs mb-3">
          Best window:{" "}
          <span className="text-emerald-400 font-medium">{minEntry.label}</span>
          {" "}({min} g CO₂/kWh)
        </p>
      )}
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="intensityGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="idx"
            type="number"
            domain={[0, chartData.length - 1]}
            ticks={tickIndices}
            tickFormatter={tickFormatter}
            tick={{ fill: "#71717a", fontSize: 10 }}
            tickLine={false}
            interval={0}
            angle={-40}
            textAnchor="end"
            height={40}
          />
          <YAxis tick={{ fill: "#71717a", fontSize: 10 }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ""}
            labelStyle={{ color: "#a1a1aa", fontSize: 11 }}
            itemStyle={{ color: "#e4e4e7" }}
            formatter={(value) => [`${value} g CO₂/kWh`, "Intensity"]}
          />
          <ReferenceLine
            x={nowIdx}
            stroke="#52525b"
            strokeDasharray="4 4"
            label={{ value: "now", fill: "#71717a", fontSize: 10, position: "insideTopRight" }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#intensityGrad)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

