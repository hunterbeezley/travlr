'use client'
import { logger } from '@/lib/logger'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import ProfilePageClient, { PublicUserProfile } from './ProfilePageClient'
import { PinPageSkeleton } from '@/components/SkeletonLoader'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function PublicProfilePage({ params }: PageProps) {
  const router = useRouter()
  const { user: viewer, loading: authLoading } = useAuth()
  const [profileUserId, setProfileUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<PublicUserProfile | null>(null)
  const [stats, setStats] = useState({ followers_count: 0, following_count: 0 })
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

        const { data: statsData } = await supabase.rpc('get_user_stats', { user_uuid: profileUserId })
        if (statsData) {
          setStats({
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

  return <ProfilePageClient profile={profile} stats={stats} />
}
