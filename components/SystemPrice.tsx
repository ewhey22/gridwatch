"use client";

import Card from "@/components/Card";

interface SystemPriceData {
  systemBuyPrice: number;
  systemSellPrice: number;
  netImbalanceVolume: number;
  settlementPeriod: number;
  startTime: string;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function imbalanceStatus(niv: number): { label: string; color: string; desc: string } {
  if (niv > 200)  return { label: "Long",    color: "text-sky-400",    desc: "surplus on system" };
  if (niv < -200) return { label: "Short",   color: "text-orange-400", desc: "deficit on system" };
  return               { label: "Balanced", color: "text-emerald-400", desc: "near-balanced" };
}

export default function SystemPrice({ data }: { data: SystemPriceData | null }) {
  if (!data?.systemBuyPrice) {
    return (
      <Card title="System Price">
        <p className="text-zinc-500 text-sm">No data</p>
      </Card>
    );
  }

  const { systemBuyPrice, systemSellPrice, netImbalanceVolume, startTime } = data;
  const avgPrice = (systemBuyPrice + systemSellPrice) / 2;
  const pPerKwh = avgPrice / 10; // £/MWh → p/kWh
  const { label: nivLabel, color: nivColor, desc: nivDesc } = imbalanceStatus(netImbalanceVolume);

  // Colour the price: cheap = green, expensive = red (rough Agile equiv)
  const priceColor =
    pPerKwh < 5  ? "text-emerald-400" :
    pPerKwh < 15 ? "text-cyan-400"    :
    pPerKwh < 25 ? "text-blue-400"    :
    pPerKwh < 35 ? "text-violet-400"  :
    pPerKwh < 45 ? "text-orange-400"  : "text-red-400";

  return (
    <Card title="System Price">
      <div className="flex items-end gap-2 mb-4">
        <span className={`text-4xl font-bold tabular-nums ${priceColor}`}>
          {pPerKwh.toFixed(2)}p
        </span>
        <span className="text-zinc-400 text-sm mb-1.5">/kWh wholesale</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-zinc-800 rounded-lg p-2.5">
          <p className="text-zinc-500 text-xs mb-1">Buy price</p>
          <p className="text-zinc-100 text-sm font-semibold">£{systemBuyPrice.toFixed(2)}/MWh</p>
        </div>
        <div className="bg-zinc-800 rounded-lg p-2.5">
          <p className="text-zinc-500 text-xs mb-1">Sell price</p>
          <p className="text-zinc-100 text-sm font-semibold">£{systemSellPrice.toFixed(2)}/MWh</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border border-current ${nivColor}`}>
            {nivLabel}
          </span>
          <p className="text-zinc-600 text-xs mt-1">
            {Math.abs(netImbalanceVolume).toFixed(0)} MWh {nivDesc}
          </p>
        </div>
        <p className="text-zinc-600 text-xs">{fmt(startTime)}</p>
      </div>
    </Card>
  );
}
