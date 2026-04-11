"use client";

import Card from "@/components/Card";

interface IntensityData {
  data: Array<{
    from: string;
    to: string;
    intensity: {
      forecast: number;
      actual: number | null;
      index: string;
    };
  }>;
}

const INDEX_COLORS: Record<string, string> = {
  "very low": "text-emerald-400",
  low: "text-green-400",
  moderate: "text-yellow-400",
  high: "text-orange-400",
  "very high": "text-red-400",
};

const INDEX_BG: Record<string, string> = {
  "very low": "bg-emerald-400",
  low: "bg-green-400",
  moderate: "bg-yellow-400",
  high: "bg-orange-400",
  "very high": "bg-red-400",
};

export default function CarbonIntensity({ data }: { data: IntensityData | null }) {
  if (!data?.data?.[0]) {
    return <Card title="Carbon Intensity"><p className="text-zinc-500 text-sm">No data</p></Card>;
  }

  const { intensity, from, to } = data.data[0];
  const value = intensity.actual ?? intensity.forecast;
  const index = intensity.index.toLowerCase();
  const colorClass = INDEX_COLORS[index] ?? "text-zinc-400";
  const bgClass = INDEX_BG[index] ?? "bg-zinc-400";

  // Bar fill: 0g = 0%, 500g = 100%
  const fillPct = Math.min(100, Math.round((value / 500) * 100));

  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <Card title="Carbon Intensity">
      <div className="flex items-end gap-3 mb-3">
        <span className={`text-5xl font-bold tabular-nums ${colorClass}`}>{value}</span>
        <span className="text-zinc-400 text-sm mb-2">g CO₂/kWh</span>
      </div>
      <div className="w-full bg-zinc-700 rounded-full h-2 mb-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${bgClass}`}
          style={{ width: `${fillPct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-zinc-500 mb-3">
        <span>0</span><span>250</span><span>500g</span>
      </div>
      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${colorClass} border border-current`}>
        {intensity.index}
      </span>
      <p className="text-zinc-500 text-xs mt-2">{fmt(from)} – {fmt(to)}</p>
    </Card>
  );
}
