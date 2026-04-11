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

interface SolarPoint {
  startTime: string;
  solarMW: number;
}

interface SolarData {
  capacityMW: number;
  actual: SolarPoint[];
  forecast: SolarPoint[];
}


function solarLevel(utilisationPct: number): { label: string; colour: string } {
  if (utilisationPct >= 60) return { label: "Strong", colour: "#facc15" };
  if (utilisationPct >= 35) return { label: "Good", colour: "#f59e0b" };
  if (utilisationPct >= 10) return { label: "Moderate", colour: "#fb923c" };
  return { label: "Low", colour: "#f97316" };
}

export default function SolarForecast({ data }: { data: SolarData | null }) {
  if (!data?.forecast?.length) {
    return (
      <Card title="Solar Generation Forecast">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const now = new Date();
  const nowTs = now.getTime();
  const { from: windowFrom, to: windowTo } = windowBounds();
  const capacityMW = data.capacityMW;

  const map = new Map<string, { ts: number; label: string; actualMW?: number; forecastMW?: number }>();

  for (const point of data.actual ?? []) {
    map.set(point.startTime, {
      ts: new Date(point.startTime).getTime(),
      label: fmtFull(point.startTime),
      actualMW: point.solarMW,
    });
  }

  for (const point of data.forecast ?? []) {
    const existing = map.get(point.startTime);
    map.set(point.startTime, {
      ...(existing ?? {
        ts: new Date(point.startTime).getTime(),
        label: fmtFull(point.startTime),
      }),
      forecastMW: point.solarMW,
    });
  }

  const chartData = [...map.values()]
    .sort((a, b) => a.ts - b.ts)
    .filter((point) => point.ts >= windowFrom && point.ts <= windowTo)
    .map((point) => ({
      ...point,
      capacityMW,
      displayMW: point.actualMW ?? point.forecastMW ?? 0,
      source: point.actualMW != null && point.ts <= nowTs ? "Actual" : "Forecast",
    }));

  if (!chartData.length) {
    return (
      <Card title="Solar Generation Forecast">
        <p className="text-zinc-500 text-sm">No data in current 48h window</p>
      </Card>
    );
  }

  const currentPoint = chartData
    .filter((point) => point.ts <= nowTs)
    .at(-1) ?? chartData[0];

  const peakPoint = chartData.reduce((max, point) => point.displayMW > max.displayMW ? point : max, chartData[0]);
  const tomorrowStart = windowFrom + 24 * 60 * 60 * 1000;
  const tomorrowPoints = chartData.filter((point) => point.ts >= tomorrowStart);
  const tomorrowPeak = tomorrowPoints.length
    ? tomorrowPoints.reduce((max, point) => point.displayMW > max.displayMW ? point : max, tomorrowPoints[0])
    : peakPoint;

  const currentUtilisation = capacityMW > 0
    ? (currentPoint.displayMW / capacityMW) * 100
    : 0;
  const peakUtilisation = capacityMW > 0
    ? (peakPoint.displayMW / capacityMW) * 100
    : 0;
  const { label: levelLabel, colour: levelColour } = solarLevel(currentUtilisation);

  const tickTs = ticksEvery4h(windowFrom, windowTo);
  const midnightTs = [windowFrom + 24 * 60 * 60 * 1000];

  return (
    <Card title="Solar Generation Forecast">
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <p className="text-zinc-500 text-xs">Now</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: levelColour }}>
            {currentPoint.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-xs mt-0.5" style={{ color: levelColour }}>
            {levelLabel} · {currentUtilisation.toFixed(0)}% of embedded capacity
          </p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Peak next 48h</p>
          <p className="text-2xl font-bold tabular-nums text-yellow-400">
            {peakPoint.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-zinc-500 text-xs">
            {fmtFull(new Date(peakPoint.ts).toISOString())} · {peakUtilisation.toFixed(0)}%
          </p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Tomorrow peak</p>
          <p className="text-2xl font-bold tabular-nums text-amber-400">
            {tomorrowPeak.displayMW.toLocaleString()}{" "}
            <span className="text-sm font-normal text-zinc-400">MW</span>
          </p>
          <p className="text-zinc-500 text-xs">{fmtFull(new Date(tomorrowPeak.ts).toISOString())}</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="solarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#facc15" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#facc15" stopOpacity={0} />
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
            itemStyle={{ color: "#facc15" }}
            formatter={(value, _name, item) => {
              const capacity = Number(item.payload.capacityMW);
              const utilisation = capacity > 0 ? (Number(value) / capacity) * 100 : 0;
              return [
                `${Number(value).toLocaleString()} MW · ${utilisation.toFixed(0)}%`,
                item.payload.source,
              ];
            }}
          />
          {midnightTs.map((ts) => (
            <ReferenceLine key={ts} x={ts} stroke="#3f3f46" strokeDasharray="4 4" />
          ))}
          <ReferenceLine x={nowTs} stroke="#52525b" strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="displayMW"
            stroke="#facc15"
            strokeWidth={2}
            fill="url(#solarGrad)"
            dot={false}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>

      <p className="text-zinc-600 text-xs mt-2">
        Source: PV_Live actuals + NESO embedded solar forecast · Half-hourly resolution
      </p>
    </Card>
  );
}
