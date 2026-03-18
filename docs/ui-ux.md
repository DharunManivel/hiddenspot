# HiddenSpot — UI/UX Blueprint

This document defines the UI and UX standards for HiddenSpot. All contributors and AI tools must follow these guidelines.

## Core UX Philosophy

### 1. Map First

The map is the **home screen** and primary interface. Users discover food within 5 seconds of opening the app.

```
User opens site → Map loads → Custom food markers visible → Tap marker → View food
```

No landing pages or splash screens that hide the map.

### 2. Zero Friction Discovery

Users discover food **without searching**. Custom orange food pin markers immediately reveal the place name, must-try dish, and a photo.

### 3. Exploration Driven

The UX feels like a treasure hunt. Features like Surprise Me, Trending, and Food Trails encourage exploration over search.

### 4. Authenticity First

Each spot shows authenticity signals: photo, must-try dish, comments, contributor. No ratings — discovery over reviews.

---

## Design System (Glassmorphic)

HiddenSpot uses a **glassmorphic design system** with frosted glass effects, smooth transitions, and support for dark/light themes.

### Colors

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| Primary | `#f4a462` | `#f4a462` | Action buttons, highlights |
| Accent | `#0ea5e9` | `#38bdf8` | Links, secondary actions |
| Background | `#f8f7f6` | `#0f172a` | Page background |
| Glass BG | `rgba(255,255,255,0.75)` | `rgba(30,41,59,0.85)` | Cards, sheets, navigation |
| Text Primary | `#1e293b` | `#f1f5f9` | Body text |
| Text Muted | `#64748b` | `#94a3b8` | Secondary text |

### Glass Effects

```css
backdrop-filter: blur(20px);
-webkit-backdrop-filter: blur(20px);
background: var(--bg-glass);
border: 1px solid var(--border-glass);
```

Applied to: top bar, bottom nav, bottom sheets, search bar, cards, FABs.

### Theme Toggle

- Light/dark toggle in the top bar
- Persisted to `localStorage`
- `[data-theme="dark"]` CSS attribute on `<html>`
- Smooth transition on toggle (0.35s)

### Typography

- Font: System font stack
- Icons: **Material Symbols Outlined** (Google Fonts)

### Custom Map Markers

- **Spot marker**: Orange food pin SVG (`/marker.svg`) — gradient from `#f4a462` to `#d95b3a` with food emoji
- **New spot marker**: Blue pin SVG (`/marker-new.svg`) — gradient from `#38bdf8` to `#0284c7`
- Both have drop shadows and ground ellipse for depth

### Components

| Component | Pattern |
|-----------|---------|
| Navigation | Fixed bottom nav with glassmorphic backdrop, 5 tabs |
| Spot interactions | Bottom sheets with smooth slide-up/down animation |
| Cards | Glassmorphic with `backdrop-filter: blur()`, rounded corners |
| Buttons | Primary = orange/saffron tinted glass, Accent = blue tinted glass |
| FABs | Tinted glassmorphic, centered bottom above nav |
| Search | Glassmorphic search bar in map overlay |

### Layout

```
┌─────────────────────────┐
│  Top Bar (logo + icons) │  ← Glassmorphic
├─────────────────────────┤
│                         │
│       Map Canvas        │  ← Custom food markers
│     (full viewport)     │
│                         │
├─────────────────────────┤
│  [+ Add Spot] [🎲 ]    │  ← Tinted glass FABs
├─────────────────────────┤
│  🗺 Map  🔥 Trend  📍  │  ← Glassmorphic bottom nav
└─────────────────────────┘
```

### Animations

| Animation | Use |
|-----------|-----|
| `sheetSlideUp` | Bottom sheet entry |
| `sheetSlideDown` | Bottom sheet exit |
| `fadeOut` | Backdrop dismiss |
| `pageEnter` | Page transition (20px slide + fade) |
| `spin` | Loading indicators |

---

## Mobile-First Design

Most users access on mobile. Design priorities:

- Touch-friendly (min 44px tap targets)
- Large tap areas
- Bottom sheets instead of popups
- Minimal text input
- Desktop is secondary

---

## Key Interactions

### Add Spot Flow

**Must take under 10 seconds.**

1. Tap "Add Spot" FAB → enters add mode
2. Options appear: **Search a place** (Google Places / Nominatim) or **tap on the map**
3. If searching: results auto-fill spot name and city
4. If tapping: marker placed at tap point
5. Bottom sheet slides up with pre-filled form: Name, Must-try Dishes (comma-separated), City, Price Range
6. Logged-in users can also add a comment/tip at this step
7. Submit → navigates to the new spot's detail page

### Marker Tap → Popup

Tapping a custom food pin shows a popup with:
- Spot name and city
- Must-try dish
- "View details" link → navigates to detail page

### Spot Detail Page

- Spot name, city, timestamps (browser timezone)
- Must-try dish tags with "+ Add must-try dish" button
- Photo gallery
- Comments section (Google Sign-In required)
- Admin controls (delete dish, delete comment, reply)

### Location Search

- Google Places API if the backend is configured with `GOOGLE_MAPS_KEY`
- Falls back to Nominatim (OpenStreetMap) if no key
- Results show name, city, and clickable items
- Selecting a result auto-fills name and city in the Add Spot form

### Photo Upload

Upload triggers camera or gallery. Preview before upload.

### Comments

Requires Google login. Shows Google Sign-In button if not logged in. Simple text input. Shows commenter name and timestamp.

### Search

Search bar at top of map overlay. Debounced (250ms). Searches spot names, dish names, city names. Results dropdown links to spot details.

---

## Page-Level UX

### Trending Page

- Grid of spot cards ranked by recent activity
- Each card shows photo, name, city, must-try dishes
- Smooth page enter animation

### Food Trails Page

- List of curated trails with name, description, spot count
- Trail detail shows ordered stops

### Leaderboard Page

- #1 contributor featured prominently
- Remaining in numbered list with avatar, name, stats

### About / Guidelines Pages

- Trust badges: Open Source, No Ads, No Data Sales
- Info cards explaining app principles
- Author details

### Admin Dashboard

- Tabbed: Overview, Spots, Reports (all admins) + Activity, Users, Admins (master only)
- Access via admin shield icon in top bar (visible only to admins)
- Glassmorphic cards and panels

---

## Error UX

| Scenario | Message |
|----------|---------|
| Rate limit hit | "You've reached the limit. Sign in to add more." |
| Network error | "Couldn't connect. Please try again." |
| Empty search | "No spots found. Try a different search." |

Messages should be friendly and helpful, never technical.

---

## Performance UX

- Viewport loading (only fetch visible spots)
- Debounced map events (300ms)
- Minimal API payloads
- Custom SVG markers (lightweight)
- Progressive loading

The map must always feel responsive.
