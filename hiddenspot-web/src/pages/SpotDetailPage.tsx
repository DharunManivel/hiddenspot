import { useEffect, useState, useContext } from 'react'
import { useParams } from 'react-router-dom'
import {
  fetchSpotDetail,
  addComment,
  uploadPhoto,
  reportSpot,
  addDishToSpot,
  deleteDishAdmin,
  deleteCommentAdmin,
  adminReplyComment,
  setAuthToken,
  resolvePhotoUrl,
  type SpotDetail,
} from '../api'
import { BackHeader } from '../components/Layout'
import { AuthContext } from '../App'

declare const google: {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void
      prompt: () => void
      renderButton: (el: HTMLElement, config: { theme: string; size: string; width: number }) => void
    }
  }
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

function GoogleSignInButton({ onSignIn }: { onSignIn: () => void }) {
  const btnRef = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          setAuthToken(response.credential)
          onSignIn()
        },
      })
      google.accounts.id.prompt()
      const el = document.getElementById('hs-google-signin-btn')
      if (el) {
        google.accounts.id.renderButton(el, {
          theme: 'outline',
          size: 'large',
          width: 280,
        })
      }
    }
    document.head.appendChild(script)
    return () => { script.remove() }
  }, [onSignIn])

  return (
    <div className="hs-login-prompt" style={{ textAlign: 'center' }}>
      <p style={{ margin: '0 0 0.5rem', fontSize: '0.82rem' }}>
        Sign in with Google to comment and claim your contributions.
      </p>
      {GOOGLE_CLIENT_ID ? (
        <div id="hs-google-signin-btn" ref={(el) => { btnRef[1](el) }} style={{ display: 'inline-block' }} />
      ) : (
        <p style={{ fontSize: '0.7rem', color: 'var(--text-faint)' }}>
          Google Sign-In not configured. Set VITE_GOOGLE_CLIENT_ID in your environment.
        </p>
      )}
      <small style={{ display: 'block', marginTop: '0.5rem' }}>No ads. No data sales. Open source.</small>
    </div>
  )
}

export function SpotDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user, refresh } = useContext(AuthContext)
  const [spot, setSpot] = useState<SpotDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [dishInput, setDishInput] = useState('')
  const [addingDish, setAddingDish] = useState(false)
  const [showDishForm, setShowDishForm] = useState(false)
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null)
  const [adminReplyText, setAdminReplyText] = useState('')

  useEffect(() => {
    if (!id) return
    let cancelled = false
    fetchSpotDetail(id).then((s) => {
      if (!cancelled) {
        setSpot(s)
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [id])

  const reloadSpot = async () => {
    if (!id) return
    const updated = await fetchSpotDetail(id)
    setSpot(updated)
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !commentText.trim()) return
    setSubmitting(true)
    const res = await addComment(id, commentText.trim())
    setSubmitting(false)
    if (res.success) {
      setCommentText('')
      reloadSpot()
    }
  }

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !id) return
    setUploading(true)
    await uploadPhoto(id, file)
    await reloadSpot()
    setUploading(false)
  }

  const handleReport = async (reason: string) => {
    if (!id) return
    await reportSpot(id, reason)
    setReportOpen(false)
  }

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !dishInput.trim()) return
    setAddingDish(true)
    const dishes = dishInput.split(',').map((d) => d.trim()).filter(Boolean)
    for (const dish of dishes) {
      await addDishToSpot(id, dish)
    }
    setDishInput('')
    setShowDishForm(false)
    setAddingDish(false)
    reloadSpot()
  }

  const handleDeleteDish = async (dishId: string) => {
    if (!confirm('Remove this must-try dish?')) return
    await deleteDishAdmin(dishId)
    reloadSpot()
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Delete this comment?')) return
    await deleteCommentAdmin(commentId)
    reloadSpot()
  }

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !adminReplyText.trim()) return
    setSubmitting(true)
    await adminReplyComment(id, adminReplyText.trim(), replyTo?.name)
    setAdminReplyText('')
    setReplyTo(null)
    setSubmitting(false)
    reloadSpot()
  }

  const handleSignIn = () => {
    refresh()
    reloadSpot()
  }

  if (loading) {
    return (
      <div className="hs-root">
        <BackHeader title="Loading..." />
        <div className="hs-page hs-loading">Loading spot details...</div>
      </div>
    )
  }

  if (!spot) {
    return (
      <div className="hs-root">
        <BackHeader title="Not Found" />
        <div className="hs-page hs-empty">Spot not found.</div>
      </div>
    )
  }

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`

  return (
    <div className="hs-root">
      <BackHeader title={spot.name} />
      <div className="hs-page hs-page-enter">
        {/* Photo Gallery */}
        {spot.photos.length > 0 ? (
          <div className="hs-photo-gallery">
            {spot.photos.map((p) => (
              <img
                key={p.id}
                src={resolvePhotoUrl(p.image_url)}
                alt={spot.name}
                className="hs-gallery-img"
                loading="lazy"
              />
            ))}
          </div>
        ) : (
          <div className="hs-no-photo">
            <span className="material-symbols-outlined" style={{ fontSize: '2rem', marginRight: '0.5rem' }}>
              photo_camera
            </span>
            No photos yet — be the first!
          </div>
        )}

        {/* Spot Info */}
        <div className="hs-detail-info" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div style={{ flex: 1 }}>
            <h2>{spot.name}</h2>
            {spot.city ? (
              <p className="hs-detail-city">
                <span className="material-symbols-outlined" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>
                  location_on
                </span>
                {spot.city}
              </p>
            ) : null}
            {/* Timestamps */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.3rem', fontSize: '0.65rem', color: 'var(--text-faint)' }}>
              {spot.created_at && (
                <span>
                  <span className="material-symbols-outlined" style={{ fontSize: '0.65rem', verticalAlign: 'middle', marginRight: '0.1rem' }}>schedule</span>
                  Added {new Date(spot.created_at + 'Z').toLocaleString()}
                </span>
              )}
              {spot.updated_at && spot.updated_at !== spot.created_at && (
                <span>
                  <span className="material-symbols-outlined" style={{ fontSize: '0.65rem', verticalAlign: 'middle', marginRight: '0.1rem' }}>update</span>
                  Updated {new Date(spot.updated_at + 'Z').toLocaleString()}
                </span>
              )}
            </div>
            {Array.isArray(spot.mustTry) && spot.mustTry.length > 0 ? (
              <div className="hs-dish-tags">
                {spot.mustTry.map((dish) => (
                  <span key={dish.id} className="hs-dish-tag">
                    <span className="material-symbols-outlined" style={{ fontSize: '0.6rem' }}>star</span>
                    {dish.name}
                    {user?.is_admin ? (
                      <button
                        onClick={() => handleDeleteDish(dish.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 0 0 0.2rem', color: 'var(--error)', fontSize: '0.6rem', lineHeight: 1 }}
                        title="Remove dish"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '0.65rem' }}>close</span>
                      </button>
                    ) : null}
                  </span>
                ))}
              </div>
            ) : null}
            {/* Add must-try button */}
            <button
              className="hs-btn-ghost"
              onClick={() => setShowDishForm(!showDishForm)}
              style={{ fontSize: '0.7rem', padding: '0.25rem 0.5rem', marginTop: '0.35rem' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '0.8rem', verticalAlign: 'middle', marginRight: '0.15rem' }}>
                {showDishForm ? 'close' : 'add'}
              </span>
              {showDishForm ? 'Cancel' : 'Add must-try dish'}
            </button>
            {showDishForm && (
              <form className="hs-add-dish-form" onSubmit={handleAddDish}>
                <input
                  className="hs-input"
                  placeholder="e.g. Ginger Tea, Vadai"
                  value={dishInput}
                  onChange={(e) => setDishInput(e.target.value)}
                  autoFocus
                />
                <button className="hs-btn-primary" type="submit" disabled={addingDish} style={{ padding: '0.55rem 0.75rem', fontSize: '0.75rem' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>add</span>
                </button>
              </form>
            )}
            {spot.price_range ? (
              <p className="hs-detail-price">
                <span className="material-symbols-outlined" style={{ fontSize: '0.8rem', verticalAlign: 'middle', marginRight: '0.15rem' }}>
                  payments
                </span>
                {spot.price_range}
              </p>
            ) : null}
          </div>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hs-btn-primary"
            style={{ padding: '0.6rem 1rem', flexShrink: 0, fontSize: '0.8rem', borderRadius: '0.75rem' }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>directions</span>
            Directions
          </a>
        </div>

        {/* Comments Link Card */}
        <button
          className="hs-comments-link"
          onClick={() => setShowComments(!showComments)}
          style={{ width: '100%', cursor: 'pointer' }}
        >
          <div className="hs-comments-link-icon">
            <span className="material-symbols-outlined">chat_bubble</span>
          </div>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <strong style={{ fontSize: '0.85rem' }}>{spot.comments.length} Comment{spot.comments.length !== 1 ? 's' : ''}</strong>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
              {showComments ? 'Tap to collapse' : 'Read what others are saying'}
            </p>
          </div>
          <span className="material-symbols-outlined" style={{ color: 'var(--text-faint)' }}>
            {showComments ? 'expand_less' : 'chevron_right'}
          </span>
        </button>

        {/* Add Photo CTA */}
        <div className="hs-photo-cta">
          <div className="hs-photo-cta-text">
            <strong>Share your experience</strong>
            <p>Help others discover great food by adding a photo of your meal.</p>
          </div>
          <label className="hs-btn-secondary hs-upload-label" style={{ flexShrink: 0 }}>
            <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>add_a_photo</span>
            {uploading ? 'Uploading...' : 'Add Photo'}
            <input
              type="file"
              accept="image/*"
              className="hs-hidden-input"
              onChange={handlePhoto}
              disabled={uploading}
            />
          </label>
        </div>

        {/* Report */}
        <div style={{ marginBottom: '0.75rem' }}>
          <button className="hs-btn-ghost" onClick={() => setReportOpen(!reportOpen)} style={{ fontSize: '0.72rem', color: 'var(--text-faint)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '0.85rem', verticalAlign: 'middle', marginRight: '0.2rem' }}>flag</span>
            Report issue with this spot
          </button>
          {reportOpen && (
            <div className="hs-report-options" style={{ marginTop: '0.5rem' }}>
              <p>Why are you reporting this spot?</p>
              {['Fake / spam', 'Duplicate spot', 'Wrong location', 'Closed permanently'].map((r) => (
                <button key={r} className="hs-btn-sm" onClick={() => handleReport(r)} style={{ margin: '0.15rem' }}>
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Comments Section (expandable) */}
        {showComments && (
          <div className="hs-comments-section">
            <h3>Comments</h3>
            {spot.comments.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-faint)' }}>No comments yet. Be the first to share a tip!</p>
            ) : (
              <div className="hs-comments-list">
                {spot.comments.map((c) => (
                  <div key={c.id} className="hs-comment">
                    <div className="hs-comment-header">
                      {c.avatar ? (
                        <img src={c.avatar} alt="" className="hs-comment-avatar" />
                      ) : (
                        <span className="material-symbols-outlined hs-comment-avatar-placeholder" style={{ color: 'var(--text-faint)' }}>
                          account_circle
                        </span>
                      )}
                      <strong style={{ fontSize: '0.8rem' }}>{c.name || 'Anonymous'}</strong>
                      <span className="hs-comment-time">
                        {new Date(c.created_at + 'Z').toLocaleString()}
                      </span>
                    </div>
                    <p>{c.comment}</p>
                    {user?.is_admin && (
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.2rem' }}>
                        <button
                          className="hs-btn-sm"
                          onClick={() => setReplyTo({ id: c.id, name: c.name || 'Anonymous' })}
                          style={{ fontSize: '0.6rem', padding: '0.15rem 0.4rem' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '0.65rem' }}>reply</span> Reply
                        </button>
                        <button
                          className="hs-btn-sm"
                          onClick={() => handleDeleteComment(c.id)}
                          style={{ fontSize: '0.6rem', padding: '0.15rem 0.4rem', color: 'var(--error)', borderColor: 'rgba(239,68,68,0.2)' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '0.65rem' }}>delete</span> Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Admin reply form */}
            {user?.is_admin && replyTo && (
              <form className="hs-comment-form" onSubmit={handleAdminReply} style={{ marginBottom: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.65rem', color: 'var(--accent)', marginBottom: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>reply</span>
                    Replying to {replyTo.name}
                    <button type="button" onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', padding: 0 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '0.7rem' }}>close</span>
                    </button>
                  </div>
                  <input
                    className="hs-input"
                    placeholder="Reply as admin..."
                    value={adminReplyText}
                    onChange={(e) => setAdminReplyText(e.target.value)}
                    autoFocus
                  />
                </div>
                <button className="hs-btn-primary" type="submit" disabled={submitting} style={{ padding: '0.5rem 0.85rem', fontSize: '0.75rem' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>send</span>
                </button>
              </form>
            )}

            {user ? (
              <form className="hs-comment-form" onSubmit={handleComment}>
                <input
                  className="hs-input"
                  placeholder="Share a tip about this spot..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <button
                  className="hs-btn-primary"
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '0.5rem 0.85rem', fontSize: '0.75rem' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>send</span>
                </button>
              </form>
            ) : (
              <GoogleSignInButton onSignIn={handleSignIn} />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
