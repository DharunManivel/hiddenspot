# HiddenSpot Web (`hiddenspot-web`)

React (Vite) frontend for HiddenSpot.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

By default, the dev server proxies API calls to the local Worker:
- `/api/*` → `http://127.0.0.1:8787`
- `/photos/*` → `http://127.0.0.1:8787`

## Environment Variables

Frontend only needs the Google OAuth client ID (optional).

```bash
VITE_GOOGLE_CLIENT_ID=
```

Notes:
- **Google Places is NOT called from the frontend**. Location search calls the backend at `GET /api/v1/places/search`.
- Configure Places on the backend using `GOOGLE_MAPS_KEY` (Worker secret). If unset, the backend falls back to Nominatim.

## Production

- **Domain**: `https://hiddenspot.in`
- **Recommended hosting**: Cloudflare Pages (build output: `dist/`)

Full steps: see `../docs/deployment.md`.
