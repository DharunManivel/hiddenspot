# HiddenSpot — API Reference

Base path: `/api/v1`

All responses follow: `{ "success": boolean, "data"?: T, "error"?: string }`

## Authentication

| Mode | Header | Use Case |
|------|--------|----------|
| Anonymous | `x-device-id: <device_id>` | Add spots, upload photos |
| Authenticated | `Authorization: Bearer <google_token>` | Comments, leaderboard, higher limits |
| Admin | `x-admin-secret: <secret>` | Admin endpoints without Google login |

## Rate Limits

| Action | Anonymous | Authenticated |
|--------|-----------|---------------|
| Add Spot | 3/day | 10/day |
| Upload Photo | 10/day | 30/day |
| Comment | — | 20/day |
| Add Dish | 10/day | 30/day |

Admins bypass all rate limits.

---

## Spots

### Get Spots (Viewport)

```
GET /api/v1/spots?minLat=11.6&maxLat=11.8&minLng=78.1&maxLng=78.3&limit=100
```

Response: `{ "spots": [{ id, name, lat, lng, city, photo, mustTry }] }`

### Search Spots

```
GET /api/v1/spots/search?q=tea&limit=20
```

Searches spot names, city names, and dish names. Minimum 2 characters.

### Get Spot Details

```
GET /api/v1/spots/{id}
```

Response includes:
- `mustTry[]` — array of `{ id, dish_name }`
- `photos[]` — array with image URLs
- `comments[]` — array with user info and `user_id`
- `created_at` — creation timestamp
- `updated_at` — last edit timestamp (nullable)

### Add Spot

```
POST /api/v1/spots
Content-Type: application/json

{
  "name": "Murugan Tea Stall",
  "lat": 11.664,
  "lng": 78.146,
  "city": "Salem",
  "mustTry": ["Ginger Tea", "Vadai"],
  "priceRange": "₹10-20"
}
```

The `mustTry` field accepts an array of dish names. Multiple dishes can be added in one request.

### Add Dish to Existing Spot

```
POST /api/v1/spots/{id}/dishes
Content-Type: application/json

{ "dishName": "Filter Coffee" }
```

### Get Trending

```
GET /api/v1/spots/trending
```

### Surprise Me (Random)

```
GET /api/v1/spots/random?lat=11.66&lng=78.14&radius=0.1
```

---

## Photos

### Upload Photo

```
POST /api/v1/photos
Content-Type: multipart/form-data

spotId=spot_123
image=<file>
```

Photos are stored in R2 and served at `/photos/spots/{spotId}/{filename}`.

---

## Comments

### Add Comment (auth required)

```
POST /api/v1/comments
Content-Type: application/json

{ "spotId": "spot_123", "comment": "Best tea after 10pm" }
```

Admin users authenticated via `x-admin-secret` can also post comments. These are attributed to a system "Admin" user.

---

## Reports

### Report a Spot

```
POST /api/v1/reports
Content-Type: application/json

{ "spotId": "spot_123", "reason": "fake" }
```

Reasons: `fake`, `duplicate`, `incorrect location`, `closed permanently`.

---

## Trails

### List Trails

```
GET /api/v1/trails
```

### Get Trail Details

```
GET /api/v1/trails/{id}
```

---

## Leaderboard

```
GET /api/v1/leaderboard
```

Scoring: Spot added = 5 pts, Photo = 2 pts, Comment = 1 pt.

---

## Auth

### Get Current User

```
GET /api/v1/auth/me
```

Returns user profile including `is_admin` and `is_master` flags. If authenticated via `x-admin-secret`, returns a synthetic admin user with `is_master: 1`.

### Delete Account

```
DELETE /api/v1/auth/me
```

---

## Admin Endpoints

All require admin auth (`x-admin-secret` header or `is_admin = 1` user).

### Dashboard & Reports (All Admins)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/admin/stats` | Dashboard statistics |
| `GET` | `/admin/reports?status=open` | List reports |
| `POST` | `/admin/reports/{id}/resolve` | Resolve report |

### Spot Management (All Admins)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/admin/spots?q=&status=` | Search/filter spots |
| `PATCH` | `/admin/spots/{id}` | Edit spot `{ name?, city?, price_range? }` |
| `POST` | `/admin/spots/{id}/hide` | Hide spot |
| `POST` | `/admin/spots/{id}/unhide` | Unhide spot |
| `POST` | `/admin/spots/{id}/duplicate` | Mark as duplicate |
| `DELETE` | `/admin/spots/{id}` | Permanently delete spot + photos, comments, dishes |

### Comment & Dish Moderation (All Admins)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `DELETE` | `/admin/comments/{id}` | Delete a comment |
| `POST` | `/admin/comments` | Admin reply `{ spotId, comment, replyTo? }` |
| `DELETE` | `/admin/dishes/{id}` | Remove a must-try dish |

### Activity Log (Master Admin Only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/admin/activity?action=&device_id=&limit=30&offset=0` | Activity log with filters |

### User & Admin Management (Master Admin Only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/admin/users?q=` | Browse all users |
| `GET` | `/admin/admins` | List admins (shows `is_master`) |
| `POST` | `/admin/admins` | Add admin `{ "email": "..." }` |
| `DELETE` | `/admin/admins/{id}` | Remove admin (cannot remove master) |

---

## Health Check

```
GET /api/v1/health
```

Response: `{ "success": true, "data": { "status": "ok" } }`
