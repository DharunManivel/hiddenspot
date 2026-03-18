import { Link } from 'react-router-dom'
import type { SpotSummary } from '../api'

export function SpotCard({ spot }: { spot: SpotSummary }) {
  return (
    <Link to={`/spot/${spot.id}`} className="hs-spot-card">
      {spot.photo ? (
        <img
          src={spot.photo}
          alt={spot.name}
          className="hs-spot-card-img"
          loading="lazy"
        />
      ) : (
        <div className="hs-spot-card-img hs-spot-card-placeholder" style={{ color: '#0ea5e9' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.75rem' }}>restaurant</span>
        </div>
      )}
      <div className="hs-spot-card-body">
        <strong style={{ fontSize: '0.85rem' }}>{spot.name}</strong>
        {spot.city ? (
          <span className="hs-spot-city" style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '0.65rem', color: '#0ea5e9' }}>location_on</span>
            {spot.city}
          </span>
        ) : null}
        {spot.mustTry ? (
          <span className="hs-spot-musttry">
            <span className="material-symbols-outlined" style={{ fontSize: '0.6rem' }}>star</span>
            Must-try: {spot.mustTry}
          </span>
        ) : null}
      </div>
    </Link>
  )
}
