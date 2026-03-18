import { useEffect, useRef, useState, useCallback, useContext } from 'react'
import L from 'leaflet'
import { MapContainer, TileLayer, useMapEvents, Marker, Popup } from 'react-leaflet'
import { useNavigate } from 'react-router-dom'
import {
  fetchViewportSpots,
  fetchRandom,
  addSpot,
  addComment,
  searchSpots,
  searchPlaces,
  type SpotSummary,
} from '../api'
import { AuthContext } from '../App'
import { MapLayout } from '../components/Layout'
import { BottomSheet } from '../components/BottomSheet'
import 'leaflet/dist/leaflet.css'


const spotIcon = L.icon({
  iconUrl: '/marker-pin.svg',
  iconSize: [38, 39],
  iconAnchor: [19, 39],
  popupAnchor: [0, -35],
})

const newSpotIcon = L.icon({
  iconUrl: '/marker-new.svg',
  iconSize: [36, 48],
  iconAnchor: [18, 48],
  popupAnchor: [0, -48],
})

export function MapScreen() {
  const defaultCenter: [number, number] = [11.664, 78.146]
  const [spots, setSpots] = useState<SpotSummary[]>([])
  const [addMode, setAddMode] = useState(false)
  const [selectedPos, setSelectedPos] = useState<[number, number] | null>(null)
  const [placeInfo, setPlaceInfo] = useState<{ name?: string; city?: string } | null>(null)
  const navigate = useNavigate()

  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SpotSummary[]>([])
  const [searchActive, setSearchActive] = useState(false)
  const [searching, setSearching] = useState(false)
  const searchTimerRef = useRef<number | null>(null)

  const handleSearchInput = (val: string) => {
    setSearchQuery(val)
    if (searchTimerRef.current !== null) window.clearTimeout(searchTimerRef.current)
    if (val.trim().length < 2) {
      setSearchResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    searchTimerRef.current = window.setTimeout(async () => {
      const results = await searchSpots(val)
      setSearchResults(results)
      setSearching(false)
    }, 250)
  }

  const clearSearch = () => {
    setSearchQuery('')
    setSearchResults([])
    setSearchActive(false)
    setSearching(false)
  }

  const handleResultClick = (spot: SpotSummary) => {
    clearSearch()
    navigate(`/spot/${spot.id}`)
  }

  const ViewportWatcher = useCallback(function ViewportWatcher() {
    const map = useMapEvents({})
    const lastKeyRef = useRef<string | null>(null)
    const timerRef = useRef<number | null>(null)

    useEffect(() => {
      if (!map) return
      const schedule = () => {
        const b = map.getBounds()
        const key = [b.getSouth(), b.getNorth(), b.getWest(), b.getEast()]
          .map((n) => n.toFixed(5))
          .join(':')
        if (key === lastKeyRef.current) return
        lastKeyRef.current = key
        if (timerRef.current !== null) window.clearTimeout(timerRef.current)
        timerRef.current = window.setTimeout(async () => {
          const data = await fetchViewportSpots({
            minLat: b.getSouth(),
            maxLat: b.getNorth(),
            minLng: b.getWest(),
            maxLng: b.getEast(),
          })
          setSpots(data)
        }, 300)
      }
      schedule()
      map.on('moveend', schedule)
      return () => {
        map.off('moveend', schedule)
        if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      }
    }, [map])
    return null
  }, [])

  const MapClickHandler = useCallback(
    function MapClickHandler() {
      useMapEvents({
        click(e: { latlng: { lat: number; lng: number } }) {
          if (addMode) {
            setSelectedPos([e.latlng.lat, e.latlng.lng])
          }
        },
      })
      return null
    },
    [addMode],
  )

  const mapRef = useRef<L.Map | null>(null)

  function MapRefSetter() {
    const map = useMapEvents({})
    useEffect(() => {
      mapRef.current = map
    }, [map])
    return null
  }

  const handleLocate = () => {
    mapRef.current?.locate({ setView: true, maxZoom: 16 })
  }

  const handleSurpriseMe = async () => {
    const spot = await fetchRandom(defaultCenter[0], defaultCenter[1])
    if (spot) navigate(`/spot/${spot.id}`)
  }

  return (
    <MapLayout>
      <main className="hs-main">
        {/* Map fills the entire main area */}
        <div className="hs-map-wrapper">
          <MapContainer
            {...{
              center: defaultCenter,
              zoom: 14,
              className: 'hs-map',
              zoomControl: false,
            }}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <MapRefSetter />
            <ViewportWatcher />
            <MapClickHandler />
            {spots.map((spot) => (
              <Marker key={spot.id} position={[spot.lat, spot.lng]} icon={spotIcon}>
                <Popup>
                  <div className="hs-marker-popup">
                    <p className="hs-popup-name">{spot.name}</p>
                    {spot.city ? (
                      <p className="hs-popup-city">
                        <span className="material-symbols-outlined" style={{ fontSize: '0.75rem' }}>
                          location_on
                        </span>
                        {spot.city}
                      </p>
                    ) : null}
                    {spot.mustTry ? (
                      <div className="hs-popup-dish">
                        <span className="material-symbols-outlined" style={{ fontSize: '0.65rem' }}>
                          star
                        </span>
                        Must-try: {spot.mustTry}
                      </div>
                    ) : null}
                    <button
                      className="hs-popup-link"
                      onClick={() => navigate(`/spot/${spot.id}`)}
                    >
                      View details
                      <span className="material-symbols-outlined" style={{ fontSize: '0.85rem' }}>
                        chevron_right
                      </span>
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
            {selectedPos && (
              <Marker position={selectedPos} icon={newSpotIcon}>
                <Popup>New spot here</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>

        {/* Overlay: Search + Controls (above Leaflet z-index) */}
        <div className="hs-map-overlay">
          {/* Search Bar */}
          <div className="hs-search-bar">
            <span className="material-symbols-outlined hs-search-icon">search</span>
            <input
              className="hs-search-input"
              placeholder="Search spots, dishes, places..."
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => setSearchActive(true)}
              style={searchQuery ? { paddingRight: '2.5rem' } : undefined}
            />
            {searchQuery && (
              <button className="hs-search-clear" onClick={clearSearch} type="button">
                <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>close</span>
              </button>
            )}
          </div>

          {/* Search Results Dropdown */}
          {searchActive && searchQuery.trim().length >= 2 && (
            <div className="hs-search-results">
              {searching ? (
                <div className="hs-search-empty">
                  <span className="material-symbols-outlined" style={{ fontSize: '1.25rem', display: 'block', marginBottom: '0.25rem', animation: 'spin 1s linear infinite' }}>
                    progress_activity
                  </span>
                  Searching...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="hs-search-empty">
                  <span className="material-symbols-outlined" style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.25rem' }}>
                    search_off
                  </span>
                  No results for "{searchQuery}"
                </div>
              ) : (
                searchResults.map((spot) => (
                  <div
                    key={spot.id}
                    className="hs-search-result-item"
                    onClick={() => handleResultClick(spot)}
                  >
                    <div className="hs-search-result-icon">
                      <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>restaurant</span>
                    </div>
                    <div className="hs-search-result-body">
                      <p className="hs-search-result-name">{spot.name}</p>
                      <p className="hs-search-result-meta">
                        {spot.city && (
                          <>
                            <span className="material-symbols-outlined" style={{ fontSize: '0.6rem' }}>location_on</span>
                            {spot.city}
                          </>
                        )}
                        {spot.mustTry && (
                          <>
                            <span style={{ color: '#cbd5e1' }}>·</span>
                            <span className="material-symbols-outlined" style={{ fontSize: '0.6rem', color: '#f4a462' }}>star</span>
                            {spot.mustTry}
                          </>
                        )}
                      </p>
                    </div>
                    <span className="material-symbols-outlined hs-search-result-chevron" style={{ fontSize: '1rem' }}>chevron_right</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Add-mode instruction banner */}
          {addMode && (
            <div className="hs-add-mode-banner">
              <span className="material-symbols-outlined">
                {selectedPos ? 'check_circle' : 'touch_app'}
              </span>
              {selectedPos
                ? 'Location selected — fill in the details below'
                : 'Tap on the map to place your spot'}
            </div>
          )}

          {/* Side controls */}
          <div className="hs-map-side-controls">
            <button className="hs-locate-btn" onClick={handleLocate} type="button" title="My location">
              <span className="material-symbols-outlined">my_location</span>
            </button>
          </div>
        </div>

        {/* FAB buttons (above Leaflet z-index) */}
        <div className="hs-fab-group">
          <button
            className="hs-fab hs-fab-secondary"
            type="button"
            onClick={handleSurpriseMe}
          >
            <span className="material-symbols-outlined">casino</span>
            Surprise Me
          </button>
          <button
            className="hs-fab hs-fab-primary"
            type="button"
            onClick={() => {
              setAddMode(!addMode)
              if (addMode) setSelectedPos(null)
            }}
          >
            <span className="material-symbols-outlined">
              {addMode ? 'close' : 'add_location_alt'}
            </span>
            {addMode ? 'Cancel' : 'Add Spot'}
          </button>
        </div>
      </main>

      {/* Backdrop to dismiss search when clicking outside */}
      {searchActive && searchQuery.trim().length >= 2 && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000 }}
          onClick={clearSearch}
        />
      )}

      <AddSpotSheet
        open={addMode && !!selectedPos}
        position={selectedPos}
        initialName={placeInfo?.name}
        initialCity={placeInfo?.city}
        onClose={() => {
          setSelectedPos(null)
          setAddMode(false)
          setPlaceInfo(null)
        }}
        onAdded={(spotId) => {
          setSelectedPos(null)
          setAddMode(false)
          setPlaceInfo(null)
          if (spotId) navigate(`/spot/${spotId}`)
        }}
      />

      {/* Inline place search when add mode is on but no position yet */}
      {addMode && !selectedPos && (
        <div style={{
          position: 'fixed',
          bottom: 'calc(env(safe-area-inset-bottom, 0rem) + 4.5rem)',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: '480px',
          padding: '0 1rem',
          zIndex: 1050,
        }}>
          <PlaceSearchCard onPick={(lat, lng, name, city) => {
            setSelectedPos([lat, lng])
            mapRef.current?.setView([lat, lng], 16)
            setPlaceInfo({ name, city })
          }} />
        </div>
      )}
    </MapLayout>
  )
}

function PlaceSearchCard({ onPick }: { onPick: (lat: number, lng: number, name: string, city: string) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ name: string; displayName: string; lat: number; lng: number; city: string }[]>([])
  const [searching, setSearching] = useState(false)
  const [provider, setProvider] = useState<string | undefined>(undefined)
  const timerRef = useRef<number | null>(null)

  const handleInput = (val: string) => {
    setQuery(val)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    if (val.trim().length < 3) { setResults([]); setProvider(undefined); return }
    setSearching(true)
    timerRef.current = window.setTimeout(async () => {
      try {
        const { places, provider: prov } = await searchPlaces(val)
        setResults(places)
        setProvider(prov)
      } catch { setResults([]); setProvider(undefined) }
      setSearching(false)
    }, 400)
  }

  const providerLabel = provider === 'google' ? 'Google' : provider === 'nominatim' ? 'OpenStreetMap' : provider

  return (
    <div style={{
      background: 'var(--bg-glass-sheet)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderRadius: '1rem',
      padding: '0.75rem',
      boxShadow: '0 -4px 24px rgba(0,0,0,0.1)',
      border: '1px solid var(--border-glass)',
    }}>
      <label className="hs-form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.35rem' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>travel_explore</span>
        Search a place or mark on the map
      </label>
      <input
        className="hs-input"
        placeholder="Search location..."
        value={query}
        onChange={(e) => handleInput(e.target.value)}
        autoFocus
      />
      {searching && (
        <div style={{ fontSize: '0.65rem', color: 'var(--text-faint)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '0.7rem', animation: 'spin 1s linear infinite' }}>progress_activity</span>
          Searching...
        </div>
      )}
      {results.length > 0 && (
        <div style={{ marginTop: '0.3rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', maxHeight: '12rem', overflowY: 'auto' }}>
          {results.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPick(p.lat, p.lng, p.name, p.city)}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: '0.35rem', padding: '0.5rem 0.65rem',
                width: '100%', border: 'none', borderBottom: i < results.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', fontSize: '0.75rem', color: 'var(--text-primary)',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '0.9rem', color: 'var(--primary)', flexShrink: 0 }}>location_on</span>
              <div style={{ lineHeight: 1.3, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.78rem' }}>{p.name}</div>
                {p.city && <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{p.city}</div>}
              </div>
            </button>
          ))}
        </div>
      )}
      {/* Provider source badge */}
      {results.length > 0 && providerLabel && (
        <div style={{
          marginTop: '0.35rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '0.25rem',
          fontSize: '0.58rem',
          color: 'var(--text-faint)',
          fontWeight: 500,
          letterSpacing: '0.02em',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '0.6rem' }}>public</span>
          Powered by {providerLabel}
        </div>
      )}
    </div>
  )
}

function AddSpotSheet({
  open,
  position,
  initialName,
  initialCity,
  onClose,
  onAdded,
}: {
  open: boolean
  position: [number, number] | null
  initialName?: string
  initialCity?: string
  onClose: () => void
  onAdded: (spotId?: string) => void
}) {
  const { user } = useContext(AuthContext)
  const [name, setName] = useState('')
  const [mustTry, setMustTry] = useState('')
  const [city, setCity] = useState('')
  const [priceRange, setPriceRange] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const displayName = name || initialName || ''
  const displayCity = city || initialCity || ''

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!position || !name.trim()) return
    setSubmitting(true)
    setError('')
    const res = await addSpot({
      name: name.trim(),
      lat: position[0],
      lng: position[1],
      city: city.trim() || undefined,
      mustTry: mustTry.trim() || undefined,
      priceRange: priceRange.trim() || undefined,
    })
    setSubmitting(false)
    if (res.error) {
      setError(res.error)
    } else {
      if (comment.trim() && res.spotId) {
        await addComment(res.spotId, comment.trim())
      }
      setName('')
      setMustTry('')
      setCity('')
      setPriceRange('')
      setComment('')
      onAdded(res.spotId)
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose}>
      <h3 className="hs-sheet-title">
        Share a <span style={{ color: 'var(--accent)' }}>hidden gem</span>
      </h3>
      <p className="hs-sheet-subtitle">
        Help others discover authentic local food spots.
      </p>

      {position && (
        <div className="hs-location-indicator">
          <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>location_on</span>
          <span style={{ fontWeight: 600 }}>Location selected</span>
          <span style={{ color: 'var(--text-muted)', marginLeft: 'auto', fontSize: '0.65rem', fontFamily: 'monospace' }}>
            {position[0].toFixed(5)}, {position[1].toFixed(5)}
          </span>
        </div>
      )}

      <form className="hs-form" onSubmit={handleSubmit}>
        <div>
          <label className="hs-form-label">Spot Name</label>
          <input
            className="hs-input"
            placeholder="e.g. Murugan Tea Stall"
            value={displayName}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="hs-form-label">Must-try Dishes</label>
            <span style={{ fontSize: '0.6rem', fontWeight: 500, color: 'var(--text-faint)' }}>Comma separated</span>
          </div>
          <input
            className="hs-input"
            placeholder="e.g. Ginger Tea, Vadai, Dosa"
            value={mustTry}
            onChange={(e) => setMustTry(e.target.value)}
          />
          {mustTry.includes(',') && (
            <div className="hs-dish-tags" style={{ marginTop: '0.35rem' }}>
              {mustTry.split(',').map((d) => d.trim()).filter(Boolean).map((d, i) => (
                <span key={i} className="hs-dish-tag">
                  <span className="material-symbols-outlined" style={{ fontSize: '0.55rem' }}>star</span>
                  {d}
                </span>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="hs-form-label">City</label>
          <input
            className="hs-input"
            placeholder="e.g. Salem"
            value={displayCity}
            onChange={(e) => setCity(e.target.value)}
          />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="hs-form-label">Price Range</label>
            <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Optional</span>
          </div>
          <input
            className="hs-input"
            placeholder="e.g. ₹10-20"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
          />
        </div>

        {/* Comment field for logged-in users */}
        {user && (
          <div>
            <label className="hs-form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '0.8rem', color: 'var(--accent)' }}>chat_bubble</span>
              Your tip or review
              <span style={{ fontSize: '0.6rem', fontWeight: 500, color: 'var(--text-faint)', marginLeft: 'auto' }}>Optional</span>
            </label>
            <input
              className="hs-input"
              placeholder="e.g. Best filter coffee in the area!"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
        )}

        <div className="hs-info-card">
          <div className="hs-info-card-icon">
            <span className="material-symbols-outlined">info</span>
          </div>
          <div className="hs-info-card-text">
            <strong>Community-driven & open source</strong>
            <p>No ratings, no ads, no promotions. Just must-try dishes and real photos.</p>
          </div>
        </div>

        {error ? <p className="hs-error">{error}</p> : null}
        <button className="hs-btn-primary" type="submit" disabled={submitting || !position}>
          {submitting ? 'Adding...' : 'Add Spot'}
          {!submitting && (
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>
              arrow_forward
            </span>
          )}
        </button>
      </form>
    </BottomSheet>
  )
}
