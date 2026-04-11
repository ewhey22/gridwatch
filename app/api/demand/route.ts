import { NextResponse } from "next/server";

// Fetches today's actual demand outturn (INDO) + the overnight NDF publication
// that covers all 48 of today's settlement periods, enabling a full-day overlay.
export async function GET() {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  // Yesterday 22:00 → today 00:30 — captures the overnight NDF run for today's full day
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const publishFrom = `${yesterday.toISOString().slice(0, 10)}T22:00:00Z`;
  const publishTo   = `${todayStr}T00:30:00Z`;

  const [outturnRes, forecastRes] = await Promise.all([
    fetch(
      `https://data.elexon.co.uk/bmrs/api/v1/demand/outturn` +
        `?settlementDateFrom=${todayStr}&settlementDateTo=${todayStr}&format=json`,
      { next: { revalidate: 300 } }
    ),
    fetch(
      `https://data.elexon.co.uk/bmrs/api/v1/datasets/NDF` +
        `?settlementDateFrom=${todayStr}&settlementDateTo=${todayStr}` +
        `&publishDateTimeFrom=${publishFrom}&publishDateTimeTo=${publishTo}&format=json`,
      { next: { revalidate: 3600 } }
    ),
  ]);

  if (!outturnRes.ok || !forecastRes.ok) {
    return NextResponse.json({ error: "Failed to fetch demand data" }, { status: 502 });
  }

  const [outturn, forecast] = await Promise.all([outturnRes.json(), forecastRes.json()]);

  // De-duplicate: multiple NDF publications exist overnight; keep latest per period
  type NdfPoint = { settlementPeriod: number; publishTime: string; startTime: string; demand: number };
  const latestByPeriod = new Map<number, NdfPoint>();
  for (const d of (forecast.data ?? []) as NdfPoint[]) {
    const existing = latestByPeriod.get(d.settlementPeriod);
    if (!existing || d.publishTime > existing.publishTime) {
      latestByPeriod.set(d.settlementPeriod, d);
    }
  }

  return NextResponse.json({
    outturn: outturn.data,
    forecast: [...latestByPeriod.values()].map((d) => ({
      startTime: d.startTime,
      nationalDemand: d.demand,
    })),
  });
}
