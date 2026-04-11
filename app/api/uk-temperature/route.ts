import { NextResponse } from "next/server";

const SAMPLE_LOCATIONS = [
  { name: "Aberdeen", latitude: 57.1497, longitude: -2.0943 },
  { name: "Edinburgh", latitude: 55.9533, longitude: -3.1883 },
  { name: "Manchester", latitude: 53.4808, longitude: -2.2426 },
  { name: "Birmingham", latitude: 52.4862, longitude: -1.8904 },
  { name: "London", latitude: 51.5072, longitude: -0.1276 },
  { name: "Cardiff", latitude: 51.4816, longitude: -3.1791 },
  { name: "Belfast", latitude: 54.5973, longitude: -5.9301 },
];

interface OpenMeteoLocationResponse {
  current?: {
    time: string;
    temperature_2m: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
  };
}

export async function GET() {
  const latitude = SAMPLE_LOCATIONS.map((location) => location.latitude).join(",");
  const longitude = SAMPLE_LOCATIONS.map((location) => location.longitude).join(",");

  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
      `&longitude=${longitude}` +
      `&current=temperature_2m` +
      `&hourly=temperature_2m` +
      `&timezone=GMT` +
      `&forecast_days=3`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 900 },
    }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch UK temperature" }, { status: 502 });
  }

  const json = await res.json();
  const locations = (Array.isArray(json) ? json : [json]) as OpenMeteoLocationResponse[];

  if (!locations.length || !locations.every((location) => location.hourly?.time?.length)) {
    return NextResponse.json({ error: "No UK temperature data" }, { status: 502 });
  }

  const currentSamples = locations
    .map((location) => location.current?.temperature_2m)
    .filter((temperature): temperature is number => typeof temperature === "number");

  const hourlyTimes = locations[0].hourly?.time ?? [];
  const hourlyAverage = hourlyTimes.map((time, index) => {
    const values = locations
      .map((location) => location.hourly?.temperature_2m?.[index])
      .filter((temperature): temperature is number => typeof temperature === "number");

    const mean = values.length
      ? values.reduce((sum, temperature) => sum + temperature, 0) / values.length
      : 0;

    return {
      time,
      temperatureC: Number(mean.toFixed(1)),
    };
  });

  const currentTemperatureC = currentSamples.length
    ? Number((currentSamples.reduce((sum, temperature) => sum + temperature, 0) / currentSamples.length).toFixed(1))
    : hourlyAverage[0]?.temperatureC ?? 0;

  return NextResponse.json({
    currentTemperatureC,
    hourly: hourlyAverage,
    sampleLocations: SAMPLE_LOCATIONS.map((location) => location.name),
  });
}
