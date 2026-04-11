import { NextResponse } from "next/server";

const REGION_NAMES: Record<string, string> = {
  A: "Eastern England",
  B: "East Midlands",
  C: "London",
  D: "Merseyside and North Wales",
  E: "West Midlands",
  F: "North East England",
  G: "North West England",
  H: "Southern England",
  J: "South Eastern England",
  K: "South Wales",
  L: "South West England",
  M: "Yorkshire",
  N: "Southern Scotland",
  P: "Northern Scotland",
};

const PRODUCT = "AGILE-24-10-01";
const REGION = "P";
const TARIFF = `E-1R-${PRODUCT}-${REGION}`;

export async function GET() {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 2);

  const url =
    `https://api.octopus.energy/v1/products/${PRODUCT}` +
    `/electricity-tariffs/${TARIFF}/standard-unit-rates/` +
    `?period_from=${from.toISOString()}&period_to=${to.toISOString()}&page_size=96`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 1800 },
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch Agile rates" }, { status: 502 });
  }

  const data = await res.json();
  return NextResponse.json({
    ...data,
    region: REGION,
    region_name: REGION_NAMES[REGION],
  });
}
