import { useEffect, useState, useContext } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchAdminStats,
  fetchAdminReports,
  fetchAdminSpots,
  fetchAdminUsers,
  fetchActivityLog,
  resolveReport,
  hideSpot,
  unhideSpot,
  markDuplicate,
  deleteSpotAdmin,
  editSpotAdmin,
  fetchAdminList,
  addAdminByEmail,
  removeAdmin,
  type ActivityLogEntry,
} from '../api'
import { BackHeader } from '../components/Layout'
import { AuthContext } from '../App'

type Tab = 'overview' | 'spots' | 'reports' | 'activity' | 'users' | 'admins'

export function AdminPage() {
  const { user } = useContext(AuthContext)
  const [tab, setTab] = useState<Tab>('overview')

  if (!user?.is_admin) {
    return (
      <div className="hs-root">
        <BackHeader title="Admin" />
        <div className="hs-page hs-empty">
          <span className="material-symbols-outlined" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem', color: 'var(--error)' }}>lock</span>
          You are not authorized to access this page.
        </div>
      </div>
    )
  }

  const isMaster = !!user?.is_master || user?.id === 'admin_secret'

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: 'overview', label: 'Overview', icon: 'dashboard' },
    { key: 'spots', label: 'Spots', icon: 'restaurant' },
    { key: 'reports', label: 'Reports', icon: 'flag' },
    ...(isMaster ? [
      { key: 'activity' as Tab, label: 'Activity', icon: 'history' },
      { key: 'users' as Tab, label: 'Users', icon: 'group' },
      { key: 'admins' as Tab, label: 'Admins', icon: 'shield_person' },
    ] : []),
  ]

  return (
    <div className="hs-root">
      <BackHeader title="Admin Dashboard" />
      <div style={{
        display: 'flex',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '0 0.5rem',
        overflowX: 'auto',
      }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1,
              padding: '0.65rem 0.25rem',
              border: 'none',
              background: 'none',
              fontFamily: 'inherit',
              fontWeight: 600,
              fontSize: '0.7rem',
              cursor: 'pointer',
              borderBottom: tab === t.key ? '2px solid var(--accent)' : '2px solid transparent',
              color: tab === t.key ? 'var(--accent)' : 'var(--text-faint)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.2rem',
              transition: 'color 0.2s, border-color 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '0.95rem' }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
      <div className="hs-page hs-page-enter">
        {tab === 'overview' && <StatsPanel />}
        {tab === 'spots' && <SpotsPanel />}
        {tab === 'reports' && <ReportsPanel />}
        {tab === 'activity' && <ActivityPanel />}
        {tab === 'users' && <UsersPanel />}
        {tab === 'admins' && <AdminsPanel />}
      </div>
    </div>
  )
}

function StatsPanel() {
  const [stats, setStats] = useState<{
    activeSpots: number
    hiddenSpots: number
    openReports: number
    totalUsers: number
  } | null>(null)

  useEffect(() => {
    fetchAdminStats().then((s) => setStats(s ?? null))
  }, [])

  if (!stats) return <p className="hs-loading">Loading stats...</p>

  const items = [
    { num: stats.activeSpots, label: 'Active Spots', icon: 'restaurant', color: 'var(--accent)' },
    { num: stats.hiddenSpots, label: 'Hidden', icon: 'visibility_off', color: '#f59e0b' },
    { num: stats.openReports, label: 'Open Reports', icon: 'flag', color: 'var(--error)' },
    { num: stats.totalUsers, label: 'Users', icon: 'group', color: 'var(--accent)' },
  ]

  return (
    <div className="hs-admin-stats">
      {items.map((item) => (
        <div key={item.label} className="hs-stat">
          <span className="material-symbols-outlined" style={{ fontSize: '1.5rem', color: item.color, marginBottom: '0.25rem' }}>{item.icon}</span>
          <span className="hs-stat-num">{item.num}</span>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  )
}

function SpotsPanel() {
  const [spots, setSpots] = useState<
    { id: string; name: string; city: string; status: string; created_at: string; report_count: number }[]
  >([])
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editCity, setEditCity] = useState('')
  const [msg, setMsg] = useState('')

  const load = () => {
    setLoading(true)
    fetchAdminSpots(query, statusFilter).then((s) => {
      setSpots(s)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [statusFilter])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load()
  }

  const handleHide = async (id: string) => {
    await hideSpot(id)
    setMsg('Spot hidden')
    load()
  }

  const handleUnhide = async (id: string) => {
    await unhideSpot(id)
    setMsg('Spot restored')
    load()
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Permanently delete "${name}" and all its photos, comments, and dishes? This cannot be undone.`)) return
    await deleteSpotAdmin(id)
    setMsg(`"${name}" deleted permanently`)
    load()
  }

  const handleDuplicate = async (id: string) => {
    await markDuplicate(id)
    setMsg('Marked as duplicate')
    load()
  }

  const startEdit = (spot: typeof spots[0]) => {
    setEditingId(spot.id)
    setEditName(spot.name)
    setEditCity(spot.city || '')
  }

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return
    await editSpotAdmin(editingId, { name: editName.trim(), city: editCity.trim() })
    setEditingId(null)
    setMsg('Spot updated')
    load()
  }

  const statusOptions = [
    { value: 'active', label: 'Active', icon: 'check_circle', color: 'var(--success)' },
    { value: 'hidden', label: 'Hidden', icon: 'visibility_off', color: '#f59e0b' },
    { value: 'duplicate', label: 'Duplicates', icon: 'content_copy', color: 'var(--text-faint)' },
  ]

  return (
    <div>
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.75rem' }}>
        <input
          className="hs-input"
          placeholder="Search by name or city..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: '0.55rem 0.75rem', fontSize: '0.8rem' }}
        />
        <button className="hs-btn-primary" type="submit" style={{ padding: '0.55rem 0.85rem', fontSize: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>search</span>
        </button>
      </form>

      {/* Status filter tabs */}
      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        {statusOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setStatusFilter(opt.value)}
            className="hs-btn-sm"
            style={{
              background: statusFilter === opt.value ? 'var(--accent-soft)' : undefined,
              borderColor: statusFilter === opt.value ? 'var(--accent)' : undefined,
              color: statusFilter === opt.value ? 'var(--accent)' : undefined,
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '0.75rem', color: opt.color }}>{opt.icon}</span>
            {opt.label}
          </button>
        ))}
      </div>

      {msg && (
        <div style={{
          padding: '0.4rem 0.75rem',
          marginBottom: '0.65rem',
          borderRadius: '0.4rem',
          fontSize: '0.72rem',
          fontWeight: 500,
          background: 'rgba(34,197,94,0.08)',
          color: 'var(--success)',
          border: '1px solid rgba(34,197,94,0.15)',
        }}>
          {msg}
        </div>
      )}

      {loading ? (
        <p className="hs-loading">Loading spots...</p>
      ) : spots.length === 0 ? (
        <div className="hs-empty">
          <span className="material-symbols-outlined" style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>search_off</span>
          No {statusFilter} spots found.
        </div>
      ) : (
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          {spots.length} spot{spots.length !== 1 ? 's' : ''}
        </div>
      )}

      <div className="hs-card-list">
        {spots.map((s) => (
          <div key={s.id} className="hs-report-card">
            {editingId === s.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <input className="hs-input" value={editName} onChange={(e) => setEditName(e.target.value)} style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem' }} />
                <input className="hs-input" value={editCity} onChange={(e) => setEditCity(e.target.value)} placeholder="City" style={{ padding: '0.45rem 0.65rem', fontSize: '0.8rem' }} />
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button className="hs-btn-primary" onClick={handleSaveEdit} style={{ padding: '0.4rem 0.75rem', fontSize: '0.72rem', flex: 1 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.85rem' }}>check</span> Save
                  </button>
                  <button className="hs-btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>restaurant</span>
                  <Link to={`/spot/${s.id}`} style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent)' }}>{s.name}</Link>
                  {s.city && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}> — {s.city}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                  <span style={{
                    fontSize: '0.6rem',
                    fontWeight: 600,
                    padding: '0.1rem 0.4rem',
                    borderRadius: '9999px',
                    background: s.status === 'active' ? 'rgba(34,197,94,0.1)' : s.status === 'hidden' ? 'rgba(245,158,11,0.1)' : 'rgba(148,163,184,0.1)',
                    color: s.status === 'active' ? 'var(--success)' : s.status === 'hidden' ? '#f59e0b' : 'var(--text-faint)',
                    textTransform: 'uppercase',
                  }}>
                    {s.status}
                  </span>
                  {s.report_count > 0 && (
                    <span style={{ fontSize: '0.6rem', color: 'var(--error)', fontWeight: 600 }}>
                      {s.report_count} report{s.report_count !== 1 ? 's' : ''}
                    </span>
                  )}
                  <span style={{ fontSize: '0.6rem', color: 'var(--text-faint)', marginLeft: 'auto' }}>
                    {new Date(s.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="hs-report-actions" style={{ marginTop: '0.4rem' }}>
                  <button className="hs-btn-sm" onClick={() => startEdit(s)} style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>edit</span> Edit
                  </button>
                  {s.status === 'active' ? (
                    <button className="hs-btn-sm" onClick={() => handleHide(s.id)} style={{ color: '#f59e0b', borderColor: 'rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>visibility_off</span> Hide
                    </button>
                  ) : (
                    <button className="hs-btn-sm" onClick={() => handleUnhide(s.id)} style={{ color: 'var(--success)', borderColor: 'rgba(34,197,94,0.2)', display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>visibility</span> Unhide
                    </button>
                  )}
                  <button className="hs-btn-sm" onClick={() => handleDuplicate(s.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>content_copy</span> Dup
                  </button>
                  <button className="hs-btn-sm" onClick={() => handleDelete(s.id, s.name)} style={{ color: 'var(--error)', borderColor: 'rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>delete</span> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function ReportsPanel() {
  const [reports, setReports] = useState<
    {
      id: string
      spot_id: string
      reason: string
      status: string
      created_at: string
      spot_name: string
      spot_city: string
    }[]
  >([])

  const load = () => fetchAdminReports().then(setReports)

  useEffect(() => {
    load()
  }, [])

  const handleResolve = async (id: string) => {
    await resolveReport(id)
    load()
  }
  const handleHide = async (spotId: string) => {
    await hideSpot(spotId)
    load()
  }
  const handleUnhide = async (spotId: string) => {
    await unhideSpot(spotId)
    load()
  }
  const handleDuplicate = async (spotId: string) => {
    await markDuplicate(spotId)
    load()
  }

  return (
    <div className="hs-admin-reports">
      <h3>
        <span className="material-symbols-outlined" style={{ fontSize: '1rem', verticalAlign: 'middle', marginRight: '0.3rem', color: 'var(--error)' }}>flag</span>
        Open Reports ({reports.length})
      </h3>
      {reports.length === 0 ? (
        <div className="hs-empty">
          <span className="material-symbols-outlined" style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>check_circle</span>
          No open reports. All clear!
        </div>
      ) : (
        reports.map((r) => (
          <div key={r.id} className="hs-report-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>restaurant</span>
              <strong style={{ fontSize: '0.85rem' }}>{r.spot_name}</strong>
              {r.spot_city ? <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}> — {r.spot_city}</span> : ''}
            </div>
            <div className="hs-report-reason">
              <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', verticalAlign: 'middle', marginRight: '0.15rem' }}>warning</span>
              {r.reason}
            </div>
            <div className="hs-report-time">
              {new Date(r.created_at).toLocaleDateString()}
            </div>
            <div className="hs-report-actions">
              <button className="hs-btn-sm" onClick={() => handleResolve(r.id)}>
                <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', verticalAlign: 'middle' }}>check</span> Resolve
              </button>
              <button className="hs-btn-sm" onClick={() => handleHide(r.spot_id)} style={{ borderColor: 'rgba(239,68,68,0.2)', color: 'var(--error)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', verticalAlign: 'middle' }}>visibility_off</span> Hide
              </button>
              <button className="hs-btn-sm" onClick={() => handleDuplicate(r.spot_id)}>
                <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', verticalAlign: 'middle' }}>content_copy</span> Duplicate
              </button>
              <button className="hs-btn-sm" onClick={() => handleUnhide(r.spot_id)} style={{ borderColor: 'rgba(34,197,94,0.2)', color: 'var(--success)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', verticalAlign: 'middle' }}>visibility</span> Unhide
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  )
}

const ACTION_META: Record<string, { label: string; icon: string; color: string }> = {
  add_spot: { label: 'Added Spot', icon: 'add_location_alt', color: 'var(--success)' },
  add_dish: { label: 'Added Dish', icon: 'restaurant_menu', color: 'var(--accent)' },
  add_comment: { label: 'Commented', icon: 'chat_bubble', color: 'var(--accent)' },
  upload_photo: { label: 'Uploaded Photo', icon: 'add_a_photo', color: '#8b5cf6' },
  report_spot: { label: 'Reported Spot', icon: 'flag', color: 'var(--error)' },
  hide_spot: { label: 'Hid Spot', icon: 'visibility_off', color: '#f59e0b' },
  unhide_spot: { label: 'Unhid Spot', icon: 'visibility', color: 'var(--success)' },
  delete_spot: { label: 'Deleted Spot', icon: 'delete', color: 'var(--error)' },
  edit_spot: { label: 'Edited Spot', icon: 'edit', color: 'var(--accent)' },
  mark_duplicate: { label: 'Marked Duplicate', icon: 'content_copy', color: 'var(--text-faint)' },
  delete_comment: { label: 'Deleted Comment', icon: 'delete', color: 'var(--error)' },
  delete_dish: { label: 'Removed Dish', icon: 'delete', color: 'var(--error)' },
  resolve_report: { label: 'Resolved Report', icon: 'check_circle', color: 'var(--success)' },
  add_admin: { label: 'Added Admin', icon: 'person_add', color: 'var(--accent)' },
  remove_admin: { label: 'Removed Admin', icon: 'person_remove', color: 'var(--error)' },
}

function ActivityPanel() {
  const [activities, setActivities] = useState<ActivityLogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState('')
  const [deviceFilter, setDeviceFilter] = useState('')
  const [offset, setOffset] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)
  const limit = 30

  const load = (newOffset = 0) => {
    setLoading(true)
    setOffset(newOffset)
    fetchActivityLog({
      action: actionFilter || undefined,
      device_id: deviceFilter || undefined,
      limit,
      offset: newOffset,
    }).then((data) => {
      setActivities(data.activities)
      setTotal(data.total)
      setLoading(false)
    })
  }

  useEffect(() => { load(0) }, [actionFilter])

  const handleDeviceSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load(0)
  }

  const actionOptions = [
    { value: '', label: 'All' },
    { value: 'add_spot', label: 'Add Spot' },
    { value: 'add_dish', label: 'Add Dish' },
    { value: 'add_comment', label: 'Comment' },
    { value: 'upload_photo', label: 'Photo' },
    { value: 'report_spot', label: 'Report' },
    { value: 'hide_spot', label: 'Hide' },
    { value: 'unhide_spot', label: 'Unhide' },
    { value: 'delete_spot', label: 'Delete Spot' },
    { value: 'edit_spot', label: 'Edit' },
    { value: 'delete_comment', label: 'Del Comment' },
    { value: 'delete_dish', label: 'Del Dish' },
    { value: 'resolve_report', label: 'Resolve' },
    { value: 'add_admin', label: 'Add Admin' },
    { value: 'remove_admin', label: 'Rem Admin' },
  ]

  return (
    <div>
      {/* Filters */}
      <form onSubmit={handleDeviceSearch} style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.5rem' }}>
        <input
          className="hs-input"
          placeholder="Filter by device ID..."
          value={deviceFilter}
          onChange={(e) => setDeviceFilter(e.target.value)}
          style={{ flex: 1, padding: '0.45rem 0.65rem', fontSize: '0.75rem' }}
        />
        <button className="hs-btn-primary" type="submit" style={{ padding: '0.45rem 0.7rem', fontSize: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>filter_alt</span>
        </button>
      </form>

      <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        {actionOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setActionFilter(opt.value)}
            className="hs-btn-sm"
            style={{
              fontSize: '0.6rem',
              padding: '0.2rem 0.4rem',
              background: actionFilter === opt.value ? 'var(--accent-soft)' : undefined,
              borderColor: actionFilter === opt.value ? 'var(--accent)' : undefined,
              color: actionFilter === opt.value ? 'var(--accent)' : undefined,
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="hs-loading">Loading activity...</p>
      ) : (
        <>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
            <span>{total} activit{total !== 1 ? 'ies' : 'y'}</span>
            <span>Page {Math.floor(offset / limit) + 1} of {Math.ceil(total / limit) || 1}</span>
          </div>

          {activities.length === 0 ? (
            <div className="hs-empty">
              <span className="material-symbols-outlined" style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>history</span>
              No activity logged yet.
            </div>
          ) : (
            <div className="hs-card-list">
              {activities.map((a) => {
                const meta = ACTION_META[a.action] || { label: a.action, icon: 'bolt', color: 'var(--text-faint)' }
                const isExpanded = expanded === a.id
                return (
                  <div
                    key={a.id}
                    className="hs-report-card"
                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                    onClick={() => setExpanded(isExpanded ? null : a.id)}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span
                        className="material-symbols-outlined"
                        style={{
                          fontSize: '1.1rem',
                          color: meta.color,
                          background: `${meta.color}15`,
                          borderRadius: '0.4rem',
                          padding: '0.3rem',
                          flexShrink: 0,
                        }}
                      >
                        {meta.icon}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.78rem', color: meta.color }}>{meta.label}</strong>
                          {a.user_name && (
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-primary)' }}>by {a.user_name}</span>
                          )}
                        </div>
                        {a.detail && (
                          <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', margin: '0.1rem 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {a.detail}
                          </p>
                        )}
                      </div>
                      <span style={{ fontSize: '0.58rem', color: 'var(--text-faint)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {new Date(a.created_at + 'Z').toLocaleString()}
                      </span>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div style={{
                        marginTop: '0.5rem',
                        padding: '0.5rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-glass-badge)',
                        fontSize: '0.65rem',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '0.3rem 1rem',
                      }}>
                        <div>
                          <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>Device ID</span>
                          <p style={{ margin: '0.05rem 0 0', fontFamily: 'monospace', fontSize: '0.6rem', wordBreak: 'break-all' }}>{a.device_id || '—'}</p>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>IP Address</span>
                          <p style={{ margin: '0.05rem 0 0', fontFamily: 'monospace', fontSize: '0.6rem' }}>{a.ip_address || 'localhost'}</p>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>User</span>
                          <p style={{ margin: '0.05rem 0 0' }}>
                            {a.user_name ? `${a.user_name} (${a.user_email || '—'})` : 'Anonymous'}
                          </p>
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>Target</span>
                          <p style={{ margin: '0.05rem 0 0' }}>
                            {a.target_type && a.target_id ? (
                              a.target_type === 'spot' ? (
                                <Link to={`/spot/${a.target_id}`} style={{ color: 'var(--accent)' }} onClick={(e) => e.stopPropagation()}>
                                  {a.target_type}: {a.target_id}
                                </Link>
                              ) : (
                                <span>{a.target_type}: {a.target_id}</span>
                              )
                            ) : '—'}
                          </p>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <span style={{ color: 'var(--text-faint)', fontWeight: 600 }}>User Agent</span>
                          <p style={{ margin: '0.05rem 0 0', fontSize: '0.58rem', wordBreak: 'break-all', lineHeight: 1.3 }}>{a.user_agent || '—'}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {total > limit && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>
              <button
                className="hs-btn-sm"
                disabled={offset === 0}
                onClick={() => load(Math.max(0, offset - limit))}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '0.8rem' }}>chevron_left</span> Prev
              </button>
              <button
                className="hs-btn-sm"
                disabled={offset + limit >= total}
                onClick={() => load(offset + limit)}
              >
                Next <span className="material-symbols-outlined" style={{ fontSize: '0.8rem' }}>chevron_right</span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function UsersPanel() {
  const [users, setUsers] = useState<
    { id: string; name: string; email: string; avatar?: string; is_admin: number; is_master: number; created_at: string; spot_count: number; comment_count: number; photo_count: number }[]
  >([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    fetchAdminUsers(query).then((u) => {
      setUsers(u)
      setLoading(false)
    })
  }

  useEffect(() => { load() }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    load()
  }

  return (
    <div>
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.75rem' }}>
        <input
          className="hs-input"
          placeholder="Search by name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: '0.55rem 0.75rem', fontSize: '0.8rem' }}
        />
        <button className="hs-btn-primary" type="submit" style={{ padding: '0.55rem 0.85rem', fontSize: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>search</span>
        </button>
      </form>

      {loading ? (
        <p className="hs-loading">Loading users...</p>
      ) : (
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          {users.length} user{users.length !== 1 ? 's' : ''}
        </div>
      )}

      <div className="hs-card-list">
        {users.map((u) => (
          <div key={u.id} className="hs-leader-row">
            {u.avatar ? (
              <img src={u.avatar} alt="" className="hs-leader-avatar" />
            ) : (
              <div style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '9999px',
                background: 'var(--bg-glass-badge)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>person</span>
              </div>
            )}
            <div className="hs-leader-info" style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <strong style={{ fontSize: '0.82rem' }}>{u.name || 'Unnamed'}</strong>
                {u.is_master ? (
                  <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '0.1rem 0.3rem', borderRadius: '9999px', background: 'rgba(244,164,98,0.15)', color: 'var(--primary)' }}>MASTER</span>
                ) : u.is_admin ? (
                  <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '0.1rem 0.3rem', borderRadius: '9999px', background: 'rgba(14,165,233,0.1)', color: 'var(--accent)' }}>ADMIN</span>
                ) : null}
              </div>
              <span className="hs-leader-stats" style={{ fontSize: '0.68rem' }}>{u.email}</span>
              <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.62rem', color: 'var(--text-faint)', marginTop: '0.15rem' }}>
                <span>{u.spot_count} spots</span>
                <span>{u.comment_count} comments</span>
                <span>{u.photo_count} photos</span>
              </div>
            </div>
            <span style={{ fontSize: '0.58rem', color: 'var(--text-faint)' }}>
              {new Date(u.created_at + 'Z').toLocaleDateString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdminsPanel() {
  const { user } = useContext(AuthContext)
  const [admins, setAdmins] = useState<
    { id: string; name: string; email: string; avatar?: string; is_master: number; created_at: string }[]
  >([])
  const [newEmail, setNewEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    fetchAdminList().then((a) => {
      setAdmins(a)
      setLoading(false)
    })
  }

  useEffect(() => {
    load()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEmail.trim()) return
    setMsg('')
    const res = await addAdminByEmail(newEmail.trim())
    if (res.success) {
      setMsg(`Admin granted to ${newEmail.trim()}`)
      setNewEmail('')
      load()
    } else {
      setMsg(res.error || 'Failed to add admin')
    }
  }

  const handleRemove = async (id: string, name: string) => {
    if (!confirm(`Remove admin privileges from ${name}?`)) return
    const res = await removeAdmin(id)
    if (res.success) {
      setMsg(`Admin revoked from ${name}`)
      load()
    } else {
      setMsg(res.error || 'Failed to remove admin')
    }
  }

  if (loading) return <p className="hs-loading">Loading admins...</p>

  return (
    <div>
      <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.65rem' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '1rem', verticalAlign: 'middle', marginRight: '0.3rem', color: 'var(--accent)' }}>shield_person</span>
        Admin Management
      </h3>

      <div className="hs-info-card" style={{ marginBottom: '1rem' }}>
        <div className="hs-info-card-icon">
          <span className="material-symbols-outlined">info</span>
        </div>
        <div className="hs-info-card-text">
          <strong>Master admin controls</strong>
          <p>Only the master admin can add or remove other admins. Admins must have signed in via Google at least once. The master admin cannot be removed.</p>
        </div>
      </div>

      <form className="hs-form" onSubmit={handleAdd} style={{ marginBottom: '1rem' }}>
        <label className="hs-form-label">Add admin by email</label>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            className="hs-input"
            type="email"
            placeholder="user@gmail.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            style={{ flex: 1 }}
          />
          <button className="hs-btn-primary" type="submit" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>person_add</span>
            Add
          </button>
        </div>
      </form>

      {msg && (
        <div style={{
          padding: '0.5rem 0.75rem',
          marginBottom: '0.75rem',
          borderRadius: '0.5rem',
          fontSize: '0.75rem',
          fontWeight: 500,
          background: msg.startsWith('Admin') ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)',
          color: msg.startsWith('Admin') ? 'var(--success)' : 'var(--error)',
          border: `1px solid ${msg.startsWith('Admin') ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)'}`,
        }}>
          {msg}
        </div>
      )}

      <h4 style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.5rem' }}>Current Admins ({admins.length})</h4>
      <div className="hs-card-list">
        {admins.map((a) => (
          <div key={a.id} className="hs-leader-row">
            {a.avatar ? (
              <img src={a.avatar} alt="" className="hs-leader-avatar" />
            ) : (
              <div style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '9999px',
                background: 'var(--bg-glass-badge)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>person</span>
              </div>
            )}
            <div className="hs-leader-info">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <strong style={{ fontSize: '0.85rem' }}>{a.name}</strong>
                {a.is_master ? (
                  <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '0.1rem 0.35rem', borderRadius: '9999px', background: 'rgba(244,164,98,0.15)', color: 'var(--primary)' }}>MASTER</span>
                ) : null}
              </div>
              <span className="hs-leader-stats">{a.email}</span>
            </div>
            {a.id !== user?.id && !a.is_master ? (
              <button
                className="hs-btn-sm"
                onClick={() => handleRemove(a.id, a.name)}
                style={{ color: 'var(--error)', borderColor: 'rgba(239,68,68,0.2)' }}
              >
                Remove
              </button>
            ) : (
              <span style={{ fontSize: '0.65rem', fontWeight: 600, color: a.is_master ? 'var(--primary)' : 'var(--accent)', padding: '0.2rem 0.5rem', background: 'var(--bg-glass-badge)', borderRadius: '9999px' }}>
                {a.id === user?.id ? 'You' : 'Master'}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
