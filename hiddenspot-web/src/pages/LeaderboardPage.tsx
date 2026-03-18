import { useEffect, useState } from 'react'
import { fetchLeaderboard, type Leader } from '../api'
import { Layout, BackHeader } from '../components/Layout'

export function LeaderboardPage() {
  const [leaders, setLeaders] = useState<Leader[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLeaderboard().then((l) => {
      setLeaders(l)
      setLoading(false)
    })
  }, [])

  const top = leaders[0]

  return (
    <Layout>
      <BackHeader title="Top Contributors" />
      <div className="hs-page hs-page-enter">
        {loading ? (
          <p className="hs-loading">Loading...</p>
        ) : leaders.length === 0 ? (
          <div className="hs-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>trophy</span>
            No contributions yet. Be the first!
          </div>
        ) : (
          <>
            {/* Featured #1 (stitch podium) */}
            {top && (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '1.5rem 1rem',
                background: 'var(--bg-glass-card)',
                backdropFilter: 'blur(10px)',
                border: '1px solid var(--border-glass)',
                borderRadius: '1rem',
                marginBottom: '1rem',
                position: 'relative',
              }}>
                <div style={{ position: 'relative' }}>
                  {top.avatar ? (
                    <img
                      src={top.avatar}
                      alt=""
                      style={{
                        width: '5rem',
                        height: '5rem',
                        borderRadius: '9999px',
                        objectFit: 'cover',
                        border: '3px solid #f4a462',
                        boxShadow: '0 0 0 4px var(--bg-primary)',
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '5rem',
                      height: '5rem',
                      borderRadius: '9999px',
                      background: 'var(--bg-glass-badge)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '3px solid var(--primary)',
                      boxShadow: '0 0 0 4px var(--bg-primary)',
                    }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '2rem', color: 'var(--accent)' }}>person</span>
                    </div>
                  )}
                  <div style={{
                    position: 'absolute',
                    top: '-0.5rem',
                    right: '-0.5rem',
                    background: 'var(--accent)',
                    color: '#fff',
                    borderRadius: '9999px',
                    padding: '0.15rem',
                    border: '3px solid var(--bg-primary)',
                  }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.85rem' }}>workspace_premium</span>
                  </div>
                </div>
                <p style={{ fontWeight: 700, fontSize: '1.15rem', marginTop: '0.75rem', letterSpacing: '-0.01em' }}>{top.name}</p>
                <p style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.8rem' }}>{top.score} XP</p>
                <span style={{ marginTop: '0.35rem', padding: '0.2rem 0.75rem', background: 'var(--bg-glass-badge)', borderRadius: '9999px', fontSize: '0.65rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Rank #1
                </span>
              </div>
            )}

            {/* Remaining rankings */}
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.65rem' }}>Rankings</h3>
            <div className="hs-leaderboard">
              {leaders.slice(1).map((l, i) => (
                <div key={l.id} className="hs-leader-row">
                  <span className="hs-leader-rank">{i + 2}</span>
                  {l.avatar ? (
                    <img src={l.avatar} alt="" className="hs-leader-avatar" />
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
                    <strong style={{ fontSize: '0.85rem' }}>{l.name}</strong>
                    <span className="hs-leader-stats">
                      {l.spots} spots · {l.photos} photos · {l.comments} comments
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="hs-leader-score">{l.score}</span>
                    <span className="hs-leader-xp-label">XP</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
