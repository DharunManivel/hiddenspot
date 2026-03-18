# HiddenSpot API (`hiddenspot-api`)

Cloudflare Worker backend for HiddenSpot. Provides the REST API, D1 persistence, and R2 photo storage.

## Endpoints

- **Health**: `GET /api/v1/health`
- **Places search (BE)**: `GET /api/v1/places/search?q=<query>`
  - Uses **Google Places Text Search** if `GOOGLE_MAPS_KEY` is set
  - Falls back to **Nominatim** (OpenStreetMap) if not set
- **Places debug**: `GET /api/v1/places/debug`

## Local Development

```bash
npm install
cp .dev.vars.example .dev.vars

# Local D1 migrations (creates local SQLite)
npm run db:migrate:local

# Run worker at http://127.0.0.1:8787
npm run dev
```

## Environment Variables / Secrets

Set these in `hiddenspot-api/.dev.vars` for local dev, and via `wrangler secret put ...` in production.

```bash
# Optional (enables Google login verification)
GOOGLE_CLIENT_ID=

# Optional (enables Google Places; otherwise Nominatim is used)
GOOGLE_MAPS_KEY=

# Recommended (admin access via x-admin-secret + localStorage hs_admin_secret)
ADMIN_SECRET=
```

## Production

- **Allowed origins** are restricted in `src/cors.ts` to:
  - `https://hiddenspot.in`
  - `https://www.hiddenspot.in`
  - `http://localhost:5173`

For full deployment steps, see `../docs/deployment.md`.
