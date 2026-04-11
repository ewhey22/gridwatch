"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  ResponsiveContainer,
} from "recharts";
import Card from "@/components/Card";
import { windowBounds, ticksEvery4h, tickFmt } from "@/lib/chart-utils";

interface AgileData {
  count: number;
  region?: string;
  region_name?: string;
  results: Array<{
    value_exc_vat: number;
    value_inc_vat: number;
    valid_from: string;
    valid_to: string;
  }>;
}

function barColor(p: number) {
  if (p < 0) return "#34d399";
  if (p < 10) return "#4ade80";
  if (p < 20) return "#facc15";
  if (p < 30) return "#fb923c";
  return "#f87171";
}


export default function AgileRates({ data }: { data: AgileData | null }) {
  if (!data?.results?.length) {
    return (
      <Card title="Agile Octopus Rates">
        <p className="text-zinc-500 text-sm">No data — rates published after 4 pm for next day</p>
      </Card>
    );
  }

  const now = new Date();
  const { from: windowFrom, to: windowTo } = windowBounds();

  const chartData = [...data.results]
    .sort((a, b) => new Date(a.valid_from).getTime() - new Date(b.valid_from).getTime())
    .map((r) => {
      const date = new Date(r.valid_from);
      return {
        ts: date.getTime(),
        label: date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
        price: parseFloat(r.value_inc_vat.toFixed(2)),
        isCurrent: date <= now && new Date(r.valid_to) > now,
      };
    })
    .filter((d) => d.ts >= windowFrom && d.ts < windowTo);

  const dataMax = chartData.length ? Math.max(...chartData.map((d) => d.ts)) : windowTo;
  const ticks = ticksEvery4h(windowFrom, dataMax);
  const current = chartData.find((d) => d.isCurrent);
  const cheapest = chartData.reduce((min, d) => (d.price < min.price ? d : min), chartData[0]);
  const regionLabel = data.region && data.region_name ? `${data.region_name} (${data.region})` : "configured tariff";

  return (
    <Card title="Agile Octopus Rates">
      <div className="flex gap-6 mb-3">
        {current && (
          <div>
            <p className="text-zinc-500 text-xs">Now</p>
            <p className={`text-2xl font-bold tabular-nums ${current.price < 0 ? "text-emerald-400" : current.price < 20 ? "text-green-400" : current.price < 30 ? "text-yellow-400" : "text-red-400"}`}>
              {current.price}p
            </p>
          </div>
        )}
        <div>
          <p className="text-zinc-500 text-xs">Cheapest</p>
          <p className="text-2xl font-bold tabular-nums text-emerald-400">{cheapest.price}p</p>
          <p className="text-zinc-500 text-xs">{cheapest.label}</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barSize={7}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="ts"
            type="number"
            scale="time"
            domain={[windowFrom, dataMax]}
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
            unit="p"
          />
          <Tooltip
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelFormatter={(ts) => new Date(ts).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            labelStyle={{ color: "#a1a1aa", fontSize: 11 }}
            itemStyle={{ color: "#e4e4e7" }}
            formatter={(value) => [`${value}p/kWh`, "Price inc. VAT"]}
          />
          <ReferenceLine y={0} stroke="#52525b" />
          {current && (
            <ReferenceLine x={current.ts} stroke="#ffffff" strokeOpacity={0.25} strokeWidth={8} />
          )}
          <Bar dataKey="price" radius={[2, 2, 0, 0]}>
            {chartData.map((entry, i) => (
              <Cell key={i} fill={barColor(entry.price)} opacity={entry.isCurrent ? 1 : 0.6} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="text-zinc-600 text-xs mt-2">
        Region: {regionLabel}
      </p>
    </Card>
  );
}
