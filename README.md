# HiddenSpot

<p align="center">
  <img src="hiddenspot-web/public/logo.png" alt="HiddenSpot" width="120" />
</p>

**Community-driven map for discovering hidden local food spots.**

Discover street stalls, tea shops, small mess, and underrated eateries that locals love but tourists never find. No reviews, no ratings, no promotions — just locations, must-try dishes, and real photos.

## Quick Start

```bash
# Terminal 1: Start API
cd hiddenspot-api
npm install
cp .dev.vars.example .dev.vars   # Edit with your secrets
npx wrangler d1 migrations apply d1-template-database --local
npm run dev                      # http://127.0.0.1:8787

# Terminal 2: Start Frontend
cd hiddenspot-web
npm install
npm run dev                      # http://localhost:5173
```

Open http://localhost:5173 — you should see the map with custom food pin markers.

## Production

- **Domain**: `https://hiddenspot.in` (and `https://www.hiddenspot.in`)
- **API**: Cloudflare Worker (`hiddenspot-api`)
- **Frontend**: Cloudflare Pages (recommended) (`hiddenspot-web`)

## Repository Structure

```
kadai/
├── hiddenspot-web/          React frontend (Vite + Leaflet + React Router)
│   ├── public/              Logo, custom markers, PWA manifest
│   ├── src/
│   │   ├── components/      Layout, BottomSheet, SpotCard
│   │   ├── pages/           MapScreen, SpotDetail, Admin, Trending, etc.
│   │   ├── api.ts           API client & types
│   │   ├── map.css          Glassmorphic design system
│   │   └── App.tsx          Router, auth & theme context
│   └── vite.config.ts       Dev server + API proxy
│
├── hiddenspot-api/          Cloudflare Worker backend
│   ├── migrations/          D1 SQL migrations (0001–0005)
│   ├── src/
│   │   ├── routes/          API route handlers
│   │   ├── auth.ts          Google SSO verification
│   │   ├── activity.ts      Activity logging system
│   │   ├── ratelimit.ts     Rate limiting
│   │   ├── cors.ts          CORS handling
│   │   └── index.ts         Worker entry point
│   └── wrangler.json        Cloudflare bindings (D1, R2)
│
└── docs/                    Project documentation
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite 8, Leaflet, React Router 7 |
| Backend | Cloudflare Workers (serverless) |
| Database | Cloudflare D1 (SQLite at the edge) |
| Photos | Cloudflare R2 (S3-compatible storage) |
| Auth | Google SSO (optional) |
| Location Search | Backend: Google Places API (optional) / Nominatim (free fallback) |

## Features

### Discovery
- **Map-first UI** — full-screen map with custom food pin markers and viewport-based loading
- **Search** — find spots by name, dish, or city
- **Trending** — spots ranked by recent activity
- **Surprise Me** — random spot discovery
- **Food Trails** — curated multi-stop routes

### Contributions
- **Add spots** — tap map or search location → fill details → done in 10 seconds
- **Location search** — Google Places API or Nominatim with auto-fill of name & city
- **Photo uploads** — real photos stored in R2
- **Comments** — share tips (requires Google login); can comment while adding a spot
- **Must-try dishes** — add dishes to any spot; comma-separated input
- **Leaderboard** — top contributors ranked by spots, photos, comments

### Design
- **Glassmorphic UI** — frosted glass cards, smooth transitions, tinted action buttons
- **Dark/Light theme** — toggle anytime, persisted to localStorage
- **PWA** — installable on mobile
- **Page transitions** — smooth enter/exit animations on all pages

### Admin & Moderation
- **Admin Dashboard** — Overview, Spots, Reports tabs (all admins)
- **Activity Log** — every action in the system with device ID, IP, user agent, timestamps (master admin only)
- **Users Management** — browse all users with stats (master admin only)
- **Admins Management** — add/remove admins by email (master admin only)
- **Spot Management** — search, edit, hide/unhide, mark duplicate, permanently delete spots
- **Comment Moderation** — delete comments, reply to user comments as admin
- **Dish Moderation** — remove must-try dishes from any spot
- **Master Admin** — `is_master` flag protects admin add/remove; master cannot be removed
- **Timestamps** — created/updated shown in browser timezone on every spot

## Environment Variables

### Frontend (`hiddenspot-web/.env`)
```
VITE_GOOGLE_CLIENT_ID=       # Google OAuth client ID (optional; enables login UI)
```

### Backend (`hiddenspot-api/.dev.vars`)
```
ADMIN_SECRET=                # Secret key for admin access
GOOGLE_CLIENT_ID=            # Same Google OAuth client ID
GOOGLE_MAPS_KEY=             # Google Maps API key (optional; enables Google Places in BE)
```

## Documentation

| Guide | Description |
|-------|-------------|
| [Product](docs/product.md) | Mission, features, principles |
| [Architecture](docs/architecture.md) | Tech stack, file structure, design |
| [API Reference](docs/api-reference.md) | Every endpoint with examples |
| [Data Model](docs/data-model.md) | Database schema, tables, indexes |
| [Contributing](docs/contributing.md) | How to contribute |
| [Deployment](docs/deployment.md) | Local dev + production (Cloudflare, Google, GoDaddy) |
| [Admin Guide](docs/admin-guide.md) | Admin setup, moderation, activity log |

## Core Principles

- **Open source** — fully transparent, MIT licensed
- **Non-commercial** — zero ads, zero paid listings, zero sponsored content
- **No data selling** — user data is never sold or shared
- **Community driven** — users discover, contribute, and moderate
- **Privacy first** — Google login is optional, anonymous contributions welcome

## Author

**Dharun Manivel**
- Email: mdharun96@gmail.com
- Website: [dha.run](https://dha.run)

## License

Open source. Built for learning and the community.
