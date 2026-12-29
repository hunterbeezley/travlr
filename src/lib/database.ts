// src/lib/database.ts
import { removePhotos } from './stories/photos'
import { getOwnSavedStories, getOwnStoryData, getOwnStoryPhotoPaths } from './stories/accountData'
import { supabase } from './supabase'
import { logger } from './logger'

export interface Notification {
  id: string
  type: 'new_follower' | 'friend_collection' | 'collection_comment' | 'mention'
  title: string
  message: string
  actor_id: string | null
  actor_username: string | null
  actor_profile_image: string | null
  related_id: string | null
  is_read: boolean
  created_at: string
}

export class DatabaseService {
  /**
   * Check if user is following another user
   */
  static async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('is_following', {
        follower_uuid: followerId,
        following_uuid: followingId
      })

      if (error) {
        logger.error('Error checking follow status:', error)
        return false
      }

      return data as boolean
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return false
    }
  }

  /**
   * Follow a user
   */
  static async followUser(followingId: string): Promise<boolean> {
    logger.log('🔧 DatabaseService.followUser called for user:', followingId)

    try {
      const { data, error } = await supabase.rpc('follow_user', {
        p_following_id: followingId
      })

      if (error) {
        logger.error('❌ Error following user:', error)
        return false
      }

      logger.log('✅ User followed successfully')
      return data as boolean
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return false
    }
  }

  /**
   * Unfollow a user
   */
  static async unfollowUser(followingId: string): Promise<boolean> {
    logger.log('🔧 DatabaseService.unfollowUser called for user:', followingId)

    try {
      const { data, error } = await supabase.rpc('unfollow_user', {
        p_following_id: followingId
      })

      if (error) {
        logger.error('❌ Error unfollowing user:', error)
        return false
      }

      logger.log('✅ User unfollowed successfully')
      return data as boolean
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return false
    }
  }

  /**
   * Get user notifications
   */
  static async getUserNotifications(limit: number = 50): Promise<Notification[]> {
    try {
      const { data, error } = await supabase.rpc('get_user_notifications', {
        limit_count: limit
      })

      if (error) {
        logger.error('Error fetching notifications:', error)
        return []
      }

      return data || []
    } catch (error) {
      logger.error('Error in getUserNotifications:', error)
      return []
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadNotificationCount(): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('get_unread_notification_count')

      if (error) {
        logger.error('Error fetching unread count:', error)
        return 0
      }

      return data || 0
    } catch (error) {
      logger.error('Error in getUnreadNotificationCount:', error)
      return 0
    }
  }

  /**
   * Mark notification as read
   */
  static async markNotificationRead(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)

      if (error) {
        logger.error('Error marking notification as read:', error)
        return false
      }

      return true
    } catch (error) {
      logger.error('Error in markNotificationRead:', error)
      return false
    }
  }

  /**
   * Mark all notifications as read for current user
   */
  static async markAllNotificationsRead(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        logger.error('No authenticated user')
        return false
      }

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)

      if (error) {
        logger.error('Error marking all notifications as read:', error)
        return false
      }

      return true
    } catch (error) {
      logger.error('Error in markAllNotificationsRead:', error)
      return false
    }
  }

  /**
   * Export all user data (GDPR Right to Data Portability)
   */
  static async exportUserData(): Promise<any> {
    try {
      const { data, error } = await supabase.rpc('export_user_data')

      if (error) {
        logger.error('Error exporting user data:', error)
        throw new Error(error.message)
      }

      return { ...data, stories: await getOwnStoryData(), saved_stories: await getOwnSavedStories() }
    } catch (error) {
      logger.error('Error in exportUserData:', error)
      throw error
    }
  }

  /**
   * Delete user account and all associated data (GDPR Right to Erasure)
   */
  static async deleteUserAccount(): Promise<{ success: boolean; error?: string }> {
    try {
      // Files outlive the rows that point to them, so list them first
      const storyPhotos = await getOwnStoryPhotoPaths()
      const { data, error } = await supabase.rpc('delete_user_account')

      if (error) {
        logger.error('Error deleting user account:', error)
        return { success: false, error: error.message }
      }

      if (data.success) {
        await removePhotos([...storyPhotos, ...(data.image_paths ?? [])])
      }

      // Also sign out after deletion
      await supabase.auth.signOut()

      return data
    } catch (error: any) {
      logger.error('Error in deleteUserAccount:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * Record user consent (GDPR compliance)
   */
  static async recordConsent(
    consentType: 'cookies' | 'analytics' | 'data_collection',
    consented: boolean,
    sessionId?: string
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('record_user_consent', {
        p_consent_type: consentType,
        p_consented: consented,
        p_session_id: sessionId || null
      })

      if (error) {
        logger.error('Error recording consent:', error)
        return false
      }

      return data.success
    } catch (error) {
      logger.error('Error in recordConsent:', error)
      return false
    }
  }

}
