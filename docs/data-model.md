# HiddenSpot — Data Model

All data is stored in Cloudflare D1 (SQLite). Migrations live in `hiddenspot-api/migrations/` (0001–0005).

## Entity Relationship

```
users ──< comments
  │
  └──< reports

spots ──< spot_dishes
  │──< photos
  │──< comments
  │──< reports
  └──< trail_spots >── trails

activity_log (standalone audit table)
rate_limits (standalone)
```

## Tables

### spots

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID generated on creation |
| name | TEXT NOT NULL | Spot name |
| lat | REAL NOT NULL | Latitude |
| lng | REAL NOT NULL | Longitude |
| city | TEXT | City name |
| price_range | TEXT | e.g. "₹10-20" |
| created_by_device | TEXT | Device ID of anonymous creator |
| created_by_user | TEXT | User ID if authenticated |
| status | TEXT | `active` (default), `hidden`, `duplicate` |
| created_at | TEXT | ISO timestamp |
| updated_at | TEXT | ISO timestamp, set by application on edits |

### spot_dishes

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| spot_id | TEXT FK | References spots.id |
| dish_name | TEXT NOT NULL | Name of the must-try dish |

### photos

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| spot_id | TEXT FK | References spots.id |
| image_url | TEXT NOT NULL | Path to R2 object (e.g. `/photos/spots/...`) |
| uploaded_by_device | TEXT | Device ID |
| uploaded_by_user | TEXT | User ID |
| created_at | TEXT | ISO timestamp |

### comments

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| spot_id | TEXT FK | References spots.id |
| user_id | TEXT FK | References users.id (auth required) |
| comment | TEXT NOT NULL | Comment text |
| created_at | TEXT | ISO timestamp |

### users

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| google_id | TEXT UNIQUE | Google OAuth subject ID |
| name | TEXT | Display name |
| email | TEXT | Email address |
| avatar | TEXT | Google profile picture URL |
| is_admin | INTEGER | `0` = user, `1` = admin |
| is_master | INTEGER | `0` = regular admin, `1` = master admin (can manage admins) |
| created_at | TEXT | ISO timestamp |

### reports

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| spot_id | TEXT FK | References spots.id |
| user_id | TEXT | Reporting user (optional) |
| device_id | TEXT | Reporting device |
| reason | TEXT | `fake`, `duplicate`, `incorrect location`, `closed permanently` |
| status | TEXT | `open` (default), `resolved` |
| created_at | TEXT | ISO timestamp |

### activity_log

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID (`act_` prefix) |
| action | TEXT NOT NULL | Action name (e.g. `add_spot`, `hide_spot`) |
| detail | TEXT | Human-readable detail |
| device_id | TEXT | Device that performed the action |
| user_id | TEXT | User that performed the action |
| user_agent | TEXT | Browser user agent string |
| ip_address | TEXT | Request IP address |
| target_type | TEXT | `spot`, `comment`, `dish`, `report`, `admin` |
| target_id | TEXT | ID of the affected entity |
| created_at | TEXT | ISO timestamp (auto-set) |

### trails

| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | UUID |
| name | TEXT NOT NULL | Trail name |
| description | TEXT | Description |
| city | TEXT | City |
| created_by | TEXT | Creator user ID |
| created_at | TEXT | ISO timestamp |

### trail_spots

| Column | Type | Notes |
|--------|------|-------|
| trail_id | TEXT FK PK | References trails.id |
| spot_id | TEXT FK PK | References spots.id |
| position | INTEGER | Order in trail |

### rate_limits

| Column | Type | Notes |
|--------|------|-------|
| key | TEXT PK | Device ID or user ID |
| action | TEXT PK | e.g. `add_spot`, `upload_photo`, `add_dish` |
| date | TEXT PK | Date string (YYYY-MM-DD) |
| count | INTEGER | Current count for the day |

## Indexes

```sql
idx_spots_lat_lng           ON spots(lat, lng)
idx_spots_city              ON spots(city)
idx_photos_spot             ON photos(spot_id)
idx_comments_spot           ON comments(spot_id)
idx_reports_status          ON reports(status)
idx_spot_dishes_spot        ON spot_dishes(spot_id)
idx_activity_log_created    ON activity_log(created_at)
idx_activity_log_action     ON activity_log(action)
idx_activity_log_device     ON activity_log(device_id)
idx_activity_log_user       ON activity_log(user_id)
```
