# HiddenSpot — Contributing Guide

Thank you for contributing to HiddenSpot! This is an open-source, non-profit project.

## Before You Start

Always align with the core mission: **help people discover hidden local food spots.**

Before contributing any feature, ask:

1. Does this help discover hidden food spots?
2. Does this keep the experience simple?
3. Does this maintain authenticity?
4. Does this avoid turning the platform into a review site?

If any answer is "no", reconsider the feature.

## Development Setup

### Prerequisites

- Node.js 18+
- npm

### Quick Start

```bash
# Clone the repo
git clone <repo-url>
cd hiddenspot

# Start the API (terminal 1)
cd hiddenspot-api
npm install
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply d1-template-database --local
npm run dev
# Runs at http://127.0.0.1:8787

# Start the frontend (terminal 2)
cd hiddenspot-web
npm install
npm run dev
# Runs at http://localhost:5173
```

The frontend dev server proxies `/api` and `/photos` requests to the Worker automatically.

### Verify It Works

1. Open http://localhost:5173 — you should see the map with custom orange food markers
2. Click "Add Spot" → tap the map or search for a place → fill the form
3. The spot should appear as a marker

## Code Contributions

### Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Implement changes
4. Run checks: `npm run build` (frontend) or `npx tsc --noEmit` (API)
5. Submit a pull request

### Code Style

- TypeScript for all code (frontend and backend)
- No unnecessary comments — code should be self-documenting
- Follow existing patterns in the codebase
- Mobile-first CSS (glassmorphic design system in `map.css`)

### Frontend Guidelines

- Keep components small and focused
- Use Material Symbols Outlined for all icons
- Follow the glassmorphic design system:
  - Use CSS variables: `var(--primary)`, `var(--accent)`, `var(--bg-glass)`, etc.
  - Use `backdrop-filter: blur()` for glass effects
  - Support dark/light theme via `[data-theme]` attribute
- All API calls go through `api.ts`
- Pages live in `src/pages/`, reusable UI in `src/components/`
- Custom map markers are SVGs in `public/`

### Backend Guidelines

- Each route group has its own file in `src/routes/`
- Use `jsonOk()` and `jsonError()` response helpers
- Rate limit write endpoints (add action to `ratelimit.ts`)
- Admin endpoints must check `auth.isAdmin`
- Master-admin-only endpoints must check `is_master`
- Log all write actions via `logActivity()` from `activity.ts`

## Content Contributions

### What to Add

- Street food stalls and carts
- Small local eateries and mess
- Underrated hidden gems loved by locals

### What NOT to Add

- Large restaurant chains
- Sponsored or promoted listings
- Fake or non-existent locations

## Reporting Issues

You can report problems through:

- **In-app**: Tap a spot → Report → select reason
- **GitHub Issues**: For bugs, feature requests, or improvements

## Community Values

- Respect local food culture
- Promote real discovery over popularity
- Keep the platform open and transparent
- No ads. No data sales. No promotions.

## Author

**Dharun Manivel** — mdharun96@gmail.com — [dha.run](https://dha.run)
