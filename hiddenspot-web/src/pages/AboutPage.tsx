import { Layout, BackHeader } from '../components/Layout'

export function AboutPage() {
  return (
    <Layout>
      <BackHeader title="About" />
      <div className="hs-page hs-static-page hs-page-enter">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <img src="/logo.svg" alt="HiddenSpot" style={{ height: '2.5rem', width: 'auto' }} />
        </div>

        <p>
          HiddenSpot is a community-driven map to discover hidden local food
          spots — street stalls, tea shops, small mess, and underrated eateries
          that locals love but tourists rarely find.
        </p>

        <div className="hs-info-card">
          <div className="hs-info-card-icon">
            <span className="material-symbols-outlined">info</span>
          </div>
          <div className="hs-info-card-text">
            <strong>Community-driven & open source</strong>
            <p>Built by food lovers, for food lovers. No corporate sponsors, no hidden agendas.</p>
          </div>
        </div>

        <h3>What HiddenSpot Is</h3>
        <ul>
          <li>A discovery map for hidden food spots</li>
          <li>Focus on must-try dishes, not reviews or ratings</li>
          <li>Community contributed spots and photos</li>
          <li>100% open source and non-profit</li>
        </ul>

        <h3>What HiddenSpot Is NOT</h3>
        <ul>
          <li>Not a review or rating platform</li>
          <li>No paid promotions or sponsored listings</li>
          <li>No ads, no tracking, no data selling</li>
          <li>Not a complaint platform</li>
        </ul>

        <div className="hs-trust-badges">
          <span>Open Source</span>
          <span>No Ads</span>
          <span>No Promotions</span>
          <span>No Data Sales</span>
          <span>Community Curated</span>
          <span>Spam Controlled</span>
        </div>

        <h3>Privacy</h3>
        <div className="hs-info-card">
          <div className="hs-info-card-icon">
            <span className="material-symbols-outlined">lock</span>
          </div>
          <div className="hs-info-card-text">
            <strong>Your data, your control</strong>
            <p>We only collect your Google name and avatar (if you log in) to show on your contributions. We never sell data, never show ads, and never track you across sites. You can delete your account and data at any time.</p>
          </div>
        </div>

        <div className="hs-author-footer">
          <p style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Created by <a href="https://dha.run" target="_blank" rel="noopener noreferrer">Dharun Manivel</a>
          </p>
          <p>
            <a href="mailto:mdharun96@gmail.com">mdharun96@gmail.com</a>
            {' · '}
            <a href="https://dha.run" target="_blank" rel="noopener noreferrer">dha.run</a>
          </p>
        </div>
      </div>
    </Layout>
  )
}
