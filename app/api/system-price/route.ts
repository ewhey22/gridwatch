import { NextResponse } from "next/server";

export async function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const url = `https://data.elexon.co.uk/bmrs/api/v1/balancing/settlement/system-prices/${today}?format=json`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch system price" }, { status: 502 });
  }

  const json = await res.json();
  const records: Array<{
    startTime: string;
    settlementPeriod: number;
    systemBuyPrice: number;
    systemSellPrice: number;
    netImbalanceVolume: number;
  }> = json?.data ?? [];

  if (!records.length) {
    return NextResponse.json({ error: "No system price data" }, { status: 502 });
  }

  const latest = records.reduce((mostRecent, record) =>
    record.settlementPeriod > mostRecent.settlementPeriod ? record : mostRecent
  );

  return NextResponse.json({
    systemBuyPrice: latest.systemBuyPrice,
    systemSellPrice: latest.systemSellPrice,
    netImbalanceVolume: latest.netImbalanceVolume,
    settlementPeriod: latest.settlementPeriod,
    startTime: latest.startTime,
  });
}
