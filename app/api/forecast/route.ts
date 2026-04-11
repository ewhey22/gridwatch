import { NextResponse } from "next/server";

export async function GET() {
  const from = new Date().toISOString();
  const res = await fetch(
    `https://api.carbonintensity.org.uk/intensity/${from}/fw48h`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 1800 }, // cache 30 min
    }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch forecast" }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
