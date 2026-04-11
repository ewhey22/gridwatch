# GridWatch

A Next.js dashboard for live electricity grid data. The current dashboard focuses on Great Britain, combining carbon intensity, generation mix, system price, wind and demand forecasts, grid frequency, interconnector flow, weather context, and Octopus Agile pricing.

## Run locally

Install dependencies, then start the dev server:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Available data

- Current carbon intensity and 48-hour forecast
- Live generation mix, including embedded solar
- Day-ahead demand forecast with outturn overlay
- Day-ahead wind forecast
- Embedded solar forecast
- UK temperature forecast
- Grid frequency
- Balancing system price and imbalance status
- Interconnector import/export flows
- Octopus Agile half-hourly rates

## Notes

- Public data sources are proxied through `app/api/*` routes.
- Most routes use `revalidate` caching to avoid hammering upstream APIs.
- The Octopus Agile route uses region `P` by default.
