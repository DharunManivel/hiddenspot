import { useContext } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { AuthContext, ThemeContext } from '../App'

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="hs-root">
      {children}
      <BottomNav />
    </div>
  )
}

export function MapLayout({ children }: { children: React.ReactNode }) {
  const { user } = useContext(AuthContext)
  const { theme, toggle } = useContext(ThemeContext)
  return (
    <div className="hs-root">
      <header className="hs-topbar">
        <Link to="/" className="hs-brand">
          <img src="/logo.svg" alt="HiddenSpot" className="hs-logo-svg" />
        </Link>
        <div className="hs-topbar-right">
          <button className="hs-theme-toggle" onClick={toggle} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
            <span className="material-symbols-outlined">
              {theme === 'light' ? 'dark_mode' : 'light_mode'}
            </span>
          </button>
          {user?.is_admin ? (
            <Link to="/admin" className="hs-icon-btn" title="Admin">
              <span className="material-symbols-outlined">admin_panel_settings</span>
            </Link>
          ) : null}
          <Link to="/about" className="hs-icon-btn" title="About HiddenSpot — Open Source, No Ads">
            <span className="material-symbols-outlined">info</span>
          </Link>
        </div>
      </header>
      {children}
      <BottomNav />
    </div>
  )
}

export function BackHeader({ title }: { title: string }) {
  const navigate = useNavigate()
  const { theme, toggle } = useContext(ThemeContext)
  return (
    <header className="hs-topbar">
      <button className="hs-back-btn" onClick={() => navigate(-1)} aria-label="Back">
        <span className="material-symbols-outlined">arrow_back</span>
      </button>
      <div className="hs-brand-text" style={{ flex: 1, textAlign: 'center' }}>
        <span className="hs-title">{title}</span>
      </div>
      <button className="hs-theme-toggle" onClick={toggle} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>
        <span className="material-symbols-outlined">
          {theme === 'light' ? 'dark_mode' : 'light_mode'}
        </span>
      </button>
    </header>
  )
}

function BottomNav() {
  const location = useLocation()
  const p = location.pathname

  const items = [
    { path: '/', icon: 'map', label: 'Map', filled: p === '/' },
    { path: '/trending', icon: 'local_fire_department', label: 'Trending', filled: p === '/trending' },
    { path: '/trails', icon: 'route', label: 'Trails', filled: p === '/trails' },
    { path: '/leaderboard', icon: 'trophy', label: 'Leaders', filled: p === '/leaderboard' },
    { path: '/guidelines', icon: 'menu_book', label: 'Guide', filled: p === '/guidelines' },
  ]

  return (
    <nav className="hs-bottom-nav">
      {items.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={`hs-nav-item ${item.filled ? 'active' : ''}`}
        >
          <span
            className="material-symbols-outlined"
            style={item.filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            {item.icon}
          </span>
          <span className="hs-nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}
