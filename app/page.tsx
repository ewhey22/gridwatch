"use client";

import { useCallback, useEffect, useState } from "react";
import CarbonIntensity from "@/components/CarbonIntensity";
import CarbonForecast from "@/components/CarbonForecast";
import AgileRates from "@/components/AgileRates";
import DemandForecast from "@/components/DemandForecast";
import SolarForecast from "@/components/SolarForecast";
import WindForecast from "@/components/WindForecast";
import UkTemperature from "@/components/UkTemperature";
import GridFrequency from "@/components/GridFrequency";
import Interconnectors from "@/components/Interconnectors";
import GenerationMix from "@/components/GenerationMix";
import SystemPrice from "@/components/SystemPrice";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export default function Dashboard() {
  const [intensityData, setIntensityData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [agileData, setAgileData] = useState(null);
  const [demandData, setDemandData] = useState(null);
  const [solarData, setSolarData] = useState(null);
  const [windData, setWindData] = useState(null);
  const [ukTemperatureData, setUkTemperatureData] = useState(null);
  const [gridFrequencyData, setGridFrequencyData] = useState(null);
  const [liveGenerationData, setLiveGenerationData] = useState(null);
  const [systemPriceData, setSystemPriceData] = useState(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    const [intensity, forecast, agile, demand, solar, wind, ukTemperature, gridFrequency, liveGen, sysPrice] =
      await Promise.allSettled([
        fetch("/api/carbon-intensity").then((r) => r.json()),
        fetch("/api/forecast").then((r) => r.json()),
        fetch("/api/agile-rates").then((r) => r.json()),
        fetch("/api/demand").then((r) => r.json()),
        fetch("/api/solar-forecast").then((r) => r.json()),
        fetch("/api/wind-forecast").then((r) => r.json()),
        fetch("/api/uk-temperature").then((r) => r.json()),
        fetch("/api/grid-frequency").then((r) => r.json()),
        fetch("/api/live-generation").then((r) => r.json()),
        fetch("/api/system-price").then((r) => r.json()),
      ]);

    if (intensity.status === "fulfilled") setIntensityData(intensity.value);
    if (forecast.status === "fulfilled") setForecastData(forecast.value);
    if (agile.status === "fulfilled") setAgileData(agile.value);
    if (demand.status === "fulfilled") setDemandData(demand.value);
    if (solar.status === "fulfilled") setSolarData(solar.value);
    if (wind.status === "fulfilled") setWindData(wind.value);
    if (ukTemperature.status === "fulfilled") setUkTemperatureData(ukTemperature.value);
    if (gridFrequency.status === "fulfilled") setGridFrequencyData(gridFrequency.value);
    if (liveGen.status === "fulfilled") setLiveGenerationData(liveGen.value);
    if (sysPrice.status === "fulfilled") setSystemPriceData(sysPrice.value);

    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    const refresh = () => {
      void fetchAll(false);
    };

    const timeoutId = window.setTimeout(() => {
      void fetchAll();
    }, 0);
    const intervalId = window.setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [fetchAll]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">GB Energy Dashboard</h1>
          <p className="text-zinc-500 text-xs mt-0.5">National Grid ESO · Octopus Agile · Grid import only</p>
        </div>
        <div className="flex items-center gap-3">
          {loading && (
            <span className="text-xs text-zinc-500 animate-pulse">Refreshing…</span>
          )}
          {lastUpdated && !loading && (
            <span className="text-xs text-zinc-600">
              Updated{" "}
              {lastUpdated.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            onClick={() => {
              void fetchAll();
            }}
            className="text-xs text-zinc-400 hover:text-zinc-100 border border-zinc-700 hover:border-zinc-500 rounded px-2 py-1 transition-colors"
          >
            Refresh
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {/* Top row: live grid stats */}
        <GenerationMix data={liveGenerationData} />
        <SystemPrice data={systemPriceData} />
        <GridFrequency data={gridFrequencyData} />

        {/* Agile + forecasts */}
        <div className="sm:col-span-2 xl:col-span-3">
          <AgileRates data={agileData} />
        </div>
        <div className="sm:col-span-2 xl:col-span-3">
          <SolarForecast data={solarData} />
        </div>
        <div className="sm:col-span-2 xl:col-span-3">
          <WindForecast data={windData} />
        </div>
        <div className="sm:col-span-2 xl:col-span-3">
          <DemandForecast data={demandData} />
        </div>
        <div className="sm:col-span-2 xl:col-span-3">
          <UkTemperature data={ukTemperatureData} />
        </div>

        {/* Interconnectors: full width, after forecasts */}
        <div className="sm:col-span-2 xl:col-span-3">
          <Interconnectors data={liveGenerationData} />
        </div>

        {/* Carbon — demoted to bottom */}
        <CarbonIntensity data={intensityData} />
        <div className="sm:col-span-2 xl:col-span-2">
          <CarbonForecast data={forecastData} />
        </div>
      </main>

      <footer className="text-center text-zinc-700 text-xs py-6">
        Data: Elexon BMRS · Carbon Intensity API · Octopus Energy · Refreshes every 5 min
      </footer>
    </div>
  );
}
