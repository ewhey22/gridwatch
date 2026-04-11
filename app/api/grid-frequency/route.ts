import { NextResponse } from "next/server";

// Elexon BMRS v1 — real-time grid frequency, 15-second resolution
export async function GET() {
  const to   = new Date();
  const from = new Date(to.getTime() - 2 * 60 * 1000); // last 2 minutes

  const url =
    `https://data.elexon.co.uk/bmrs/api/v1/system/frequency` +
    `?from=${from.toISOString()}&to=${to.toISOString()}`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 15 },
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch grid frequency" }, { status: 502 });
  }

  const data = await res.json();
  const records: Array<{ measurementTime: string; frequency: number }> = data?.data ?? [];

  if (records.length === 0) {
    return NextResponse.json({ error: "No frequency data in response" }, { status: 502 });
  }

  const latest = records.reduce((mostRecent, record) =>
    new Date(record.measurementTime).getTime() > new Date(mostRecent.measurementTime).getTime()
      ? record
      : mostRecent
  );

  return NextResponse.json({
    frequency: latest.frequency,
    timestamp: latest.measurementTime,
  });
}
