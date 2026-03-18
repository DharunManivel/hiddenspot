import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchTrails, type Trail } from '../api'
import { Layout, BackHeader } from '../components/Layout'

export function TrailsPage() {
  const [trails, setTrails] = useState<Trail[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTrails().then((t) => {
      setTrails(t)
      setLoading(false)
    })
  }, [])

  return (
    <Layout>
      <BackHeader title="Food Trails" />
      <div className="hs-page hs-page-enter">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
          <span className="material-symbols-outlined icon-filled" style={{ color: '#0ea5e9' }}>route</span>
          <h2 className="hs-page-title" style={{ margin: 0 }}>Food Trails</h2>
        </div>
        <p className="hs-page-sub">Explore curated food trails across cities</p>
        {loading ? (
          <p className="hs-loading">Loading...</p>
        ) : trails.length === 0 ? (
          <div className="hs-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>route</span>
            No trails yet. Check back soon!
          </div>
        ) : (
          <div className="hs-card-list">
            {trails.map((t) => (
              <Link key={t.id} to={`/trail/${t.id}`} className="hs-trail-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <strong style={{ fontSize: '0.9rem' }}>{t.name}</strong>
                  <span className="material-symbols-outlined icon-filled" style={{ color: '#f4a462', fontSize: '0.9rem' }}>star</span>
                </div>
                {t.city ? (
                  <span className="hs-spot-city" style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', color: '#0ea5e9' }}>location_on</span>
                    {t.city}
                  </span>
                ) : null}
                {t.stop_count != null ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.35rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem', fontWeight: 600, color: '#0c4a6e', background: '#e0f2fe', padding: '0.15rem 0.5rem', borderRadius: '9999px' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', color: '#0ea5e9' }}>pin_drop</span>
                      {t.stop_count} stop{t.stop_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                ) : null}
                {t.description ? (
                  <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '0.25rem 0 0', lineHeight: 1.4 }}>{t.description}</p>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
