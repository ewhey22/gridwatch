import { NextResponse } from "next/server";
import { fetchEmbeddedRenewablesForecast } from "@/lib/embedded-renewables-forecast";

interface PvLiveResponse {
  data?: Array<[number, string, number]>;
}

export async function GET() {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  try {
    const [forecast, solarActualRes] = await Promise.all([
      fetchEmbeddedRenewablesForecast(),
      fetch(`https://api.pvlive.uk/pvlive/api/v4/gsp/0?start=${dayStart.toISOString()}&end=${now.toISOString()}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      }),
    ]);

    // Actuals are best-effort — fall through to forecast-only if PV_Live is unavailable
    let solarActual: { startTime: string; solarMW: number }[] = [];
    if (solarActualRes.ok) {
      const solarActualJson = await solarActualRes.json() as PvLiveResponse;
      solarActual = (solarActualJson.data ?? [])
        .map(([, startTime, generationMw]) => ({
          startTime,
          solarMW: Math.round(generationMw),
        }))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    }

    return NextResponse.json({
      capacityMW: Math.max(0, ...forecast.map((p) => p.solarCapacityMW)),
      actual: solarActual,
      forecast: forecast.map((point) => ({
        startTime: point.startTime,
        solarMW: point.solarMW,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch solar forecast" }, { status: 502 });
  }
}
