import { Layout, BackHeader } from '../components/Layout'

export function GuidelinesPage() {
  return (
    <Layout>
      <BackHeader title="Guidelines" />
      <div className="hs-page hs-static-page hs-page-enter">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
          <span className="material-symbols-outlined icon-filled" style={{ color: '#0ea5e9' }}>menu_book</span>
          <h2 style={{ margin: 0 }}>Community Guidelines</h2>
        </div>
        <p>
          Help people discover hidden local food spots. Before contributing,
          ask yourself:
        </p>
        <ol>
          <li>Does this help discover hidden food spots?</li>
          <li>Does this keep the experience simple?</li>
          <li>Does this maintain authenticity?</li>
          <li>Does this avoid turning the platform into a review site?</li>
        </ol>

        <h3>What to Add</h3>
        <ul>
          <li>Street food stalls and carts</li>
          <li>Small local eateries and mess</li>
          <li>Underrated hidden gems loved by locals</li>
        </ul>

        <h3>What NOT to Add</h3>
        <ul>
          <li>Large restaurant chains</li>
          <li>Sponsored or promoted listings</li>
          <li>Fake or non-existent locations</li>
        </ul>

        <h3>Reporting Issues</h3>
        <div className="hs-info-card">
          <div className="hs-info-card-icon">
            <span className="material-symbols-outlined">flag</span>
          </div>
          <div className="hs-info-card-text">
            <strong>See something wrong?</strong>
            <p>You can report fake spots, incorrect locations, spam, or permanently closed places directly from the spot detail page.</p>
          </div>
        </div>

        <h3>Community Values</h3>
        <ul>
          <li>Respect local food culture</li>
          <li>Promote real discovery over popularity</li>
          <li>Keep the platform open and transparent</li>
        </ul>

        <div className="hs-trust-badges">
          <span>Open Source</span>
          <span>No Ads</span>
          <span>No Promotions</span>
          <span>No Data Sales</span>
        </div>
      </div>
    </Layout>
  )
}
