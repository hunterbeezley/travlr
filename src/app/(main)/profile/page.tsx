'use client'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ProfileCompletion from '@/components/ProfileCompletion'
import ProfilePictureUpload from '@/components/ProfilePictureUpload'
import Navbar from '@/components/Navbar'
import ProfileStories from '@/components/Profile/ProfileStories'
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import { MapPin, Link2, Mail, Calendar } from 'lucide-react'

interface UserProfile {
  id: string
  email?: string
  username?: string | null
  full_name?: string | null
  bio?: string | null
  location?: string | null
  website?: string | null
  profile_image?: string | null
  created_at: string
  updated_at?: string
}

// Helper function to get display name
const getDisplayName = (profile: UserProfile | null): string => {
  if (profile?.full_name) return profile.full_name
  if (profile?.username) return profile.username
  // Generate anonymous name based on user ID
  if (profile?.id) {
    const shortId = profile.id.slice(0, 8)
    return `anon${shortId}`
  }
  return 'Anonymous User'
}

export default function ProfilePage() {
  const { user, profile, loading, refreshProfile } = useAuth()
  const router = useRouter()
  const [showProfileCompletion, setShowProfileCompletion] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    username: '',
    full_name: '',
    bio: '',
    location: '',
    website: ''
  })
  const [updateLoading, setUpdateLoading] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [updateError, setUpdateError] = useState('')

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // Initialize edit form when profile loads
  useEffect(() => {
    if (profile) {
      setEditForm({
        username: profile.username || '',
        full_name: profile.full_name || '',
        bio: profile.bio || '',
        location: profile.location || '',
        website: profile.website || ''
      })
    }
  }, [profile])

  // Redirect to home if user is not logged in
  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [loading, user, router])

  // Check if profile is incomplete and show completion modal
  useEffect(() => {
    if (user && profile && !loading) {
      const isIncomplete = !profile.username
      setShowProfileCompletion(isIncomplete)
    }
  }, [user, profile, loading])

  // Periodic session refresh to prevent expiration (every 5 minutes)
  useEffect(() => {
    if (!user) return

    const refreshInterval = setInterval(async () => {
      logger.log('Refreshing session to prevent expiration...')
      const { error } = await supabase.auth.refreshSession()

      if (error) {
        logger.error('Session refresh failed:', error)
      } else {
        logger.log('Session refreshed successfully')
      }
    }, 5 * 60 * 1000) // 5 minutes

    return () => clearInterval(refreshInterval)
  }, [user])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setUpdateLoading(true)
    setUpdateError('')

    try {
      logger.log('Updating profile with data:', {
        username: editForm.username.trim(),
        full_name: editForm.full_name.trim() || null,
        bio: editForm.bio.trim() || null,
        location: editForm.location.trim() || null,
        website: editForm.website.trim() || null,
      })

      const { data, error } = await supabase
        .from('users')
        .update({
          username: editForm.username.trim(),
          full_name: editForm.full_name.trim() || null,
          bio: editForm.bio.trim() || null,
          location: editForm.location.trim() || null,
          website: editForm.website.trim() || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id)
        .select('id')

      logger.log('Update result:', { data, error })

      if (error) throw error

      logger.log('Refreshing profile...')
      await refreshProfile()
      logger.log('Profile refreshed, closing edit mode')
      setIsEditing(false)
    } catch (error) {
      logger.error('Error updating profile:', error)
      setUpdateError(error instanceof Error && error.message ? error.message : 'Failed to update profile')
    } finally {
      setUpdateLoading(false)
    }
  }

  // Show loading state
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background)'
      }}>
        <div style={{ 
          textAlign: 'center',
          padding: '2rem'
        }}>
          <div className="spinner" style={{ 
            width: '2rem', 
            height: '2rem',
            margin: '0 auto 1rem'
          }} />
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  // Show loading state if user is not logged in (redirect happens in useEffect)
  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--background)'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '2rem'
        }}>
          <div className="spinner" style={{
            width: '2rem',
            height: '2rem',
            margin: '0 auto 1rem'
          }} />
          <p>Redirecting to login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      {/* Profile Completion Modal */}
      {showProfileCompletion && (
        <ProfileCompletion
          onComplete={async () => {
            // Wait for profile to refresh before closing modal
            await refreshProfile()
            setShowProfileCompletion(false)
          }}
        />
      )}

      {/* Navigation Bar */}
      <Navbar />

      {/* Main Profile Content */}
      <main style={{
        paddingTop: '2.5rem',
        minHeight: '100vh',
        background: 'var(--background)'
      }}>
        <div className="profile-container-wrapper" style={{
          maxWidth: '800px',
          margin: '0 auto',
          padding: '2rem'
        }}>
          {/* Profile Header */}
          <div className="profile-header-card" style={{
            background: 'var(--card-elevated)',
            borderRadius: 'var(--radius-xl)',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: 'var(--shadow)'
          }}>
            <div className="profile-header-content" style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '2rem'
            }}>
              {/* Avatar with Upload */}
              <ProfilePictureUpload
                currentImageUrl={profile?.profile_image}
                onImageUploaded={async (url) => {
                  // Update the profile in the database
                  try {
                    logger.log('=== Avatar Upload Start ===')
                    logger.log('User ID:', user.id)
                    logger.log('Image URL:', url)

                    // Check session first
                    const { data: { session } } = await supabase.auth.getSession()
                    logger.log('Session exists:', !!session)
                    logger.log('Session user ID:', session?.user?.id)
                    logger.log('User ID matches session:', user.id === session?.user?.id)

                    // Try update without .single() first to see if any rows are affected
                    const { data, error, count } = await supabase
                      .from('users')
                      .update({
                        profile_image: url,
                        updated_at: new Date().toISOString()
                      })
                      .eq('id', user.id)
                      .select('id')

                    logger.log('Update result:', { data, error, count, rowCount: data?.length })

                    if (error) {
                      logger.error('Error updating profile image:', error)
                      logger.error('Error details:', JSON.stringify(error, null, 2))
                      setPhotoError("Your new photo didn't save. Try again in a moment.")
                      return
                    }

                    if (!data || data.length === 0) {
                      logger.error('Update returned 0 rows - RLS or user ID mismatch?')
                      setPhotoError("Your new photo didn't save. Sign out and back in, then try again.")
                      return
                    }

                    setPhotoError('')
                    logger.log('Avatar updated successfully, refreshing profile...')
                    await refreshProfile()
                    logger.log('Profile refreshed')
                  } catch (error) {
                    logger.error('Error updating profile image:', error)
                    setPhotoError("Your new photo didn't save. Check your connection and try again.")
                  }
                }}
                onImageDeleted={async () => {
                  // Remove the profile image from the database
                  try {
                    logger.log('Deleting avatar from database...')
                    const { data, error } = await supabase
                      .from('users')
                      .update({
                        profile_image: null,
                        updated_at: new Date().toISOString()
                      })
                      .eq('id', user.id)
                      .select('id')
                      .single()

                    logger.log('Avatar delete result:', { data, error })

                    if (error) {
                      logger.error('Error deleting profile image:', error)
                      logger.error('Error details:', JSON.stringify(error, null, 2))
                      setPhotoError("Your photo wasn't removed. Try again in a moment.")
                      return
                    }

                    setPhotoError('')
                    logger.log('Avatar deleted successfully, refreshing profile...')
                    await refreshProfile()
                    logger.log('Profile refreshed')
                  } catch (error) {
                    logger.error('Error deleting profile image:', error)
                    setPhotoError("Your photo wasn't removed. Check your connection and try again.")
                  }
                }}
                userId={user.id}
                userInitials={user.email?.split('@')[0].slice(0, 2).toUpperCase() || 'US'}
              />
              {photoError && (
                <p role="alert" style={{ color: 'var(--destructive)', fontSize: '0.9375rem', margin: 0 }}>
                  {photoError}
                </p>
              )}

              {/* Profile Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="profile-title-section" style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                  gap: '1rem'
                }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h1 style={{
                      fontSize: '2rem',
                      fontWeight: 500,
                      margin: 0,
                      marginBottom: '0.5rem',
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word'
                    }}>
                      {getDisplayName(profile)}
                    </h1>
                    <p style={{
                      fontSize: '1.125rem',
                      color: 'var(--muted-foreground)',
                      margin: 0,
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word'
                    }}>
                      {profile?.username ? `@${profile.username}` : profile?.email || 'No username set'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => setIsEditing(!isEditing)}
                      className="profile-edit-btn"
                      style={{
                        padding: '0.625rem 1.25rem',
                        background: 'var(--accent)',
                        color: 'var(--accent-foreground)',
                        border: 'none',
                        borderRadius: 'var(--radius-pill)',
                        cursor: 'pointer',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        flexShrink: 0,
                        whiteSpace: 'nowrap',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--accent-hover)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'var(--accent)'
                      }}
                    >
                      {isEditing ? 'Cancel' : 'Edit Profile'}
                    </button>

                    {/* Friends left the main nav; it lives with your account now */}
                    <Link
                      href="/friends"
                      style={{ alignSelf: 'center', padding: '0.625rem 0.5rem', fontSize: '0.875rem', fontWeight: 600 }}
                    >
                      Friends
                    </Link>

                    <button
                      onClick={handleSignOut}
                      className="profile-logout-btn"
                      style={{
                        padding: '0.625rem 1.25rem',
                        background: 'var(--muted)',
                        color: 'var(--muted-foreground)',
                        border: 'none',
                        borderRadius: 'var(--radius-pill)',
                        cursor: 'pointer',
                        fontSize: '0.8125rem',
                        fontWeight: '600',
                        transition: 'all 0.2s ease',
                        flexShrink: 0,
                        whiteSpace: 'nowrap'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--destructive)'
                        e.currentTarget.style.color = 'var(--destructive-foreground)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'var(--muted)'
                        e.currentTarget.style.color = 'var(--muted-foreground)'
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </div>

                {/* Profile Details */}
                {!isEditing ? (
                  <div>
                    {profile?.bio && (
                      <p style={{
                        fontSize: '1rem',
                        lineHeight: '1.6',
                        marginBottom: '1rem',
                        color: 'var(--foreground)'
                      }}>
                        {profile.bio}
                      </p>
                    )}

                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      fontSize: '0.875rem',
                      color: 'var(--muted-foreground)'
                    }}>
                      {profile?.location && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontFamily: 'var(--font-body)', fontSize: '0.75rem' }}>
                          <MapPin size={14} strokeWidth={2} /> {profile.location}
                        </div>
                      )}
                      {profile?.website && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                          <Link2 size={14} strokeWidth={2} /> <a
                            href={profile.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: 'var(--accent)',
                              textDecoration: 'none'
                            }}
                          >
                            {profile.website}
                          </a>
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Mail size={14} strokeWidth={2} /> {user.email}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <Calendar size={14} strokeWidth={2} /> Joined {new Date(profile?.created_at || '').toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Edit Form */
                  <form onSubmit={handleEditSubmit}>
                    {updateError && (
                      <div style={{
                        padding: '0.75rem',
                        background: 'var(--destructive)',
                        color: 'var(--destructive-foreground)',
                        borderRadius: 'var(--radius)',
                        marginBottom: '1rem',
                        fontSize: '0.875rem'
                      }}>
                        {updateError}
                      </div>
                    )}

                    <div style={{
                      display: 'grid',
                      gap: '1rem',
                      marginBottom: '1.5rem'
                    }}>
                      <div>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          marginBottom: '0.5rem'
                        }}>
                          Username *
                        </label>
                        <input
                          type="text"
                          value={editForm.username}
                          onChange={(e) => setEditForm(prev => ({
                            ...prev,
                            username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '')
                          }))}
                          required
                          maxLength={30}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.875rem',
                            background: 'var(--background)'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          marginBottom: '0.5rem'
                        }}>
                          Full Name <span style={{ color: 'var(--muted-foreground)', fontWeight: '400' }}>(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={editForm.full_name}
                          onChange={(e) => setEditForm(prev => ({
                            ...prev,
                            full_name: e.target.value
                          }))}
                          maxLength={100}
                          placeholder="Leave blank for anonymous username"
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.875rem',
                            background: 'var(--background)'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          marginBottom: '0.5rem'
                        }}>
                          Bio
                        </label>
                        <textarea
                          value={editForm.bio}
                          onChange={(e) => setEditForm(prev => ({
                            ...prev,
                            bio: e.target.value
                          }))}
                          maxLength={200}
                          rows={3}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.875rem',
                            background: 'var(--background)',
                            resize: 'vertical'
                          }}
                        />
                        <div style={{
                          fontSize: '0.75rem',
                          color: 'var(--muted-foreground)',
                          marginTop: '0.25rem'
                        }}>
                          {editForm.bio.length}/200 characters
                        </div>
                      </div>

                      <div>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          marginBottom: '0.5rem'
                        }}>
                          Location
                        </label>
                        <input
                          type="text"
                          value={editForm.location}
                          onChange={(e) => setEditForm(prev => ({
                            ...prev,
                            location: e.target.value
                          }))}
                          maxLength={100}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.875rem',
                            background: 'var(--background)'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{
                          display: 'block',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          marginBottom: '0.5rem'
                        }}>
                          Website
                        </label>
                        <input
                          type="url"
                          value={editForm.website}
                          onChange={(e) => setEditForm(prev => ({
                            ...prev,
                            website: e.target.value
                          }))}
                          style={{
                            width: '100%',
                            padding: '0.75rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.875rem',
                            background: 'var(--background)'
                          }}
                        />
                      </div>
                    </div>

                    <div style={{
                      display: 'flex',
                      gap: '1rem'
                    }}>
                      <button
                        type="submit"
                        disabled={updateLoading || !editForm.username.trim()}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: updateLoading ? 'var(--muted)' : 'var(--accent)',
                          color: 'var(--accent-foreground)',
                          border: 'none',
                          borderRadius: 'var(--radius)',
                          cursor: updateLoading ? 'not-allowed' : 'pointer',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          transition: 'var(--transition)'
                        }}
                      >
                        {updateLoading ? (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}>
                            <div className="spinner" style={{
                              width: '1rem',
                              height: '1rem'
                            }} />
                            Saving...
                          </div>
                        ) : (
                          'Save Changes'
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false)
                          setUpdateError('')
                          // Reset form to current profile data
                          if (profile) {
                            setEditForm({
                              username: profile.username || '',
                              full_name: profile.full_name || '',
                              bio: profile.bio || '',
                              location: profile.location || '',
                              website: profile.website || ''
                            })
                          }
                        }}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: 'var(--muted)',
                          color: 'var(--foreground)',
                          border: 'none',
                          borderRadius: 'var(--radius)',
                          cursor: 'pointer',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          transition: 'var(--transition)'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          <ProfileStories userId={user.id} username={profile?.username ?? null} isOwner />
        </div>
      </main>
    </div>
  )
}
