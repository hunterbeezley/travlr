'use client'
import { logger } from '@/lib/logger'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import ProfilePageClient, { PublicUserProfile, PublicCollection } from './ProfilePageClient'
import { PinPageSkeleton } from '@/components/SkeletonLoader'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function PublicProfilePage({ params }: PageProps) {
  const router = useRouter()
  const { user: viewer, loading: authLoading } = useAuth()
  const [profileUserId, setProfileUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<PublicUserProfile | null>(null)
  const [collections, setCollections] = useState<PublicCollection[]>([])
  const [stats, setStats] = useState({ public_collections_count: 0, followers_count: 0, following_count: 0 })
  const [loading, setLoading] = useState(true)
  const [notFoundError, setNotFoundError] = useState(false)

  useEffect(() => {
    async function unwrapParams() {
      const resolved = await params
      setProfileUserId(resolved.id)
    }
    unwrapParams()
  }, [params])

  // Viewing your own profile page belongs on the editable /profile, not
  // this read-only view
  useEffect(() => {
    if (!authLoading && profileUserId && viewer?.id === profileUserId) {
      router.replace('/profile')
    }
  }, [authLoading, profileUserId, viewer, router])

  useEffect(() => {
    if (!profileUserId || (viewer && viewer.id === profileUserId)) return

    async function loadData() {
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('id, username, full_name, bio, profile_image, created_at')
          .eq('id', profileUserId)
          .single()

        if (profileError || !profileData) {
          logger.error('Error fetching public profile:', profileError)
          setNotFoundError(true)
          setLoading(false)
          return
        }

        setProfile(profileData)

        const [{ data: collectionsData }, { data: statsData }] = await Promise.all([
          supabase.rpc('get_user_collections_with_stats', { user_uuid: profileUserId }),
          supabase.rpc('get_user_stats', { user_uuid: profileUserId })
        ])

        setCollections((collectionsData || []).filter((c: PublicCollection) => c.is_public))
        if (statsData) {
          setStats({
            public_collections_count: statsData.public_collections_count ?? 0,
            followers_count: statsData.followers_count ?? 0,
            following_count: statsData.following_count ?? 0
          })
        }

        setLoading(false)
      } catch (error) {
        logger.error('Error loading public profile:', error)
        setNotFoundError(true)
        setLoading(false)
      }
    }

    loadData()
  }, [profileUserId, viewer])

  if (loading || authLoading) {
    return <PinPageSkeleton />
  }

  if (notFoundError || !profile) {
    return notFound()
  }

  return <ProfilePageClient profile={profile} collections={collections} stats={stats} />
}
