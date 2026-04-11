"use client";

import Card from "@/components/Card";

interface FrequencyData {
  frequency: number;
  timestamp: string;
}

function frequencyStatus(f: number): { label: string; color: string; bg: string } {
  const delta = Math.abs(f - 50.0);
  if (delta < 0.05) return { label: "Stable",       color: "text-emerald-400", bg: "bg-emerald-400" };
  if (delta < 0.2)  return { label: "Normal range", color: "text-green-400",   bg: "bg-green-400"   };
  if (delta < 0.5)  return { label: "Drifting",     color: "text-yellow-400",  bg: "bg-yellow-400"  };
  return               { label: "Out of range",  color: "text-red-400",     bg: "bg-red-400"     };
}

export default function GridFrequency({ data }: { data: FrequencyData | null }) {
  if (!data?.frequency) {
    return (
      <Card title="Grid Frequency">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const { frequency, timestamp } = data;
  const { label, color, bg } = frequencyStatus(frequency);
  const delta = frequency - 50.0;
  const direction = delta > 0 ? "↑" : delta < 0 ? "↓" : "";

  // Bar: 49.0 Hz = 0%, 50.0 Hz = 50%, 51.0 Hz = 100%
  const barPct = Math.min(100, Math.max(0, ((frequency - 49.0) / 2.0) * 100));

  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <Card title="Grid Frequency">
      <div className="flex items-end gap-2 mb-3">
        <span className={`text-4xl font-bold tabular-nums ${color}`}>
          {frequency.toFixed(3)}
        </span>
        <span className="text-zinc-400 text-sm mb-1.5">Hz {direction}</span>
      </div>

      {/* Bar: 49.0 ←——|——→ 51.0, midpoint = 50.0 */}
      <div className="relative w-full bg-zinc-800 rounded-full h-2 mb-1">
        {/* Centre marker */}
        <div className="absolute left-1/2 top-0 h-2 w-px bg-zinc-600" />
        <div
          className={`absolute h-2 w-1.5 rounded-full -translate-x-1/2 ${bg} transition-all duration-500`}
          style={{ left: `${barPct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-zinc-600 mb-3">
        <span>49.0</span><span>50.0</span><span>51.0 Hz</span>
      </div>

      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border border-current ${color}`}>
        {label}
      </span>
      <p className="text-zinc-600 text-xs mt-2">{fmt(timestamp)}</p>
    </Card>
  );
}
