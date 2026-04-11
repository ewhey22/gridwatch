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
import { fmtFull, windowBounds, ticksEvery4h, tickFmt } from "@/lib/chart-utils";

interface WindPoint {
  startTime: string;
  windMW: number;
}

interface WindData {
  actual: WindPoint[];
  forecast: WindPoint[];
}

// Wind level label + colour
function windLevel(mw: number): { label: string; colour: string } {
  if (mw >= 6000) return { label: "Very High", colour: "#22d3ee" };
  if (mw >= 4000) return { label: "High", colour: "#34d399" };
  if (mw >= 2000) return { label: "Moderate", colour: "#facc15" };
  return { label: "Low", colour: "#f97316" };
}


export default function WindForecast({ data }: { data: WindData | null }) {
  if (!data?.actual?.length && !data?.forecast?.length) {
    return (
      <Card title="Wind Generation Forecast">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const now = new Date();
  const nowTs = now.getTime();
  const { from: windowFrom, to: windowTo } = windowBounds();

  const map = new Map<string, { ts: number; label: string; actualMW?: number; forecastMW?: number }>();

  for (const point of data.actual ?? []) {
    map.set(point.startTime, {
      ts: new Date(point.startTime).getTime(),
      label: fmtFull(point.startTime),
      actualMW: point.windMW,
    });
  }

  for (const point of data.forecast ?? []) {
    const existing = map.get(point.startTime);
    map.set(point.startTime, {
      ...(existing ?? {
        ts: new Date(point.startTime).getTime(),
        label: fmtFull(point.startTime),
      }),
      forecastMW: point.windMW,
    });
  }

  const chartData = [...map.values()]
    .sort((a, b) => a.ts - b.ts)
    .filter((point) => point.ts >= windowFrom && point.ts <= windowTo)
    .map((point) => ({
      ...point,
      displayMW: point.actualMW ?? point.forecastMW ?? 0,
      source: point.actualMW != null && point.ts <= nowTs ? "Actual" : "Forecast",
    }));

  // Nearest point to now
  const currentPoint = chartData
    .filter((point) => point.ts <= nowTs)
    .at(-1) ?? chartData[0];

  const peakPoint = chartData.reduce((max, point) => point.displayMW > max.displayMW ? point : max, chartData[0]);
  const troughPoint = chartData.reduce((min, point) => point.displayMW < min.displayMW ? point : min, chartData[0]);

  const { label: levelLabel, colour: levelColour } = windLevel(currentPoint.displayMW);

  const tickTs = ticksEvery4h(windowFrom, windowTo);

  // Day boundary at tomorrow midnight
  const midnightTs = [windowFrom + 24 * 60 * 60 * 1000];

  return (
    <Card title="Wind Generation Forecast">
      {/* Headlines */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <p className="text-zinc-500 text-xs">Now</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: levelColour }}>
            {currentPoint.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-xs mt-0.5" style={{ color: levelColour }}>{levelLabel}</p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Peak</p>
          <p className="text-2xl font-bold tabular-nums text-emerald-400">
            {peakPoint.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-zinc-500 text-xs">{fmtFull(new Date(peakPoint.ts).toISOString())}</p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Trough</p>
          <p className="text-2xl font-bold tabular-nums text-orange-400">
            {troughPoint.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-zinc-500 text-xs">{fmtFull(new Date(troughPoint.ts).toISOString())}</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="ts"
            type="number"
            scale="time"
            domain={[windowFrom, windowTo]}
            ticks={tickTs}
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
            domain={[0, "auto"]}
          />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelFormatter={(ts) => fmtFull(new Date(ts).toISOString())}
            labelStyle={{ color: "#a1a1aa", fontSize: 11 }}
            itemStyle={{ color: "#22d3ee" }}
            formatter={(value, _name, item) => [`${Number(value).toLocaleString()} MW`, item.payload.source]}
          />
          {/* Day boundary lines */}
          {midnightTs.map((ts) => (
            <ReferenceLine key={ts} x={ts} stroke="#3f3f46" strokeDasharray="4 4" />
          ))}
          {/* Now marker */}
          <ReferenceLine x={nowTs} stroke="#52525b" strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="displayMW"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#windGrad)"
            dot={false}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>

      <p className="text-zinc-600 text-xs mt-2">
        Source: Elexon FUELHH actuals + Elexon WINDFOR forecast · Half-hourly resolution
      </p>
    </Card>
  );
}
