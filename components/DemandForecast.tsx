"use client";

import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import Card from "@/components/Card";
import { fmtFull, windowBounds, ticksEvery4h, tickFmt } from "@/lib/chart-utils";

interface OutturnPoint {
  startTime: string;
  initialDemandOutturn: number;
}

interface ForecastPoint {
  startTime: string;
  nationalDemand: number;
}

interface DemandData {
  outturn: OutturnPoint[];
  forecast: ForecastPoint[];
}


export default function DemandForecast({ data }: { data: DemandData | null }) {
  if (!data?.outturn?.length && !data?.forecast?.length) {
    return <Card title="Demand Forecast"><p className="text-zinc-500 text-sm">No data</p></Card>;
  }

  const now = new Date();
  const { from: windowFrom, to: windowTo } = windowBounds();

  // Build a unified timeline keyed by startTime
  const map = new Map<string, { label: string; ts: number; actual?: number; forecast?: number }>();

  for (const d of data.outturn ?? []) {
    map.set(d.startTime, {
      label: fmtFull(d.startTime),
      ts: new Date(d.startTime).getTime(),
      actual: Math.round(d.initialDemandOutturn),
    });
  }

  for (const d of data.forecast ?? []) {
    const key = d.startTime;
    const existing = map.get(key);
    map.set(key, {
      ...(existing ?? { label: fmtFull(key), ts: new Date(key).getTime() }),
      forecast: Math.round(d.nationalDemand),
    });
  }

  const chartData = [...map.values()]
    .sort((a, b) => a.ts - b.ts)
    .filter((d) => d.ts >= windowFrom && d.ts <= windowTo);

  const ticks = ticksEvery4h(windowFrom, windowTo);
  const nowTs = now.getTime();
  const currentPoint = chartData.reduce((best, d) =>
    Math.abs(d.ts - nowTs) < Math.abs(best.ts - nowTs) ? d : best
  );

  const currentDemand = currentPoint.actual ?? currentPoint.forecast;
  const peakForecast = chartData.reduce((max, d) =>
    (d.forecast ?? 0) > (max.forecast ?? 0) ? d : max, chartData[0]
  );

  return (
    <Card title="Demand Forecast">
      <div className="flex gap-6 mb-4">
        <div>
          <p className="text-zinc-500 text-xs">Now</p>
          <p className="text-2xl font-bold tabular-nums text-zinc-100">
            {currentDemand?.toLocaleString()} <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Forecast peak</p>
          <p className="text-2xl font-bold tabular-nums text-orange-400">
            {peakForecast.forecast?.toLocaleString()} <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-zinc-500 text-xs">{peakForecast.label}</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="ts"
            type="number"
            scale="time"
            domain={[windowFrom, windowTo]}
            ticks={ticks}
            tickFormatter={tickFmt}
            tick={{ fill: "#71717a", fontSize: 10 }}
            tickLine={false}
            interval={0}
            angle={-35}
            textAnchor="end"
            height={44}
          />
          <YAxis
            tick={{ fill: "#71717a", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}GW`}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelFormatter={(ts) => fmtFull(new Date(ts).toISOString())}
            labelStyle={{ color: "#a1a1aa", fontSize: 11 }}
            itemStyle={{ color: "#e4e4e7" }}
            formatter={(value, name) => [
              `${Number(value).toLocaleString()} MW`,
              name === "actual" ? "Actual" : "Forecast",
            ]}
          />
          <Legend
            formatter={(value) => (
              <span style={{ color: "#a1a1aa", fontSize: 11 }}>
                {value === "actual" ? "Actual" : "Forecast"}
              </span>
            )}
          />
          <ReferenceLine x={nowTs} stroke="#52525b" strokeDasharray="4 4" />
          {/* Forecast area behind actual line */}
          <Area
            type="monotone"
            dataKey="forecast"
            stroke="#6366f1"
            strokeWidth={1.5}
            fill="url(#forecastGrad)"
            dot={false}
            connectNulls
          />
          {/* Actual demand as a solid line */}
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#22d3ee"
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="text-zinc-600 text-xs mt-2">Source: Elexon BMRS · INDO outturn + NDF day-ahead forecast</p>
    </Card>
  );
}
