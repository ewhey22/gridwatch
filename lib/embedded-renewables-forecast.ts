const RESOURCE_ID = "db6c038f-98af-4570-ab60-24d71ebd0ae5";

interface NesoEmbeddedRenewablesRecord {
  SETTLEMENT_DATE: string;
  TIME_GMT: string;
  EMBEDDED_WIND_FORECAST: number | null;
  EMBEDDED_WIND_CAPACITY: number | null;
  EMBEDDED_SOLAR_FORECAST: number | null;
  EMBEDDED_SOLAR_CAPACITY: number | null;
}

function toStartTime(settlementDate: string, timeGmt: string) {
  const date = settlementDate.slice(0, 10);
  const time = timeGmt.length === 5 ? `${timeGmt}:00` : timeGmt;
  return `${date}T${time}Z`;
}

export async function fetchEmbeddedRenewablesForecast() {
  const res = await fetch(
    `https://api.neso.energy/api/3/action/datastore_search?resource_id=${RESOURCE_ID}&limit=1000`,
    {
      headers: { Accept: "application/json" },
      next: { revalidate: 1800 },
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch embedded renewables forecast");
  }

  const json = await res.json();
  const records = (json?.result?.records ?? []) as NesoEmbeddedRenewablesRecord[];

  return records
    .map((record) => ({
      startTime: toStartTime(record.SETTLEMENT_DATE, record.TIME_GMT),
      windMW: record.EMBEDDED_WIND_FORECAST ?? 0,
      windCapacityMW: record.EMBEDDED_WIND_CAPACITY ?? 0,
      solarMW: record.EMBEDDED_SOLAR_FORECAST ?? 0,
      solarCapacityMW: record.EMBEDDED_SOLAR_CAPACITY ?? 0,
    }))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}
