import { NextResponse } from "next/server";

export async function GET() {
  const res = await fetch("https://api.carbonintensity.org.uk/intensity", {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 }, // cache 5 min
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch carbon intensity" }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
