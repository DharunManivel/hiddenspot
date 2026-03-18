const API_BASE = '/api/v1'

/**
 * Resolve a photo URL from the API to a serveable URL.
 * In production, `/photos/...` is served by the SPA (Cloudflare Pages),
 * so we route through the API path `/api/v1/photos/file/...` instead.
 */
export function resolvePhotoUrl(imageUrl: string): string {
  if (!imageUrl) return imageUrl
  // Convert /photos/spots/... to /api/v1/photos/file/spots/...
  if (imageUrl.startsWith('/photos/')) {
    return `${API_BASE}/photos/file/${imageUrl.slice('/photos/'.length)}`
  }
  return imageUrl
}

// --- Types ---

export interface SpotSummary {
  id: string
  name: string
  lat: number
  lng: number
  city?: string
  price_range?: string
  photo?: string
  mustTry?: string
}

export interface DishItem {
  id: string
  name: string
}

export interface SpotDetail extends Omit<SpotSummary, 'mustTry'> {
  created_at?: string
  updated_at?: string
  mustTry: DishItem[]
  photos: { id: string; image_url: string; created_at: string }[]
  comments: {
    id: string
    comment: string
    created_at: string
    user_id?: string
    name?: string
    avatar?: string
  }[]
}

export interface Trail {
  id: string
  name: string
  description?: string
  city?: string
  stop_count?: number
}

export interface TrailDetail extends Trail {
  spots: (SpotSummary & { position: number })[]
}

export interface Leader {
  id: string
  name: string
  avatar?: string
  spots: number
  photos: number
  comments: number
  score: number
}

export interface UserInfo {
  id: string
  name: string
  email: string
  avatar?: string
  is_admin: number
  is_master?: number
  created_at: string
}

// --- Helpers ---

function getDeviceId(): string {
  let id = localStorage.getItem('hs_device_id')
  if (!id) {
    id = `dev_${crypto.randomUUID().slice(0, 16)}`
    localStorage.setItem('hs_device_id', id)
  }
  return id
}

function getAuthToken(): string | null {
  return localStorage.getItem('hs_auth_token')
}

function getAdminSecret(): string | null {
  return localStorage.getItem('hs_admin_secret')
}

export function setAdminSecret(secret: string) {
  localStorage.setItem('hs_admin_secret', secret)
}

export function clearAdminSecret() {
  localStorage.removeItem('hs_admin_secret')
}

function headers(): Record<string, string> {
  const h: Record<string, string> = {
    'x-device-id': getDeviceId(),
  }
  const token = getAuthToken()
  if (token) h['Authorization'] = `Bearer ${token}`
  const adminSecret = getAdminSecret()
  if (adminSecret) h['x-admin-secret'] = adminSecret
  return h
}

async function api<T>(
  path: string,
  opts: RequestInit = {},
): Promise<{ success: boolean; data?: T; error?: string }> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: { ...headers(), ...(opts.headers as Record<string, string> ?? {}) },
  })
  return res.json()
}

// --- Spots ---

export async function fetchViewportSpots(bounds: {
  minLat: number
  maxLat: number
  minLng: number
  maxLng: number
}): Promise<SpotSummary[]> {
  const params = new URLSearchParams({
    minLat: bounds.minLat.toString(),
    maxLat: bounds.maxLat.toString(),
    minLng: bounds.minLng.toString(),
    maxLng: bounds.maxLng.toString(),
  })
  const res = await api<{ spots: SpotSummary[] }>(`/spots?${params}`)
  return res.data?.spots ?? []
}

export async function fetchSpotDetail(id: string): Promise<SpotDetail | null> {
  const res = await api<SpotDetail>(`/spots/${id}`)
  return res.data ?? null
}

export async function addSpot(body: {
  name: string
  lat: number
  lng: number
  city?: string
  mustTry?: string
  priceRange?: string
}): Promise<{ spotId?: string; error?: string }> {
  const dishes = body.mustTry
    ? body.mustTry.split(',').map((d) => d.trim()).filter(Boolean)
    : []
  const res = await api<{ spotId: string }>('/spots', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      ...body,
      mustTry: dishes,
    }),
  })
  if (res.success) return { spotId: res.data?.spotId }
  return { error: res.error }
}

export async function addDishToSpot(
  spotId: string,
  dishName: string,
): Promise<{ success: boolean; error?: string }> {
  const res = await api(`/spots/${spotId}/dishes`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ dishName }),
  })
  return { success: !!res.success, error: res.error }
}

export async function searchSpots(query: string): Promise<SpotSummary[]> {
  if (query.trim().length < 2) return []
  const params = new URLSearchParams({ q: query.trim() })
  const res = await api<{ spots: SpotSummary[] }>(`/spots/search?${params}`)
  return res.data?.spots ?? []
}

export interface PlaceResult {
  name: string
  displayName: string
  lat: number
  lng: number
  city: string
}

export async function searchPlaces(query: string): Promise<{ places: PlaceResult[]; provider?: string }> {
  if (query.trim().length < 3) return { places: [] }
  const params = new URLSearchParams({ q: query.trim() })
  const res = await api<{ places: PlaceResult[]; provider?: string }>(`/places/search?${params}`)
  return { places: res.data?.places ?? [], provider: res.data?.provider }
}

export async function fetchTrending(): Promise<SpotSummary[]> {
  const res = await api<{ spots: SpotSummary[] }>('/spots/trending')
  return res.data?.spots ?? []
}

export async function fetchRandom(
  lat: number,
  lng: number,
): Promise<SpotSummary | null> {
  const res = await api<SpotSummary>(
    `/spots/random?lat=${lat}&lng=${lng}`,
  )
  return res.data ?? null
}

// --- Comments ---

export async function addComment(
  spotId: string,
  comment: string,
): Promise<{ success: boolean; error?: string }> {
  const res = await api('/comments', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ spotId, comment }),
  })
  return { success: !!res.success, error: res.error }
}

// --- Photos ---

export async function uploadPhoto(
  spotId: string,
  file: File,
): Promise<{ url?: string; error?: string }> {
  const form = new FormData()
  form.append('spotId', spotId)
  form.append('image', file)
  const res = await api<{ url: string }>('/photos', {
    method: 'POST',
    body: form,
  })
  if (res.success) return { url: res.data?.url }
  return { error: res.error }
}

// --- Reports ---

export async function reportSpot(
  spotId: string,
  reason: string,
): Promise<{ success: boolean; error?: string }> {
  const res = await api('/reports', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ spotId, reason }),
  })
  return { success: !!res.success, error: res.error }
}

// --- Trails ---

export async function fetchTrails(): Promise<Trail[]> {
  const res = await api<{ trails: Trail[] }>('/trails')
  return res.data?.trails ?? []
}

export async function fetchTrailDetail(
  id: string,
): Promise<TrailDetail | null> {
  const res = await api<TrailDetail>(`/trails/${id}`)
  return res.data ?? null
}

// --- Leaderboard ---

export async function fetchLeaderboard(): Promise<Leader[]> {
  const res = await api<{ leaders: Leader[] }>('/leaderboard')
  return res.data?.leaders ?? []
}

// --- Auth ---

export async function fetchMe(): Promise<UserInfo | null> {
  const res = await api<UserInfo>('/auth/me')
  return res.data ?? null
}

export function setAuthToken(token: string) {
  localStorage.setItem('hs_auth_token', token)
}

export function clearAuth() {
  localStorage.removeItem('hs_auth_token')
}

export async function deleteAccount(): Promise<boolean> {
  const res = await api('/auth/me', { method: 'DELETE' })
  if (res.success) {
    clearAuth()
    return true
  }
  return false
}

// --- Admin ---

export async function fetchAdminStats() {
  const res = await api<{
    activeSpots: number
    hiddenSpots: number
    openReports: number
    totalUsers: number
  }>('/admin/stats')
  return res.data
}

export async function fetchAdminReports(status = 'open') {
  const res = await api<{
    reports: {
      id: string
      spot_id: string
      reason: string
      status: string
      created_at: string
      spot_name: string
      spot_city: string
    }[]
  }>(`/admin/reports?status=${status}`)
  return res.data?.reports ?? []
}

export async function resolveReport(id: string) {
  return api(`/admin/reports/${id}/resolve`, { method: 'POST' })
}

export async function fetchAdminSpots(query = '', status = 'active') {
  const params = new URLSearchParams({ q: query, status })
  const res = await api<{
    spots: {
      id: string
      name: string
      city: string
      status: string
      created_at: string
      report_count: number
    }[]
  }>(`/admin/spots?${params}`)
  return res.data?.spots ?? []
}

export async function hideSpot(id: string) {
  return api(`/admin/spots/${id}/hide`, { method: 'POST' })
}

export async function unhideSpot(id: string) {
  return api(`/admin/spots/${id}/unhide`, { method: 'POST' })
}

export async function markDuplicate(id: string) {
  return api(`/admin/spots/${id}/duplicate`, { method: 'POST' })
}

export async function deleteSpotAdmin(id: string) {
  return api(`/admin/spots/${id}`, { method: 'DELETE' })
}

export async function editSpotAdmin(id: string, data: { name?: string; city?: string; price_range?: string }) {
  return api(`/admin/spots/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function deleteCommentAdmin(id: string) {
  return api(`/admin/comments/${id}`, { method: 'DELETE' })
}

export async function adminReplyComment(spotId: string, comment: string, replyTo?: string) {
  return api('/admin/comments', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ spotId, comment, replyTo }),
  })
}

export async function deleteDishAdmin(id: string) {
  return api(`/admin/dishes/${id}`, { method: 'DELETE' })
}

export async function fetchAdminUsers(query = '') {
  const params = new URLSearchParams({ q: query })
  const res = await api<{
    users: {
      id: string
      name: string
      email: string
      avatar?: string
      is_admin: number
      is_master: number
      created_at: string
      spot_count: number
      comment_count: number
      photo_count: number
    }[]
  }>(`/admin/users?${params}`)
  return res.data?.users ?? []
}

export interface ActivityLogEntry {
  id: string
  action: string
  detail?: string
  device_id?: string
  user_id?: string
  user_agent?: string
  ip_address?: string
  target_type?: string
  target_id?: string
  created_at: string
  user_name?: string
  user_email?: string
  user_avatar?: string
}

export async function fetchActivityLog(opts: { action?: string; device_id?: string; limit?: number; offset?: number } = {}) {
  const params = new URLSearchParams()
  if (opts.action) params.set('action', opts.action)
  if (opts.device_id) params.set('device_id', opts.device_id)
  if (opts.limit) params.set('limit', String(opts.limit))
  if (opts.offset) params.set('offset', String(opts.offset))
  const res = await api<{ activities: ActivityLogEntry[]; total: number; limit: number; offset: number }>(`/admin/activity?${params}`)
  return res.data ?? { activities: [], total: 0, limit: 50, offset: 0 }
}

export async function fetchAdminList() {
  const res = await api<{
    admins: { id: string; name: string; email: string; avatar?: string; is_master: number; created_at: string }[]
  }>('/admin/admins')
  return res.data?.admins ?? []
}

export async function addAdminByEmail(email: string) {
  return api('/admin/admins', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email }),
  })
}

export async function removeAdmin(id: string) {
  return api(`/admin/admins/${id}`, { method: 'DELETE' })
}
