import { NextResponse } from "next/server";

interface FuelHhRecord {
  startTime: string;
  fuelType: string;
  generation: number;
}

interface WindForPoint {
  startTime: string;
  publishTime: string;
  generation: number;
}

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function GET() {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  const settlementDate = formatLocalDate(now);
  const plusTwo = new Date(now);
  plusTwo.setDate(plusTwo.getDate() + 2);
  const plusTwoStr = plusTwo.toISOString().slice(0, 10);

  try {
    const [windActualRes, windForecastRes] = await Promise.all([
      fetch(`https://data.elexon.co.uk/bmrs/api/v1/datasets/FUELHH?settlementDate=${settlementDate}&format=json`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      }),
      fetch(
        `https://data.elexon.co.uk/bmrs/api/v1/datasets/WINDFOR` +
          `?settlementDateFrom=${settlementDate}&settlementDateTo=${plusTwoStr}&format=json`,
        {
          headers: { Accept: "application/json" },
          next: { revalidate: 1800 },
        }
      ),
    ]);

    if (!windActualRes.ok || !windForecastRes.ok) {
      return NextResponse.json({ error: "Failed to fetch wind data" }, { status: 502 });
    }

    const [windActualJson, windForecastJson] = await Promise.all([
      windActualRes.json() as Promise<{ data?: FuelHhRecord[] }>,
      windForecastRes.json() as Promise<{ data?: WindForPoint[] }>,
    ]);

    const actual = (windActualJson.data ?? [])
      .filter((record) => record.fuelType === "WIND" && record.startTime >= dayStart.toISOString())
      .map((record) => ({
        startTime: record.startTime,
        windMW: Math.round(record.generation),
      }))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const latestForecastByStartTime = new Map<string, WindForPoint>();
    for (const point of windForecastJson.data ?? []) {
      const existing = latestForecastByStartTime.get(point.startTime);
      if (!existing || point.publishTime > existing.publishTime) {
        latestForecastByStartTime.set(point.startTime, point);
      }
    }

    const forecast = [...latestForecastByStartTime.values()]
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((point) => ({
        startTime: point.startTime,
        windMW: Math.round(point.generation),
      }));

    return NextResponse.json({ actual, forecast });
  } catch {
    return NextResponse.json({ error: "Failed to fetch wind forecast" }, { status: 502 });
  }
}
