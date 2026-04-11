"use client";

import Card from "@/components/Card";

interface Interconnector {
  id: string;
  name: string;
  country: string;
  mw: number;
}

interface LiveGenerationData {
  interconnectors: Interconnector[];
  timestamp: string;
}

const MAX_CABLE_MW: Record<string, number> = {
  INTFR:   2000,
  INTELEC: 1000,
  INTIFA2: 1000,
  INTVKL:  1400,
  INTNED:  1000,
  INTEW:    500,
  INTIRL:   500,
  INTGRNL:  500,
  INTNEM:   1000,
  INTNSL:  1400,
};

function fmt(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default function Interconnectors({ data }: { data: LiveGenerationData | null }) {
  if (!data?.interconnectors?.length) {
    return (
      <Card title="Interconnectors">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const { interconnectors, timestamp } = data;
  const netMw = interconnectors.reduce((s, c) => s + c.mw, 0);
  const netImporting = netMw > 0;

  return (
    <Card title="Interconnectors">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-zinc-400 text-xs">Net flow </span>
          <span className={`font-semibold text-sm ${netImporting ? "text-sky-400" : "text-violet-400"}`}>
            {netImporting ? "↓ Importing" : "↑ Exporting"} {Math.abs(netMw).toLocaleString()} MW
          </span>
        </div>
        <span className="text-zinc-600 text-xs">{fmt(timestamp)}</span>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-5 gap-2">
        {interconnectors.map((cable) => {
          const importing = cable.mw > 0;
          const exporting = cable.mw < 0;
          const absMw = Math.abs(cable.mw);
          const capacity = MAX_CABLE_MW[cable.id] ?? 1000;
          const barPct = Math.min(100, (absMw / capacity) * 100);

          const color = importing ? "bg-sky-500" : exporting ? "bg-violet-500" : "bg-zinc-700";
          const textColor = importing ? "text-sky-400" : exporting ? "text-violet-400" : "text-zinc-600";
          const arrow = importing ? "↓" : exporting ? "↑" : "–";

          return (
            <div key={cable.id} className="bg-zinc-800 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-zinc-300 text-xs font-medium">{cable.name}</span>
                <span className={`text-xs ${textColor}`}>{arrow}</span>
              </div>
              <p className="text-zinc-500 text-xs mb-2">{cable.country}</p>
              <div className="w-full bg-zinc-700 rounded-full h-1.5 mb-1">
                <div
                  className={`h-1.5 rounded-full transition-all duration-500 ${color}`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
              <p className={`text-xs font-semibold tabular-nums mt-1 ${absMw === 0 ? "text-zinc-600" : textColor}`}>
                {absMw === 0 ? "0" : `${absMw.toLocaleString()} MW`}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
