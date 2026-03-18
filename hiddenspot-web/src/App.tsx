import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useState, useEffect, createContext, useCallback } from 'react'
import { MapScreen } from './pages/MapScreen'
import { SpotDetailPage } from './pages/SpotDetailPage'
import { TrendingPage } from './pages/TrendingPage'
import { TrailsPage } from './pages/TrailsPage'
import { TrailDetailPage } from './pages/TrailDetailPage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { AboutPage } from './pages/AboutPage'
import { GuidelinesPage } from './pages/GuidelinesPage'
import { AdminPage } from './pages/AdminPage'
import { fetchMe, type UserInfo } from './api'

interface AuthState {
  user: UserInfo | null
  loading: boolean
  refresh: () => void
}

export const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  refresh: () => {},
})

type Theme = 'light' | 'dark'

interface ThemeState {
  theme: Theme
  toggle: () => void
}

export const ThemeContext = createContext<ThemeState>({
  theme: 'light',
  toggle: () => {},
})

function App() {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = () => {
    fetchMe().then((u) => {
      setUser(u)
      setLoading(false)
    })
  }

  useEffect(() => {
    refresh()
  }, [])

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('hs_theme')
    if (saved === 'dark' || saved === 'light') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light'
      localStorage.setItem('hs_theme', next)
      return next
    })
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0c1220' : '#f8f7f6')
    }
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, toggle: toggleTheme }}>
      <AuthContext.Provider value={{ user, loading, refresh }}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<MapScreen />} />
            <Route path="/spot/:id" element={<SpotDetailPage />} />
            <Route path="/trending" element={<TrendingPage />} />
            <Route path="/trails" element={<TrailsPage />} />
            <Route path="/trail/:id" element={<TrailDetailPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/guidelines" element={<GuidelinesPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </BrowserRouter>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  )
}

export default App
