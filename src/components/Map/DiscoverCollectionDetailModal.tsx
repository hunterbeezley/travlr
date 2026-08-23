'use client'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Z_INDEX } from '@/lib/mapUiConstants'
import { X, User, ArrowRight } from 'lucide-react'

export interface DiscoverCollectionDetailPin {
  id: string
  title: string
}

export interface DiscoverCollectionDetailData {
  id: string
  title: string
  description: string | null
  pins: DiscoverCollectionDetailPin[]
  // Creator + cover art - already fetched as part of the Discover-in-bounds
  // query, just not previously surfaced here.
  user_id: string
  username: string
  user_profile_image: string | null
  first_pin_image: string | null
  pin_count: number
}

interface DiscoverCollectionDetailModalProps {
  collection: DiscoverCollectionDetailData
  loading?: boolean
  onClose: () => void
  onFork: (pinId: string, pinTitle: string) => void
}

// Discover collection detail modal - shown when a Discover marker or sidebar
// card is clicked. Pins are fetched on demand by the caller when opened, so
// `loading` covers the brief gap before they arrive.
export default function DiscoverCollectionDetailModal({
  collection,
  loading,
  onClose,
  onFork,
}: DiscoverCollectionDetailModalProps) {
  const router = useRouter()
  const { user } = useAuth()

  const goToProfile = () => {
    router.push(`/profile/${collection.user_id}`)
  }

  const goToCollection = () => {
    router.push(`/collections/${collection.id}`)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: Z_INDEX.discoverDetailModalBackdrop,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--background)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          maxWidth: '480px',
          width: '90%',
          maxHeight: '85vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cover image */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: collection.first_pin_image ? '180px' : 'auto',
            borderTopLeftRadius: 'var(--radius-lg)',
            borderTopRightRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}
        >
          {collection.first_pin_image && (
            <img
              src={collection.first_pin_image}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          )}
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '0.75rem',
              right: '0.75rem',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(12, 12, 14, 0.7)',
              backdropFilter: 'blur(4px)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#F4F4F5',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1.25rem' }}>
          <h2 style={{ margin: 0, marginBottom: '0.5rem', fontSize: '1.25rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
            {collection.title}
          </h2>

          {collection.description && (
            <p style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginBottom: '1rem', lineHeight: 1.5 }}>
              {collection.description}
            </p>
          )}

          {/* Creator row - click through to their profile */}
          <button
            onClick={goToProfile}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              width: '100%',
              padding: '0.625rem',
              marginBottom: '1rem',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            {collection.user_profile_image ? (
              <img
                src={collection.user_profile_image}
                alt={collection.username}
                style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <User size={16} color="var(--muted-foreground)" />
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.6875rem', color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Curated by
              </div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                @{collection.username || 'anonymous'}
              </div>
            </div>
            <ArrowRight size={16} color="var(--muted-foreground)" style={{ flexShrink: 0 }} />
          </button>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {collection.pin_count} {collection.pin_count === 1 ? 'place' : 'places'}
            </div>
            {loading ? (
              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
                Loading places...
              </div>
            ) : collection.pins.length === 0 ? (
              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
                No places in this collection yet.
              </div>
            ) : collection.pins.map(pin => (
              <div
                key={pin.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                }}
              >
                <button
                  onClick={() => router.push(`/pins/${pin.id}`)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--foreground)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textDecorationColor: 'transparent',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.textDecorationColor = 'var(--foreground)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.textDecorationColor = 'transparent' }}
                >
                  {pin.title}
                </button>
                {user && (
                  <button
                    onClick={() => onFork(pin.id, pin.title)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      background: 'var(--accent)',
                      color: 'white',
                      border: 'none',
                      borderRadius: 'var(--radius)',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      fontFamily: 'var(--font-body)',
                      cursor: 'pointer',
                      flexShrink: 0,
                      marginLeft: '0.75rem',
                    }}
                  >
                    + Add to collection
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={goToCollection}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: 'transparent',
              border: '2px solid var(--accent)',
              color: 'var(--accent)',
              borderRadius: 'var(--radius)',
              fontSize: '0.8125rem',
              fontWeight: 700,
              fontFamily: 'var(--font-body)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            View full collection <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
