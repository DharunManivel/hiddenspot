# HiddenSpot — Architecture

## Overview

HiddenSpot is a monorepo with two packages:

```
hiddenspot-web/    → React frontend (Vite, Leaflet, React Router)
hiddenspot-api/    → Cloudflare Worker backend (D1, R2)
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, Vite 8 | UI framework and build tool |
| **Map** | Leaflet, React-Leaflet | Interactive map with custom markers |
| **Routing** | React Router DOM 7 | Client-side navigation |
| **Styling** | Custom CSS (glassmorphic design system) | Mobile-first UI with dark/light theme |
| **Backend** | Cloudflare Workers | Serverless API |
| **Database** | Cloudflare D1 (SQLite) | Structured data storage |
| **Photos** | Cloudflare R2 | Object storage for images |
| **Auth** | Google SSO (optional) | User authentication |
| **Location Search** | Google Places API / Nominatim | Place search for adding spots |
| **PWA** | Web App Manifest | Installable mobile experience |

## Architecture Diagram

```
┌──────────────────────────────────┐
│   Browser / PWA                  │
│   React + Leaflet + Router       │
│   Glassmorphic Design System     │
│   Vite Dev Server (:5173)        │
└──────────┬───────────────────────┘
           │  /api/* proxy
           ▼
┌──────────────────────────────────┐
│   Cloudflare Worker (:8787)      │
│   REST API (/api/v1/*)           │
│   Photo serving (/photos/*)      │
│   Activity logging               │
│   Rate limiting                  │
├──────────┬───────────────────────┤
│  D1 DB   │   R2 Bucket           │
│  (SQLite)│   (Photos)            │
└──────────┴───────────────────────┘
```

## Design System

The app uses a custom **glassmorphic design system** with:
- CSS variables for all colors, backgrounds, shadows
- `[data-theme="dark"]` overrides for dark mode
- `backdrop-filter: blur()` on cards, sheets, navigation, buttons
- Tinted action buttons (Add Spot = orange, Surprise Me = blue)
- Smooth animations: `sheetSlideUp`, `sheetSlideDown`, `fadeOut`, `pageEnter`
- Custom map markers: orange food pin SVG (spots), blue pin (new spot)

## Map Performance Strategy

### Viewport Loading
Only spots visible in the current map area are fetched. As the user pans/zooms, a debounced API call fetches the new viewport's spots.

### Debouncing
Map `moveend` events are debounced (300ms) to prevent excessive API calls during rapid panning.

### Custom Markers
Custom SVG markers replace the default Leaflet pins — an orange food pin inspired by the HiddenSpot logo.

## API Design

- Base path: `/api/v1`
- All responses: `{ success: boolean, data?: T, error?: string }`
- Auth: `x-device-id` header (anonymous) or `Authorization: Bearer <token>` (Google SSO)
- Admin: `x-admin-secret` header or `is_admin` flag on user record
- Activity logging: all write operations are logged to `activity_log` table

## Database Schema

Core tables (see `migrations/` for full schema):

- `spots` — food spot locations with name, lat/lng, city, status, timestamps
- `spot_dishes` — must-try dishes linked to spots
- `photos` — uploaded images linked to spots
- `comments` — user comments linked to spots
- `users` — Google SSO users with admin/master flags
- `reports` — community reports on spots
- `trails` / `trail_spots` — curated food trails
- `rate_limits` — per-device/user action throttling
- `activity_log` — audit trail of all write actions

## File Structure

```
hiddenspot-web/
├── public/
│   ├── logo.png             App logo
│   ├── marker.svg           Custom map marker (orange food pin)
│   ├── marker-new.svg       New spot marker (blue pin)
│   ├── favicon.svg          Browser favicon
│   └── manifest.json        PWA manifest
├── src/
│   ├── components/          Layout, BottomSheet
│   ├── pages/               MapScreen, SpotDetail, Admin, Trending, etc.
│   ├── api.ts               API client (all fetch calls, types)
│   ├── App.tsx              Router + AuthContext + ThemeContext
│   ├── map.css              Complete glassmorphic design system
│   └── main.tsx             Entry point
├── index.html               HTML shell with PWA meta
└── vite.config.ts           Dev proxy + build config

hiddenspot-api/
├── migrations/              D1 SQL migrations (0001–0005)
├── src/
│   ├── routes/              spots, photos, comments, admin, trails, etc.
│   ├── auth.ts              Google SSO verification + user upsert
│   ├── activity.ts          Activity logging for audit trail
│   ├── ratelimit.ts         Per-device/user rate limiting
│   ├── cors.ts              CORS headers
│   └── index.ts             Worker entry point + routing
├── .dev.vars.example        Environment variables template
└── wrangler.json            Cloudflare bindings (D1, R2)
```
