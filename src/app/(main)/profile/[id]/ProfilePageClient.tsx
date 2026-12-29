'use client'
import { useRouter } from 'next/navigation'
import { ArrowLeft, User as UserIcon, Calendar } from 'lucide-react'
import FollowButton from '@/components/FollowButton'
import Navbar from '@/components/Navbar'
import ProfileStories from '@/components/Profile/ProfileStories'

export interface PublicUserProfile {
  id: string
  username: string | null
  full_name: string | null
  bio: string | null
  profile_image: string | null
  created_at: string
}

interface ProfilePageClientProps {
  profile: PublicUserProfile
  stats: {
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

export default function ProfilePageClient({ profile, stats }: ProfilePageClientProps) {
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
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 500, fontFamily: 'var(--font-display)' }}>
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
          <FollowButton userId={profile.id} name={profile.full_name || profile.username || 'this person'} />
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
            ['Followers', stats.followers_count],
            ['Following', stats.following_count]
          ].map(([label, value]) => (
            <div key={label as string}>
              <div style={{ fontSize: '1.125rem', fontWeight: 500, fontFamily: 'var(--font-display)' }}>{value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>{label}</div>
            </div>
          ))}
        </div>

        <ProfileStories userId={profile.id} username={profile.username} />
      </div>
    </div>
  )
}
