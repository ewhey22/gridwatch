import { NextResponse } from "next/server";

const INTERCONNECTOR_META: Record<string, { name: string; country: string }> = {
  INTFR:   { name: "IFA",           country: "France"       },
  INTELEC: { name: "ElecLink",      country: "France"       },
  INTIFA2: { name: "IFA2",          country: "France"       },
  INTVKL:  { name: "Viking Link",   country: "Denmark"      },
  INTNED:  { name: "BritNed",       country: "Netherlands"  },
  INTEW:   { name: "East-West",     country: "Ireland"      },
  INTIRL:  { name: "Moyle",         country: "N. Ireland"   },
  INTGRNL: { name: "Greenlink",     country: "Ireland"      },
  INTNEM:  { name: "NEMO Link",     country: "Belgium"      },
  INTNSL:  { name: "North Sea Link",country: "Norway"       },
};

const GENERATION_META: Record<string, { label: string; color: string; isRenewable: boolean }> = {
  WIND:    { label: "Wind",    color: "#22d3ee", isRenewable: true  },
  NUCLEAR: { label: "Nuclear", color: "#a855f7", isRenewable: false },
  CCGT:    { label: "Gas (CCGT)",  color: "#f97316", isRenewable: false },
  OCGT:    { label: "Gas (OCGT)",  color: "#fb923c", isRenewable: false },
  BIOMASS: { label: "Biomass", color: "#84cc16", isRenewable: true  },
  NPSHYD:  { label: "Hydro",   color: "#3b82f6", isRenewable: true  },
  PS:      { label: "Pumped",  color: "#6366f1", isRenewable: false },
  OTHER:   { label: "Other",   color: "#6b7280", isRenewable: false },
  COAL:    { label: "Coal",    color: "#78716c", isRenewable: false },
  OIL:     { label: "Oil",     color: "#dc2626", isRenewable: false },
};

interface FuelInstRecord {
  fuelType: string;
  generation: number;
  publishTime: string;
  settlementPeriod: number;
  startTime: string;
}

export async function GET() {
  const today = new Date().toISOString().slice(0, 10);

  // Fetch FUELINST (metered BM generation) and Sheffield Solar PV_Live (embedded solar) in parallel
  const [fuelInstRes, pvLiveRes] = await Promise.all([
    fetch(
      `https://data.elexon.co.uk/bmrs/api/v1/datasets/FUELINST/stream?settlementDate=${today}&format=json`,
      { headers: { Accept: "application/json" }, next: { revalidate: 60 } }
    ),
    fetch("https://api.pvlive.uk/pvlive/api/v4/gsp/0", {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    }),
  ]);

  if (!fuelInstRes.ok) {
    return NextResponse.json({ error: "Failed to fetch live generation data" }, { status: 502 });
  }

  const records: FuelInstRecord[] = await fuelInstRes.json();
  if (!records.length) {
    return NextResponse.json({ error: "No data returned" }, { status: 502 });
  }

  // Latest settlement period
  const maxSP = Math.max(...records.map((r) => r.settlementPeriod));
  const latestRecords = records.filter((r) => r.settlementPeriod === maxSP);

  // For each fuel type take the most recently published record
  const byFuel = new Map<string, FuelInstRecord>();
  for (const r of latestRecords) {
    const existing = byFuel.get(r.fuelType);
    if (!existing || r.publishTime > existing.publishTime) {
      byFuel.set(r.fuelType, r);
    }
  }

  const timestamp = latestRecords[0]?.startTime ?? new Date().toISOString();

  // Split into generation and interconnectors
  const generation = [];
  const interconnectors = [];

  for (const [fuelType, record] of byFuel) {
    if (fuelType in INTERCONNECTOR_META) {
      const meta = INTERCONNECTOR_META[fuelType];
      interconnectors.push({ id: fuelType, ...meta, mw: record.generation });
    } else if (fuelType in GENERATION_META) {
      const meta = GENERATION_META[fuelType];
      if (record.generation > 0) {
        generation.push({ fuelType, ...meta, mw: record.generation });
      }
    }
  }

  // Add embedded solar from Sheffield Solar PV_Live (direct MW, updated every 30 min).
  // FUELINST misses solar entirely — it's almost all embedded generation outside the BM.
  if (pvLiveRes.ok) {
    try {
      const pvData = await pvLiveRes.json();
      // Response: { data: [[gsp_id, datetime_gmt, generation_mw]], meta: [...] }
      const solarMw = Math.round(pvData?.data?.[0]?.[2] ?? 0);
      if (solarMw > 0) {
        generation.push({
          fuelType: "SOLAR",
          label: "Solar",
          color: "#facc15",
          isRenewable: true,
          mw: solarMw,
        });
      }
    } catch {
      // Solar unavailable — omit rather than crash
    }
  }

  // Sort generation by MW descending
  generation.sort((a, b) => b.mw - a.mw);
  // Sort interconnectors: importers first (positive MW), then exporters
  interconnectors.sort((a, b) => b.mw - a.mw);

  return NextResponse.json({ generation, interconnectors, timestamp });
}
