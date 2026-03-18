import { useEffect, useState } from 'react'
import { fetchTrending, type SpotSummary } from '../api'
import { Layout, BackHeader } from '../components/Layout'
import { SpotCard } from '../components/SpotCard'

export function TrendingPage() {
  const [spots, setSpots] = useState<SpotSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTrending().then((s) => {
      setSpots(s)
      setLoading(false)
    })
  }, [])

  return (
    <Layout>
      <BackHeader title="Trending" />
      <div className="hs-page hs-page-enter">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
          <span className="material-symbols-outlined icon-filled" style={{ color: '#f4a462' }}>local_fire_department</span>
          <h2 className="hs-page-title" style={{ margin: 0 }}>Trending Nearby</h2>
        </div>
        <p className="hs-page-sub">Spots with the most recent activity</p>
        {loading ? (
          <p className="hs-loading">Loading...</p>
        ) : spots.length === 0 ? (
          <div className="hs-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>explore</span>
            No trending spots yet. Start discovering!
          </div>
        ) : (
          <div className="hs-card-list">
            {spots.map((s) => (
              <SpotCard key={s.id} spot={s} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}
