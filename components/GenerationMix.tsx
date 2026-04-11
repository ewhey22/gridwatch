"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import Card from "@/components/Card";

interface FuelEntry {
  fuelType: string;
  label: string;
  mw: number;
  color: string;
  isRenewable: boolean;
}

interface LiveGenerationData {
  generation: FuelEntry[];
  timestamp: string;
}

export default function GenerationMix({ data }: { data: LiveGenerationData | null }) {
  if (!data?.generation?.length) {
    return <Card title="Generation Mix"><p className="text-zinc-500 text-sm">No data</p></Card>;
  }

  const { generation } = data;
  const totalMw = generation.reduce((s, f) => s + f.mw, 0);
  const renewableMw = generation.filter((f) => f.isRenewable).reduce((s, f) => s + f.mw, 0);
  const renewablePct = totalMw > 0 ? (renewableMw / totalMw) * 100 : 0;

  const pieData = generation.map((f) => ({
    name: f.label,
    value: f.mw,
    color: f.color,
  }));

  const maxMw = generation[0]?.mw ?? 1;

  return (
    <Card title="Generation Mix">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-2xl font-bold text-emerald-400">{renewablePct.toFixed(1)}%</span>
        <span className="text-zinc-500 text-sm">renewable</span>
        <span className="text-zinc-600 text-xs ml-auto">{(totalMw / 1000).toFixed(1)} GW total</span>
      </div>

      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={72}
            paddingAngle={2}
            dataKey="value"
          >
            {pieData.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(v) => [`${((Number(v) / totalMw) * 100).toFixed(1)}% · ${Number(v).toLocaleString()} MW`]}
            contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
            labelStyle={{ color: "#a1a1aa" }}
            itemStyle={{ color: "#e4e4e7" }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* MW breakdown */}
      <div className="space-y-1.5 mt-2">
        {generation.map((f) => (
          <div key={f.fuelType} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: f.color }} />
            <span className="text-zinc-400 text-xs w-24 flex-shrink-0">{f.label}</span>
            <div className="flex-1 bg-zinc-800 rounded-full h-1.5">
              <div
                className="h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${(f.mw / maxMw) * 100}%`, background: f.color }}
              />
            </div>
            <span className="text-zinc-400 text-xs tabular-nums w-20 text-right flex-shrink-0">
              {f.mw.toLocaleString()} MW
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
