# HiddenSpot — Product Guide

## Mission

Build a community-driven map to discover **hidden local food spots** — street stalls, tea shops, small mess, and underrated eateries that locals love but tourists rarely find.

The platform prioritizes **authentic discovery**, not reviews or ratings.

## Core Goals

- **User friendly** — adding a spot takes under 10 seconds
- **Genuine and trustworthy** — no paid listings, no promotions
- **Low spam** — rate limiting, community reporting
- **Community driven** — users add spots, photos, comments
- **Low cost** — serverless Cloudflare infrastructure (near-free at low scale)

## What HiddenSpot Is

- A discovery map for hidden food spots
- Focus on must-try dishes (not menus or ratings)
- Community contributed spots and photos
- 100% open source and non-profit

## What HiddenSpot Is NOT

- Not a review or rating platform (no stars, no scores)
- No paid promotions or sponsored listings
- No advertisements or data selling
- Not a complaint platform

## Product Principles

### Discovery First
Every spot focuses on: **location**, **must-try dish**, and **photo**. No menus, no ratings, no price comparisons.

### Low Friction Contributions
Adding a spot: Search location or tap map → name → must-try dish → submit. Under 10 seconds.

### Mobile First
Map-first interface with bottom sheets, glassmorphic design, and smooth transitions.

### Transparency
Info icons and trust badges throughout. Clear messaging that the app is open source, spam-free, no data selling.

### Non-Commercial
Zero advertisements. Zero paid listings. Open source forever.

## Features

### Discovery
| Feature | Description |
|---------|-------------|
| **Map** | Full-screen Leaflet map with custom food pin markers and viewport-based loading |
| **Search** | Find spots by name, dish, or city |
| **Trending** | Spots ranked by engagement (comments + photos) |
| **Surprise Me** | Random spot discovery nearby |
| **Food Trails** | Curated multi-stop food routes |

### Contributions
| Feature | Description |
|---------|-------------|
| **Add Spot** | Tap map or search location → fill details → done |
| **Location Search** | Google Places API (with key) or Nominatim (free), auto-fills name & city |
| **Photos** | Upload photos to any spot (stored in R2) |
| **Comments** | Share tips (requires Google login), available while adding spot |
| **Must-try Dishes** | Add dishes to any spot, comma-separated input |
| **Leaderboard** | Top contributors ranked by spots, photos, comments |

### Design
| Feature | Description |
|---------|-------------|
| **Glassmorphic UI** | Frosted glass cards, smooth transitions, tinted buttons |
| **Dark/Light Theme** | Toggle anytime, persisted |
| **Custom Markers** | Orange food pin (spots), blue pin (new spot) |
| **PWA** | Installable on mobile |
| **Animations** | Bottom sheet slide, page enter, smooth exits |

### Admin & Moderation
| Feature | Description |
|---------|-------------|
| **Dashboard** | Overview stats, spot management, report handling |
| **Activity Log** | Complete audit trail (master admin only) |
| **Users** | Browse all users with stats (master admin only) |
| **Admin Management** | Add/remove admins by email (master admin only) |
| **Spot Editing** | Edit name, city; hide/unhide/delete/duplicate |
| **Comment Moderation** | Delete comments, reply as admin |
| **Dish Moderation** | Remove must-try dishes |
| **Master Admin** | Protected role, can't be removed |
| **Timestamps** | Created/updated shown in browser timezone |

## Target Users

- Local food enthusiasts exploring their own city
- Travelers looking for authentic local food (not tourist traps)
- Food bloggers documenting hidden gems
- Communities wanting to preserve local food culture
