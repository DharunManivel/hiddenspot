import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchTrailDetail, type TrailDetail } from '../api'
import { BackHeader } from '../components/Layout'
import { SpotCard } from '../components/SpotCard'

export function TrailDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [trail, setTrail] = useState<TrailDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    fetchTrailDetail(id).then((t) => {
      setTrail(t)
      setLoading(false)
    })
  }, [id])

  if (loading) {
    return (
      <div className="hs-root">
        <BackHeader title="Loading..." />
        <div className="hs-page hs-loading">Loading trail...</div>
      </div>
    )
  }

  if (!trail) {
    return (
      <div className="hs-root">
        <BackHeader title="Not Found" />
        <div className="hs-page hs-empty">Trail not found.</div>
      </div>
    )
  }

  return (
    <div className="hs-root">
      <BackHeader title={trail.name} />
      <div className="hs-page">
        {trail.description ? (
          <p style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.5, marginBottom: '0.5rem' }}>
            {trail.description}
          </p>
        ) : null}
        {trail.city ? (
          <p className="hs-detail-city" style={{ marginBottom: '1rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '0.85rem', color: '#0ea5e9' }}>location_on</span>
            {trail.city}
          </p>
        ) : null}

        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.65rem' }}>
          Trail Stops ({trail.spots.length})
        </h3>
        <div className="hs-card-list">
          {trail.spots.map((s, i) => (
            <div key={s.id} className="hs-trail-stop">
              <span className="hs-trail-stop-num">{i + 1}</span>
              <div style={{ flex: 1 }}>
                <SpotCard spot={s} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
