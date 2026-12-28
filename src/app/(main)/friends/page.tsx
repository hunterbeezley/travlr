'use client'
import { logger } from '@/lib/logger'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import UserAvatar from '@/components/UserAvatar'
import Auth from '@/components/Auth'
import EmptyState from '@/components/EmptyState'
import { SearchX, UserPlus, Search, MapPin, Users, Folder } from 'lucide-react'

interface UserSearchResult {
  id: string
  username: string | null
  full_name: string | null
  bio: string | null
  profile_image: string | null
  location: string | null
  follower_count?: number
  collection_count?: number
  mutual_friends?: number
  is_following?: boolean
  // Present on rows from get_following_suggestions - a human-readable reason
  // ("Friend of 3 people you follow", "Similar taste in collections", etc).
  reason?: string
}

export default function FriendsPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([])
  const [suggestions, setSuggestions] = useState<UserSearchResult[]>([])
  const [friends, setFriends] = useState<UserSearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingSuggestions, setLoadingSuggestions] = useState(true)
  const [loadingFriends, setLoadingFriends] = useState(true)
  const [following, setFollowing] = useState<Set<string>>(new Set())
  // People who follow the current user - drives "Follows you" / "Follow
  // back" wording on Suggested/Search rows. Not used to gate the Friends
  // tab: in this product "friend" and "follow" are the same relationship
  // (see get_friends_public_collections, which is just "collections from
  // people you follow"), so a one-directional follow already counts.
  const [followerIds, setFollowerIds] = useState<Set<string>>(new Set())
  // Suggestions dismissed via "Remove" this session. Not persisted - there's
  // no schema for a durable dismissal list, and a suggestion resurfacing on
  // next visit is an acceptable tradeoff over adding one for this pass.
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())
  // Follow/unfollow requests in flight, keyed by user id, so a row's button
  // can disable itself and a double-tap can't fire two conflicting requests.
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'search' | 'suggestions' | 'friends'>('suggestions')

  // Load user suggestions and following/follower state on mount
  useEffect(() => {
    if (user) {
      loadSuggestions()
      loadFollowingState()
      loadFollowerIds()
    }
  }, [user])

  // The Friends list is just everyone the user follows, with profile data
  // attached. Re-derives whenever `following` changes, so following someone
  // from Suggested immediately surfaces them here without a separate fetch.
  useEffect(() => {
    if (!user) return
    loadFriends()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, following])

  // Load which users the current user is following
  const loadFollowingState = async () => {
    try {
      const { data, error } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user?.id)

      if (error) throw error

      const followingIds = new Set(data?.map((f: any) => f.following_id) || [])
      setFollowing(followingIds)
    } catch (error) {
      logger.error('Error loading following state:', error)
    }
  }

  // Load which users follow the current user
  const loadFollowerIds = async () => {
    try {
      const { data, error } = await supabase
        .from('user_follows')
        .select('follower_id')
        .eq('following_id', user?.id)

      if (error) throw error

      setFollowerIds(new Set(data?.map((f: any) => f.follower_id) || []))
    } catch (error) {
      logger.error('Error loading follower state:', error)
    }
  }

  const loadFriends = async () => {
    try {
      setLoadingFriends(true)
      const followingIds = Array.from(following)

      if (followingIds.length === 0) {
        setFriends([])
        return
      }

      const { data, error } = await supabase
        .from('users')
        .select('id, username, full_name, bio, profile_image, location')
        .in('id', followingIds)

      if (error) throw error
      setFriends(data || [])
    } catch (error) {
      logger.error('Error loading friends:', error)
    } finally {
      setLoadingFriends(false)
    }
  }

  const loadSuggestions = async () => {
    try {
      setLoadingSuggestions(true)

      // Try to use the RPC function if it exists
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('get_following_suggestions', { p_limit: 20 })

      if (!rpcError && rpcData) {
        setSuggestions(rpcData)
      } else {
        // Fallback: Get random public users (don't require username)
        const { data, error } = await supabase
          .from('users')
          .select('id, username, full_name, bio, profile_image, location')
          .neq('id', user?.id || '')
          .limit(20)

        if (error) throw error
        setSuggestions(data || [])
      }
    } catch (error) {
      logger.error('Error loading suggestions:', error)
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    try {
      setLoading(true)

      // Use RPC function for better search with full-text indexing
      const { data, error } = await supabase.rpc('search_users', {
        search_query: query.trim(),
        result_limit: 50
      })

      if (error) throw error

      // Filter out current user
      const filteredData = (data || []).filter((u: any) => u.id !== user?.id)
      setSearchResults(filteredData)
    } catch (error) {
      logger.error('Error searching users:', error)
      setSearchResults([])
    } finally {
      setLoading(false)
    }
  }

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) {
        handleSearch(searchQuery)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleFollow = async (userId: string) => {
    if (pendingIds.has(userId)) return
    setPendingIds(prev => new Set(prev).add(userId))
    try {
      // Try RPC function first
      const { data, error: rpcError } = await supabase
        .rpc('follow_user', { p_following_id: userId })

      // Check both Supabase error and function's returned error
      if (rpcError || (data && typeof data === 'object' && 'error' in data)) {
        const errorMsg = rpcError?.message || (data as any)?.error || 'Unknown error'
        logger.log('RPC failed:', errorMsg, '- using fallback for follow')

        // Fallback: Direct insert into user_follows table
        const { error: insertError } = await supabase
          .from('user_follows')
          .insert({
            follower_id: user?.id,
            following_id: userId
          })

        if (insertError) {
          logger.error('Fallback insert failed:', insertError)
          throw new Error(insertError.message)
        }
      }

      setFollowing(prev => new Set(prev).add(userId))
    } catch (error) {
      logger.error('Error following user:', error)
      alert('Failed to follow user. Please try again.')
    } finally {
      setPendingIds(prev => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }

  const handleUnfollow = async (userId: string) => {
    if (pendingIds.has(userId)) return
    setPendingIds(prev => new Set(prev).add(userId))
    try {
      // Try RPC function first
      const { data, error: rpcError } = await supabase
        .rpc('unfollow_user', { p_following_id: userId })

      // Check both Supabase error and function's returned error
      if (rpcError || (data && typeof data === 'object' && 'error' in data)) {
        const errorMsg = rpcError?.message || (data as any)?.error || 'Unknown error'
        logger.log('RPC failed:', errorMsg, '- using fallback for unfollow')

        // Fallback: Direct delete from user_follows table
        const { error: deleteError } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', user?.id)
          .eq('following_id', userId)

        if (deleteError) {
          logger.error('Fallback delete failed:', deleteError)
          throw new Error(deleteError.message)
        }
      }

      setFollowing(prev => {
        const newSet = new Set(prev)
        newSet.delete(userId)
        return newSet
      })
    } catch (error) {
      logger.error('Error unfollowing user:', error)
      alert('Failed to unfollow user. Please try again.')
    } finally {
      setPendingIds(prev => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }

  // "Remove" on a suggestion just hides it from this session's list - there
  // is no durable dismissal table to persist it against.
  const handleDismissSuggestion = (userId: string) => {
    setDismissedIds(prev => new Set(prev).add(userId))
  }

  // A row's button reads "Following" once followed, "Follow back" when the
  // other person already follows the current user and it isn't mutual yet,
  // and "Follow" otherwise - matching TikTok's suggested-friends wording.
  const getButtonLabel = (userId: string) => {
    if (following.has(userId)) return 'Following'
    if (followerIds.has(userId)) return 'Follow back'
    return 'Follow'
  }

  // contextLine: the small relationship line under the username ("Follows
  // you", "Friend of 3 people you follow", etc) - undefined renders nothing.
  // onRemove/removeLabel: when present, shows a second button (dismiss a
  // suggestion, or unfollow from the Friends tab) beside Follow/Following.
  const renderUserCard = (
    user: UserSearchResult,
    options: { contextLine?: string; onRemove?: (userId: string) => void; removeLabel?: string } = {}
  ) => {
    const { contextLine, onRemove, removeLabel = 'Remove' } = options
    const isPending = pendingIds.has(user.id)
    const isFollowing = following.has(user.id)
    const buttonLabel = getButtonLabel(user.id)

    return (
      <div
        key={user.id}
        style={{
          padding: '1rem',
          background: 'var(--card)',
          border: '1px solid var(--border)',
          transition: 'var(--transition)'
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '1rem',
          marginBottom: onRemove ? '1rem' : 0
        }}>
          {/* Avatar */}
          <div
            onClick={() => router.push(`/profile/${user.id}`)}
            style={{ cursor: 'pointer' }}
          >
            <UserAvatar
              profileImageUrl={user.profile_image}
              email={user.username || user.full_name || ''}
              size="list"
            />
          </div>

          {/* User Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              onClick={() => router.push(`/profile/${user.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <h3 style={{
                fontSize: '1rem',
                fontWeight: 500,
                marginBottom: '0.25rem',
                fontFamily: 'var(--font-display)'
              }}>
                {user.full_name || user.username || 'Travlr user'}
              </h3>
              <p style={{
                fontSize: '0.875rem',
                color: 'var(--muted-foreground)',
                marginBottom: '0.5rem'
              }}>
                {user.username ? `@${user.username}` : 'No username yet'}
              </p>
            </div>

            {contextLine && (
              <p style={{
                fontSize: '0.75rem',
                color: 'var(--muted-foreground)',
                marginBottom: '0.5rem'
              }}>
                {contextLine}
              </p>
            )}

            {user.bio && (
              <p style={{
                fontSize: '0.875rem',
                color: 'var(--foreground)',
                marginBottom: '0.75rem',
                lineHeight: '1.5'
              }}>
                {user.bio}
              </p>
            )}

            {user.location && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                color: 'var(--muted-foreground)',
                marginBottom: '0.75rem'
              }}>
                <MapPin size={12} strokeWidth={2} /> {user.location}
              </div>
            )}

            {/* Stats */}
            <div style={{
              display: 'flex',
              gap: '1rem',
              fontSize: '0.75rem',
              color: 'var(--muted-foreground)'
            }}>
              {user.follower_count !== undefined && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Users size={12} strokeWidth={2} /> {user.follower_count} followers
                </span>
              )}
              {user.collection_count !== undefined && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Folder size={12} strokeWidth={2} /> {user.collection_count} collections
                </span>
              )}
            </div>
          </div>

          {/* Follow button - alone when there's no Remove pairing */}
          {!onRemove && (
            <button
              onClick={() => isFollowing ? handleUnfollow(user.id) : handleFollow(user.id)}
              disabled={isPending}
              style={{
                padding: '0.5rem 1rem',
                background: isFollowing ? 'var(--muted)' : 'var(--accent)',
                color: isFollowing ? 'var(--muted-foreground)' : 'var(--accent-foreground)',
                border: isFollowing ? '1px solid var(--border)' : 'none',
                borderRadius: 'var(--radius)',
                cursor: isPending ? 'default' : 'pointer',
                opacity: isPending ? 0.6 : 1,
                fontSize: '0.75rem',
                fontWeight: '600',
                fontFamily: 'var(--font-body)',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => {
                if (!isFollowing && !isPending) {
                  e.currentTarget.style.background = 'var(--accent-hover)'
                }
              }}
              onMouseLeave={(e) => {
                if (!isFollowing && !isPending) {
                  e.currentTarget.style.background = 'var(--accent)'
                }
              }}
            >
              {buttonLabel}
            </button>
          )}
        </div>

        {/* Remove + Follow pair - a full-width row below the avatar/info,
            matching the paired-button pattern on TikTok's friends list. */}
        {onRemove && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => onRemove(user.id)}
              disabled={isPending}
              style={{
                flex: 1,
                padding: '0.5rem 1rem',
                background: 'var(--muted)',
                color: 'var(--foreground)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                cursor: isPending ? 'default' : 'pointer',
                opacity: isPending ? 0.6 : 1,
                fontSize: '0.75rem',
                fontWeight: '600',
                fontFamily: 'var(--font-body)',
                transition: 'var(--transition)'
              }}
            >
              {removeLabel}
            </button>
            <button
              onClick={() => isFollowing ? handleUnfollow(user.id) : handleFollow(user.id)}
              disabled={isPending}
              style={{
                flex: 1,
                padding: '0.5rem 1rem',
                background: isFollowing ? 'var(--muted)' : 'var(--accent)',
                color: isFollowing ? 'var(--muted-foreground)' : 'var(--accent-foreground)',
                border: isFollowing ? '1px solid var(--border)' : 'none',
                borderRadius: 'var(--radius)',
                cursor: isPending ? 'default' : 'pointer',
                opacity: isPending ? 0.6 : 1,
                fontSize: '0.75rem',
                fontWeight: '600',
                fontFamily: 'var(--font-body)',
                transition: 'var(--transition)'
              }}
            >
              {buttonLabel}
            </button>
          </div>
        )}
      </div>
    )
  }

  if (authLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh'
      }}>
        <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
      </div>
    )
  }

  if (!user) {
    return <Auth />
  }

  return (
    <>
      <Navbar />
      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
        padding: '1rem',
        paddingTop: '2.5rem',
        paddingBottom: 'calc(5rem + env(safe-area-inset-bottom))' // Space for mobile nav
      }}>
        {/* Header */}
        <div style={{
          marginBottom: '2rem'
        }}>
          <h1 style={{
            fontSize: '2rem',
            fontWeight: 500,
            fontFamily: 'var(--font-display)',
            marginBottom: '0.5rem'
          }}>
            Find Friends
          </h1>
          <p style={{
            fontSize: '0.875rem',
            color: 'var(--muted-foreground)'
          }}>
            Discover and connect with other travelers
          </p>
        </div>

        {/* Search Bar */}
        <div style={{
          marginBottom: '2rem',
          position: 'relative'
        }}>
          <input
            type="text"
            className="search-input"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              if (e.target.value) {
                setActiveTab('search')
              }
            }}
            placeholder="Search by username or name..."
            style={{
              width: '100%',
              padding: '1rem',
              paddingLeft: '3.5rem',
              border: '1px solid var(--muted-foreground)',
              borderRadius: 'var(--radius-lg)',
              fontSize: '1rem',
              background: 'var(--card)',
              color: 'var(--foreground)',
              outline: 'none',
              transition: 'var(--transition)'
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent)'
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'var(--muted-foreground)'
            }}
          />
          <div style={{
            position: 'absolute',
            left: '1.25rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--muted-foreground)',
            display: 'flex',
            alignItems: 'center'
          }}>
            <Search size={20} strokeWidth={2} />
          </div>
          {loading && (
            <div style={{
              position: 'absolute',
              right: '1rem',
              top: '50%',
              transform: 'translateY(-50%)'
            }}>
              <div className="spinner" style={{ width: '1.25rem', height: '1.25rem' }} />
            </div>
          )}
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          background: 'var(--muted)',
          padding: '0.25rem',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border)'
        }}>
          <button
            onClick={() => setActiveTab('friends')}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: activeTab === 'friends' ? 'var(--foreground)' : 'transparent',
              color: activeTab === 'friends' ? 'var(--background)' : 'var(--foreground)',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              fontFamily: 'var(--font-body)',
              transition: 'var(--transition)'
            }}
          >
            Friends{friends.length > 0 ? ` (${friends.length})` : ''}
          </button>
          <button
            onClick={() => setActiveTab('suggestions')}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: activeTab === 'suggestions' ? 'var(--foreground)' : 'transparent',
              color: activeTab === 'suggestions' ? 'var(--background)' : 'var(--foreground)',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              fontFamily: 'var(--font-body)',
              transition: 'var(--transition)'
            }}
          >
            Suggested
          </button>
          <button
            onClick={() => setActiveTab('search')}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: activeTab === 'search' ? 'var(--foreground)' : 'transparent',
              color: activeTab === 'search' ? 'var(--background)' : 'var(--foreground)',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              fontFamily: 'var(--font-body)',
              transition: 'var(--transition)'
            }}
          >
            Search Results
          </button>
        </div>

        {/* Content */}
        {activeTab === 'search' ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {searchQuery && searchResults.length === 0 && !loading && (
              <EmptyState
                icon={SearchX}
                title="No Results Found"
                description={`No users found matching "${searchQuery}". Try searching with a different username or name.`}
                variant="subtle"
              />
            )}

            {!searchQuery && (
              <div style={{
                padding: '3rem',
                textAlign: 'center',
                background: 'var(--muted)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--muted-foreground)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--muted-foreground)' }}>
                  <Search size={48} strokeWidth={1.5} />
                </div>
                <h3 style={{
                  fontSize: '1.25rem',
                  fontWeight: 500,
                  marginBottom: '0.5rem',
                  fontFamily: 'var(--font-display)'
                }}>
                  Search for Friends
                </h3>
                <p style={{
                  color: 'var(--muted-foreground)',
                  fontSize: '0.875rem'
                }}>
                  Enter a username or name to find people
                </p>
              </div>
            )}

            {searchResults.map((u) => renderUserCard(u, {
              contextLine: followerIds.has(u.id) && !following.has(u.id) ? 'Follows you' : undefined
            }))}
          </div>
        ) : activeTab === 'friends' ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {loadingFriends ? (
              <div style={{
                padding: '3rem',
                textAlign: 'center'
              }}>
                <div className="spinner" style={{ width: '2rem', height: '2rem', margin: '0 auto 1rem' }} />
                <p style={{ color: 'var(--muted-foreground)' }}>Loading friends...</p>
              </div>
            ) : friends.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No Friends Yet"
                description="Follow someone from Suggested or Search and they'll show up here."
                variant="subtle"
              />
            ) : (
              friends.map((u) => renderUserCard(u, {
                onRemove: handleUnfollow,
                removeLabel: 'Unfollow'
              }))
            )}
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            {loadingSuggestions ? (
              <div style={{
                padding: '3rem',
                textAlign: 'center'
              }}>
                <div className="spinner" style={{ width: '2rem', height: '2rem', margin: '0 auto 1rem' }} />
                <p style={{ color: 'var(--muted-foreground)' }}>Loading suggestions...</p>
              </div>
            ) : suggestions.filter((u) => !dismissedIds.has(u.id)).length === 0 ? (
              <EmptyState
                icon={UserPlus}
                title="No Suggestions Yet"
                description="Check back later for personalized suggestions based on your activity and connections."
                variant="subtle"
              />
            ) : (
              suggestions
                .filter((u) => !dismissedIds.has(u.id))
                .map((u) => renderUserCard(u, {
                  contextLine: followerIds.has(u.id) ? 'Follows you' : (u.reason || undefined),
                  onRemove: handleDismissSuggestion,
                  removeLabel: 'Remove'
                }))
            )}
          </div>
        )}
      </div>
    </>
  )
}
