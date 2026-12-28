'use client'
import { useRouter } from 'next/navigation'
import { ArrowLeft, User as UserIcon, Calendar, Folder } from 'lucide-react'
import FollowButton from '@/components/FollowButton'
import Navbar from '@/components/Navbar'

export interface PublicUserProfile {
  id: string
  username: string | null
  full_name: string | null
  bio: string | null
  profile_image: string | null
  created_at: string
}

export interface PublicCollection {
  id: string
  title: string
  description: string | null
  is_public: boolean
  pin_count?: number
  first_pin_image?: string | null
  color?: string
}

interface ProfilePageClientProps {
  profile: PublicUserProfile
  collections: PublicCollection[]
  stats: {
    public_collections_count: number
    followers_count: number
    following_count: number
  }
}

const getDisplayName = (profile: PublicUserProfile): string => {
  if (profile.full_name) return profile.full_name
  if (profile.username) return `@${profile.username}`
  return `anon${profile.id.slice(0, 8)}`
}

const formatJoinDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export default function ProfilePageClient({ profile, collections, stats }: ProfilePageClientProps) {
  const router = useRouter()

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', color: 'var(--foreground)' }}>
      <Navbar />

      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>
        <button
          onClick={() => router.back()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'none',
            border: 'none',
            color: 'var(--muted-foreground)',
            cursor: 'pointer',
            fontSize: '0.8125rem',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            padding: 0,
            marginBottom: '1.5rem'
          }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.5rem' }}>
          {profile.profile_image ? (
            <img
              src={profile.profile_image}
              alt={getDisplayName(profile)}
              style={{ width: '84px', height: '84px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)', flexShrink: 0 }}
            />
          ) : (
            <div style={{
              width: '84px',
              height: '84px',
              borderRadius: '50%',
              background: 'var(--muted)',
              border: '2px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <UserIcon size={36} color="var(--muted-foreground)" />
            </div>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
              {getDisplayName(profile)}
            </h1>
            {profile.full_name && profile.username && (
              <div style={{ fontSize: '0.875rem', color: 'var(--muted-foreground)', marginTop: '0.125rem' }}>
                @{profile.username}
              </div>
            )}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.75rem',
              color: 'var(--muted-foreground)',
              marginTop: '0.5rem'
            }}>
              <Calendar size={13} /> Joined {formatJoinDate(profile.created_at)}
            </div>
          </div>
        </div>

        {profile.bio && (
          <p style={{ fontSize: '0.9375rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>{profile.bio}</p>
        )}

        <div style={{ marginBottom: '1.5rem' }}>
          <FollowButton userId={profile.id} username={profile.username} size="large" />
        </div>

        {/* Stats */}
        <div style={{
          display: 'flex',
          gap: '1.5rem',
          padding: '1rem 0',
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
          marginBottom: '1.5rem'
        }}>
          {[
            ['Collections', stats.public_collections_count],
            ['Followers', stats.followers_count],
            ['Following', stats.following_count]
          ].map(([label, value]) => (
            <div key={label as string}>
              <div style={{ fontSize: '1.125rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Public collections */}
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
          Public Collections
        </div>

        {collections.length === 0 ? (
          <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--muted-foreground)', fontSize: '0.875rem', border: '1px dashed var(--border)', borderRadius: 'var(--radius)' }}>
            No public collections yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {collections.map(collection => (
              <button
                key={collection.id}
                onClick={() => router.push(`/collections/${collection.id}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: '100%',
                  padding: '0.75rem',
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  color: 'var(--foreground)'
                }}
              >
                {collection.first_pin_image ? (
                  <img
                    src={collection.first_pin_image}
                    alt=""
                    style={{ width: '48px', height: '48px', borderRadius: 'var(--radius)', objectFit: 'cover', flexShrink: 0 }}
                  />
                ) : (
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: 'var(--radius)',
                    background: collection.color ? `${collection.color}22` : 'var(--muted)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Folder size={18} color="var(--muted-foreground)" />
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {collection.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
                    {collection.pin_count || 0} pins
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
