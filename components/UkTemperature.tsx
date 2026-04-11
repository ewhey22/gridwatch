"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "@/components/Card";
import { fmtFull, tickFmt, ticksEvery4h, windowBounds } from "@/lib/chart-utils";

interface TemperaturePoint {
  time: string;
  temperatureC: number;
}

interface UkTemperatureData {
  currentTemperatureC: number;
  hourly: TemperaturePoint[];
  sampleLocations: string[];
}

function tempColor(tempC: number) {
  if (tempC <= 4) return "text-cyan-400";
  if (tempC <= 8) return "text-sky-400";
  if (tempC <= 12) return "text-emerald-400";
  if (tempC <= 16) return "text-yellow-400";
  return "text-orange-400";
}

export default function UkTemperature({ data }: { data: UkTemperatureData | null }) {
  if (!data?.hourly?.length) {
    return (
      <Card title="UK Average Temperature">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const now = new Date();
  const nowTs = now.getTime();
  const { from: windowFrom, to: windowTo } = windowBounds();

  const chartData = data.hourly
    .map((point) => ({
      ts: new Date(`${point.time}Z`).getTime(),
      label: fmtFull(`${point.time}Z`),
      temperatureC: point.temperatureC,
    }))
    .filter((point) => point.ts >= windowFrom && point.ts <= windowTo);

  if (!chartData.length) {
    return (
      <Card title="UK Average Temperature">
        <p className="text-zinc-500 text-sm">No data in current 48h window</p>
      </Card>
    );
  }

  const currentPoint = chartData
    .filter((point) => point.ts <= nowTs)
    .at(-1) ?? chartData[0];
  const overnightWindowStart = new Date(now);
  overnightWindowStart.setHours(24, 0, 0, 0);
  const overnightWindowEnd = overnightWindowStart.getTime() + 8 * 60 * 60 * 1000;
  const overnightPoints = chartData.filter((point) => point.ts >= overnightWindowStart.getTime() && point.ts <= overnightWindowEnd);
  const overnightLow = overnightPoints.length
    ? overnightPoints.reduce((min, point) => point.temperatureC < min.temperatureC ? point : min, overnightPoints[0])
    : currentPoint;

  const tomorrowStart = windowFrom + 24 * 60 * 60 * 1000;
  const tomorrowEnd = tomorrowStart + 24 * 60 * 60 * 1000;
  const tomorrowPoints = chartData.filter((point) => point.ts >= tomorrowStart && point.ts < tomorrowEnd);
  const tomorrowHigh = tomorrowPoints.length
    ? tomorrowPoints.reduce((max, point) => point.temperatureC > max.temperatureC ? point : max, tomorrowPoints[0])
    : chartData.reduce((max, point) => point.temperatureC > max.temperatureC ? point : max, chartData[0]);

  const tempClass = tempColor(data.currentTemperatureC);
  const ticks = ticksEvery4h(windowFrom, windowTo);

  return (
    <Card title="UK Average Temperature">
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <p className="text-zinc-500 text-xs">Now</p>
          <p className={`text-2xl font-bold tabular-nums ${tempClass}`}>
            {data.currentTemperatureC.toFixed(1)}°C
          </p>
          <p className="text-zinc-500 text-xs">Mean of {data.sampleLocations.length} sample locations</p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Overnight low</p>
          <p className="text-2xl font-bold tabular-nums text-sky-400">
            {overnightLow.temperatureC.toFixed(1)}°C
          </p>
          <p className="text-zinc-500 text-xs">{overnightLow.label}</p>
        </div>
        <div>
          <p className="text-zinc-500 text-xs">Tomorrow high</p>
          <p className="text-2xl font-bold tabular-nums text-orange-400">
            {tomorrowHigh.temperatureC.toFixed(1)}°C
          </p>
          <p className="text-zinc-500 text-xs">{tomorrowHigh.label}</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="ukTempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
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
            unit="°C"
          />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelFormatter={(ts) => fmtFull(new Date(ts).toISOString())}
            labelStyle={{ color: "#a1a1aa", fontSize: 11 }}
            itemStyle={{ color: "#f59e0b" }}
            formatter={(value) => [`${Number(value).toFixed(1)}°C`, "Avg temp"]}
          />
          <ReferenceLine x={nowTs} stroke="#52525b" strokeDasharray="4 4" />
          <Area
            type="monotone"
            dataKey="temperatureC"
            stroke="#f59e0b"
            strokeWidth={2}
            fill="url(#ukTempGrad)"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>

      <p className="text-zinc-600 text-xs mt-2">
        Approximation from Open-Meteo sample points: {data.sampleLocations.join(", ")}
      </p>
    </Card>
  );
}
