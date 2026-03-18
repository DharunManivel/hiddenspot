# HiddenSpot — Deployment Guide

## Local Development

### Prerequisites

- Node.js 18+
- npm

### Start Backend

```bash
cd hiddenspot-api
npm install
cp .dev.vars.example .dev.vars   # Edit with your secrets
npx wrangler d1 migrations apply d1-template-database --local
npm run dev
# API runs at http://127.0.0.1:8787
```

### Start Frontend

```bash
cd hiddenspot-web
npm install
npm run dev
# App runs at http://localhost:5173
# Proxies /api and /photos to the Worker automatically
```

### Verify Everything Works

1. Open http://localhost:5173
2. Map should load with custom food pin markers
3. Click "Add Spot" → tap map or search location → fill form → submit
4. The new spot marker should appear on the map

### Local Admin Setup

1. Create `hiddenspot-api/.dev.vars` with `ADMIN_SECRET=your-secret-here`
2. Restart the API server
3. In browser console: `localStorage.setItem('hs_admin_secret', 'your-secret-here')`
4. Refresh — admin shield icon appears in the top bar

---

## Production Deployment

### Overview

| Service | Provider | Purpose | Cost |
|---------|----------|---------|------|
| API (Worker) | Cloudflare Workers | Serverless backend | Free (100K req/day) |
| Database | Cloudflare D1 | SQLite at the edge | Free (5M reads/day) |
| Photos | Cloudflare R2 | Object storage | Free (10GB storage) |
| Frontend | Cloudflare Pages | Static site hosting | Free |
| Domain | GoDaddy (or any registrar) | Custom domain | ~$12/year |
| Auth | Google Cloud | OAuth login | Free |
| Location Search | Google Maps Platform | Places API (optional) | Free ($200/month credit) |

**Total estimated cost: $0–$12/year** (just the domain)

---

### Step 1: Cloudflare Setup

#### 1.1 Create Cloudflare Account
1. Go to https://dash.cloudflare.com
2. Sign up for a free account
3. Note your **Account ID** (shown on the dashboard sidebar)

#### 1.2 Install Wrangler CLI
```bash
npm install -g wrangler
wrangler login
```

#### 1.3 Create D1 Database
```bash
cd hiddenspot-api
npx wrangler d1 create hiddenspot-db
```
Copy the `database_id` from the output.

#### 1.4 Create R2 Bucket
```bash
npx wrangler r2 bucket create hiddenspot-photos
```

#### 1.5 Update wrangler.json
```json
{
  "name": "hiddenspot-api",
  "main": "src/index.ts",
  "compatibility_date": "2025-10-08",
  "d1_databases": [{
    "binding": "DB",
    "database_id": "YOUR_D1_DATABASE_ID",
    "database_name": "hiddenspot-db"
  }],
  "r2_buckets": [{
    "binding": "PHOTOS",
    "bucket_name": "hiddenspot-photos"
  }]
}
```

#### 1.6 Apply Migrations to Production
```bash
npx wrangler d1 migrations apply hiddenspot-db --remote
```

#### 1.7 Set Secrets
```bash
npx wrangler secret put ADMIN_SECRET
# Enter your admin secret when prompted

npx wrangler secret put GOOGLE_CLIENT_ID
# Enter your Google OAuth client ID when prompted

npx wrangler secret put GOOGLE_MAPS_KEY
# Enter your Google Maps API key (for Places search in the BACKEND).
# Optional — if not set, the API falls back to Nominatim (OpenStreetMap).
```

#### 1.8 Deploy the API Worker
```bash
npm run deploy
```
Your API is now live at: `https://hiddenspot-api.YOUR_SUBDOMAIN.workers.dev`

#### 1.9 Deploy the Frontend to Cloudflare Pages
```bash
cd hiddenspot-web

# Set the production API URL (if different domain)
# In src/api.ts, update API_BASE if needed

npm run build

npx wrangler pages deploy dist --project-name=hiddenspot
```

Your frontend is now live at: `https://hiddenspot.pages.dev`

---

### Step 2: Google Cloud Setup

#### 2.1 Create Google Cloud Project
1. Go to https://console.cloud.google.com
2. Create a new project: "HiddenSpot"
3. Enable the following APIs:
   - **Google Identity Services** (for OAuth login)
   - **Places API** (optional, for location search)

#### 2.2 Configure OAuth Consent Screen
1. Go to **APIs & Services → OAuth consent screen**
2. Choose "External" user type
3. Fill in:
   - App name: **HiddenSpot**
   - User support email: your email
   - Authorized domains: `hiddenspot.in`
   - Developer contact: your email
4. Add scopes: `email`, `profile`, `openid`
5. Publish the app (move out of "Testing" mode for public access)

#### 2.3 Create OAuth Client ID
1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth client ID**
3. Application type: **Web application**
4. Name: "HiddenSpot Web"
5. Authorized JavaScript origins:
   - `https://hiddenspot.in`
   - `https://www.hiddenspot.in`
   - `http://localhost:5173` (for local dev)
6. Authorized redirect URIs:
   - `https://hiddenspot.in`
   - `https://www.hiddenspot.in`
   - `http://localhost:5173`
7. Copy the **Client ID**

#### 2.4 Create Maps API Key (Optional, backend only)
1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → API key**
3. Restrict the key:
   - Application restrictions: **None** (the key is used server-side in the Worker)
   - API restrictions: **Places API** only
4. Copy the API key

#### 2.5 Set Environment Variables

**Frontend** — create `hiddenspot-web/.env.production`:
```
VITE_GOOGLE_CLIENT_ID=YOUR_OAUTH_CLIENT_ID
```

**Backend** — set via Wrangler secrets:
- `GOOGLE_CLIENT_ID` (OAuth client ID)
- `GOOGLE_MAPS_KEY` (Places API key, optional)

---

### Step 3: GoDaddy Domain Setup

#### 3.1 Buy a Domain
1. Go to https://www.godaddy.com
2. Search and purchase your domain (e.g., `hiddenspot.in`)

#### 3.2 Add Domain to Cloudflare
1. In Cloudflare dashboard, click **Add a Site**
2. Enter your domain name
3. Choose the **Free** plan
4. Cloudflare will scan existing DNS records

#### 3.3 Change Nameservers at GoDaddy
1. Cloudflare will give you two nameservers (e.g., `ada.ns.cloudflare.com`)
2. Go to GoDaddy → **My Products → DNS → Nameservers**
3. Click **Change Nameservers → Enter my own nameservers**
4. Enter the two Cloudflare nameservers
5. Save — DNS propagation takes 10–60 minutes

#### 3.4 Configure DNS in Cloudflare

**For the frontend (Cloudflare Pages):**
1. Go to **Workers & Pages → hiddenspot**
2. Click **Custom domains → Set up a custom domain**
3. Enter: `hiddenspot.in` (and optionally `www.hiddenspot.in`)
4. Cloudflare automatically creates the DNS CNAME record

**For the API (Workers route):**
1. Go to **DNS → Records**
2. Add a CNAME record:
   - Name: `api` (creates `api.hiddenspot.in`)
   - Target: `hiddenspot-api.YOUR_SUBDOMAIN.workers.dev`
   - Proxy status: **Proxied** (orange cloud)
3. Go to **Workers & Pages → hiddenspot-api → Triggers**
4. Add route: `api.hiddenspot.in/*`

Or use a Workers Route on the main domain:
1. Go to **Workers Routes**
2. Add route: `hiddenspot.in/api/*` → `hiddenspot-api`

#### 3.5 Enable SSL
- Cloudflare automatically provisions SSL
- Go to **SSL/TLS → Overview** → set to **Full (strict)**

#### 3.6 Update CORS for Production
In `hiddenspot-api/src/cors.ts`, restrict the origin:
```typescript
"Access-Control-Allow-Origin": "https://hiddenspot.in"
```

#### 3.7 Update Frontend API Base
If the API is on the same domain (via Workers route), keep `/api/v1`.

If on a subdomain (`api.hiddenspot.in`):
```typescript
const API_BASE = 'https://api.hiddenspot.in/api/v1'
```

---

### Step 4: Set Up Master Admin

After deployment, set your user as master admin:

```bash
# Find your user ID (after first Google login)
npx wrangler d1 execute hiddenspot-db --remote --command \
  "SELECT id, email FROM users WHERE email = 'your-email@gmail.com'"

# Set as master admin
npx wrangler d1 execute hiddenspot-db --remote --command \
  "UPDATE users SET is_admin = 1, is_master = 1 WHERE email = 'your-email@gmail.com'"
```

---

## Production Checklist

### Cloudflare
- [ ] D1 database created and ID in `wrangler.json`
- [ ] R2 bucket created (`hiddenspot-photos`)
- [ ] Migrations applied remotely
- [ ] `ADMIN_SECRET` secret set
- [ ] `GOOGLE_CLIENT_ID` secret set
- [ ] Worker deployed and responding
- [ ] Frontend built and deployed to Pages
- [ ] Custom domain connected
- [ ] SSL enabled (Full strict)
- [ ] CORS restricted to production domain

### Google Cloud
- [ ] Project created
- [ ] OAuth consent screen published
- [ ] OAuth Client ID created with correct origins
- [ ] Maps API key created (optional; backend only) and restricted to Places API
- [ ] `VITE_GOOGLE_CLIENT_ID` set in frontend .env.production
- [ ] `GOOGLE_MAPS_KEY` set in Worker secrets (optional)

### GoDaddy
- [ ] Domain purchased
- [ ] Nameservers changed to Cloudflare
- [ ] DNS propagated (check with `dig hiddenspot.in NS`)

### Post-Deploy
- [ ] Master admin set up
- [ ] Photo upload tested
- [ ] Google login tested
- [ ] Add spot tested (map tap + location search)
- [ ] Admin dashboard accessible
- [ ] Activity log recording actions

---

## Maintenance

### Database Backups
```bash
npx wrangler d1 export hiddenspot-db --remote --output backup.sql
```

### View Logs
```bash
npx wrangler tail hiddenspot-api
```

### Update Deployment
```bash
# Backend
cd hiddenspot-api
npm run deploy

# Frontend
cd hiddenspot-web
npm run build
npx wrangler pages deploy dist --project-name=hiddenspot
```

### New Migrations
1. Create a new SQL file in `migrations/`
2. Apply locally: `npx wrangler d1 migrations apply d1-template-database --local`
3. Apply production: `npx wrangler d1 migrations apply hiddenspot-db --remote`
