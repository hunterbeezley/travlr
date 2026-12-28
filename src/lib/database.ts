// src/lib/database.ts
import { supabase } from './supabase'
import { convertPriceLevel } from './placeHelpers'
import { logger } from './logger'

export interface UserStats {
  collections_count: number
  public_collections_count: number
  pins_count: number
  followers_count: number
  following_count: number
  likes_received: number
}

export interface CollectionWithDetails {
  id: string
  title: string
  description: string | null
  created_at: string
  user_id: string
  username: string
  user_profile_image: string | null
  pin_count: number
  like_count: number
  first_pin_image: string | null
  color: string
}

export interface CollectionWithStats {
  id: string
  title: string
  description: string | null
  is_public: boolean
  created_at: string
  updated_at: string
  pin_count: number
  like_count: number
  first_pin_image: string | null
  color: string
  upvotes?: number
  downvotes?: number
  net_score?: number
}

export interface Pin {
  id: string
  title: string
  description: string | null
  latitude: number
  longitude: number
  image_url: string | null
  category: string | null
  created_at: string
  user_id: string
  collection_id: string
  // Google Places enriched data
  place_id: string | null
  place_name: string | null
  place_types: string[] | null
  business_status: string | null
  rating: number | null
  rating_count: number | null
  phone_number: string | null
  website: string | null
  price_level: number | null
  opening_hours: any | null
  last_place_refresh: string | null
  // Location fields for city-based discovery
  city: string | null
  state: string | null
  country: string | null
  country_code: string | null
}

export interface CollectionWithPins {
  id: string
  title: string
  description: string | null
  is_public: boolean
  created_at: string
  updated_at: string
  user_id: string
  pin_count: number
  username: string
  user_profile_image: string | null
  like_count: number
  color: string
  pins: Pin[]
}

export interface UserProfile {
  id: string
  username: string | null
  bio: string | null
  profile_image: string | null
  created_at: string
}

export interface PinImage {
  id: string
  pin_id: string
  image_url: string
  image_path: string
  upload_order: number
  created_at: string
  user_id: string
}

export interface PinCreator {
  user_id: string
  username: string | null
  profile_image: string | null
}

export interface PinCollection {
  collection_id: string
  collection_title: string
  is_public: boolean
  collection_color: string
}

export interface CompletePinData {
  // Pin basics
  id: string
  title: string
  description: string | null
  editorial_summary?: string | null
  category: string | null
  latitude: number
  longitude: number
  created_at: string

  // Creator info
  creator_id: string
  creator_username: string | null
  creator_profile_image: string | null

  // Collection info
  collection_id: string
  collection_title: string
  collection_is_public: boolean
  collection_color: string

  // Images array
  images: PinImage[]

  // Google Places enriched data
  place_id?: string | null
  place_name?: string | null
  place_types?: string[] | null
  business_status?: string | null
  rating?: number | null
  rating_count?: number | null
  phone_number?: string | null
  website?: string | null
  price_level?: number | null
  opening_hours?: any | null
  last_place_refresh?: string | null
  city?: string | null
  state?: string | null
  country?: string | null
  country_code?: string | null
}

export interface FollowingUser {
  user_id: string
  username: string | null
  profile_image: string | null
  followed_at: string
}

export interface FriendsCollection {
  id: string
  title: string
  description: string | null
  is_public: boolean
  created_at: string
  updated_at: string
  user_id: string
  username: string
  user_profile_image: string | null
  pin_count: number
  first_pin_image: string | null
  color: string
  upvotes?: number
  downvotes?: number
  net_score?: number
}

// DiscoverCollection has the same structure as FriendsCollection
export type DiscoverCollection = FriendsCollection

// Viewport-bounded Discover feed result. Deliberately its own shape rather
// than extending FriendsCollection - the bounds RPC returns list-view fields
// only (no is_public/updated_at, every row is implicitly public) plus the
// representative pin location used to place the collection's marker.
export interface DiscoverCollectionInBounds {
  id: string
  title: string
  description: string | null
  user_id: string
  username: string
  user_profile_image: string | null
  pin_count: number
  first_pin_image: string | null
  color: string
  net_score: number
  created_at: string
  rep_latitude: number
  rep_longitude: number
}

export interface CollectionPin {
  id: string
  title: string
  latitude: number
  longitude: number
}

// City-based feed interfaces
export interface CityFeedCollection {
  id: string
  title: string
  description: string | null
  is_public: boolean
  created_at: string
  updated_at: string
  user_id: string
  username: string
  user_profile_image: string | null
  pin_count: number
  first_pin_image: string | null
  color: string
  upvotes: number
  downvotes: number
  net_score: number
  city: string
  state: string | null
  country: string | null
}

export interface CityWithCollections {
  city: string
  state: string | null
  country: string | null
  country_code: string | null
  collection_count: number
}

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
   * Create a new pin
   */
  static async createPin(
    userId: string,
    collectionId: string,
    title: string,
    latitude: number,
    longitude: number,
    description?: string,
    imageUrl?: string,
    category?: string,
    city?: string | null,
    state?: string | null,
    country?: string | null,
    countryCode?: string | null
  ) {
    logger.log('🔧 DatabaseService.createPin called with:', {
      userId,
      collectionId,
      title,
      latitude,
      longitude,
      description,
      imageUrl,
      category,
      city,
      state,
      country,
      countryCode
    })

    try {
      const { data, error } = await supabase
        .from('pins')
        .insert({
          user_id: userId,
          collection_id: collectionId,
          title,
          latitude,
          longitude,
          description,
          image_url: imageUrl,
          category,
          city: city || null,
          state: state || null,
          country: country || null,
          country_code: countryCode || null
        })
        .select()
        .single()

      if (error) {
        logger.error('❌ Database error creating pin:', error)
        return { success: false, error: error.message }
      }

      logger.log('✅ Pin created successfully:', data)
      return { success: true, data }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to create pin' }
    }
  }

  /**
  * Update an existing pin
  */
  static async updatePin(
    pinId: string,
    userId: string,
    updates: {
      title?: string
      description?: string
      category?: string
      image_url?: string
    }
  ) {
    logger.log('🔧 DatabaseService.updatePin called with:', {
      pinId,
      userId,
      updates
    })

    try {
      // First verify the user owns this pin
      const { data: existingPin, error: fetchError } = await supabase
        .from('pins')
        .select('user_id')
        .eq('id', pinId)
        .single()

      if (fetchError) {
        logger.error('❌ Error fetching pin for ownership check:', fetchError)
        return { success: false, error: 'Pin not found' }
      }

      if (existingPin.user_id !== userId) {
        logger.error('❌ User does not own this pin')
        return { success: false, error: 'You can only edit your own pins' }
      }

      // Update the pin
      const { data, error } = await supabase
        .from('pins')
        .update(updates)
        .eq('id', pinId)
        .eq('user_id', userId) // Double check ownership in the query
        .select()
        .single()

      if (error) {
        logger.error('❌ Database error updating pin:', error)
        return { success: false, error: error.message }
      }

      logger.log('✅ Pin updated successfully:', data)
      return { success: true, data }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to update pin' }
    }
  }

  /**
   * Delete a pin (bonus method for complete CRUD)
   */
  static async deletePin(pinId: string, userId: string) {
    logger.log('🔧 DatabaseService.deletePin called with:', { pinId, userId })

    try {
      // First verify the user owns this pin
      const { data: existingPin, error: fetchError } = await supabase
        .from('pins')
        .select('user_id, collection_id')
        .eq('id', pinId)
        .single()

      if (fetchError) {
        logger.error('❌ Error fetching pin for ownership check:', fetchError)
        return { success: false, error: 'Pin not found' }
      }

      if (existingPin.user_id !== userId) {
        logger.error('❌ User does not own this pin')
        return { success: false, error: 'You can only delete your own pins' }
      }

      logger.log('✅ Pin ownership verified, proceeding with deletion')

      // Delete pin images first (to maintain referential integrity)
      const imageCleanupResult = await this.deletePinImages(pinId, userId)
      if (!imageCleanupResult.success) {
        logger.warn('⚠️ Failed to clean up pin images, but continuing with pin deletion')
      }

      // Now delete the pin from the database
      const { error: deleteError, count } = await supabase
        .from('pins')
        .delete({ count: 'exact' })
        .eq('id', pinId)
        .eq('user_id', userId)

      if (deleteError) {
        logger.error('❌ Database error deleting pin:', deleteError)
        return { success: false, error: deleteError.message }
      }

      // Verify deletion occurred
      if (count === 0) {
        logger.error('❌ No rows were deleted - pin may not exist or user lacks permission')
        return { success: false, error: 'Pin could not be deleted' }
      }

      logger.log('✅ Pin deleted successfully, rows affected:', count)
      return { success: true, deletedPinId: pinId }

    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to delete pin' }
    }
  }

  /**
   * Get user statistics
   */
  static async getUserStats(userId: string): Promise<UserStats | null> {
    try {
      const { data, error } = await supabase.rpc('get_user_stats', {
        user_uuid: userId
      })

      if (error) {
        logger.error('Error getting user stats:', error)
        return null
      }

      return data as UserStats
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return null
    }
  }

  /**
   * Get collection with all pins and details
   */
  static async getCollectionWithPins(collectionId: string): Promise<CollectionWithPins | null> {
    try {
      const { data, error } = await supabase.rpc('get_collection_with_pin_count', {
        collection_uuid: collectionId
      })

      if (error) {
        logger.error('Error getting collection:', error)
        return null
      }

      return data as CollectionWithPins
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return null
    }
  }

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
   * Get public collections for discovery feed
   */
  static async getPublicCollections(): Promise<CollectionWithDetails[]> {
    try {
      const { data, error } = await supabase.rpc('get_public_collections_with_details')

      if (error) {
        logger.error('Error getting public collections:', error)
        return []
      }

      return data as CollectionWithDetails[]
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return []
    }
  }

  /**
   * Create a new collection
   */
  static async createCollection(
    userId: string,
    title: string,
    description?: string,
    isPublic: boolean = false
  ) {
    logger.log('🔧 DatabaseService.createCollection called with:', {
      userId,
      title,
      description,
      isPublic
    })

    try {
      const { data, error } = await supabase
        .from('collections')
        .insert({
          user_id: userId,
          title,
          description,
          is_public: isPublic
        })
        .select()
        .single()

      if (error) {
        logger.error('❌ Database error creating collection:', error)
        return { success: false, error: error.message }
      }

      logger.log('✅ Collection created successfully:', data)
      return { success: true, data }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to create collection' }
    }
  }

  /**
   * Delete a collection (and all its pins via CASCADE)
   */
  static async deleteCollection(collectionId: string, userId: string) {
    logger.log('🔧 DatabaseService.deleteCollection called with:', {
      collectionId,
      userId
    })

    try {
      // First verify the collection belongs to the user
      const { data: collection, error: fetchError } = await supabase
        .from('collections')
        .select('user_id')
        .eq('id', collectionId)
        .single()

      if (fetchError) {
        logger.error('❌ Error fetching collection:', fetchError)
        return { success: false, error: fetchError.message }
      }

      if (collection.user_id !== userId) {
        logger.error('❌ User does not own this collection')
        return { success: false, error: 'Unauthorized' }
      }

      // Delete the collection (pins will be deleted via CASCADE)
      const { error } = await supabase
        .from('collections')
        .delete()
        .eq('id', collectionId)

      if (error) {
        logger.error('❌ Database error deleting collection:', error)
        return { success: false, error: error.message }
      }

      logger.log('✅ Collection deleted successfully')
      return { success: true }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to delete collection' }
    }
  }

  /**
   * Get user's collections
   */
  static async getUserCollections(userId: string) {
    try {
      const { data, error } = await supabase
        .from('collections')
        .select('id, title, description, is_public, created_at, updated_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) {
        logger.error('Error getting user collections:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data }
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return { success: false, error: 'Failed to get collections' }
    }
  }

  /**
   * Get user's pins
   */
  static async getUserPins(userId: string): Promise<Pin[]> {
    try {
      const { data, error } = await supabase
        .from('pins')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) {
        logger.error('Error getting user pins:', error)
        return []
      }

      return data as Pin[]
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get user profile by ID
   */
  static async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, username, bio, profile_image, created_at')
        .eq('id', userId)
        .single()

      if (error && error.code !== 'PGRST116') {
        logger.error('Error getting user profile:', error)
        return null
      }

      return data as UserProfile
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return null
    }
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(
    userId: string,
    updates: Partial<Pick<UserProfile, 'username' | 'bio' | 'profile_image'>>
  ) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select('id, username, bio, profile_image')
        .single()

      if (error) {
        logger.error('Error updating profile:', error)
        return { success: false, error: error.message }
      }

      return { success: true, data }
    } catch (error) {
      logger.error('DatabaseService error:', error)
      return { success: false, error: 'Failed to update profile' }
    }
  }
  /**
 * Save multiple images for a pin to the pin_images table
 */
  static async savePinImages(
    pinId: string,
    userId: string,
    images: { image_url: string; image_path: string; upload_order: number }[]
  ) {
    logger.log('🔧 DatabaseService.savePinImages called with:', { pinId, userId, imageCount: images.length })

    if (images.length === 0) {
      logger.log('✅ No images to save')
      return { success: true, data: [] }
    }

    try {
      // Prepare image data
      const imageData = images.map(img => ({
        pin_id: pinId,
        user_id: userId,
        image_url: img.image_url,
        image_path: img.image_path,
        upload_order: img.upload_order
      }))

      const { data, error } = await supabase
        .from('pin_images')
        .insert(imageData)
        .select()

      if (error) {
        logger.error('❌ Database error saving pin images:', error)
        return { success: false, error: error.message }
      }

      logger.log('✅ Pin images saved successfully:', data)
      return { success: true, data }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to save pin images' }
    }
  }

  /**
   * Get all images for a specific pin
   */
  static async getPinImages(pinId: string): Promise<PinImage[]> {
    logger.log('🔧 DatabaseService.getPinImages called for pin:', pinId)

    try {
      const { data, error } = await supabase
        .from('pin_images')
        .select('*')
        .eq('pin_id', pinId)
        .order('upload_order', { ascending: true })

      if (error) {
        logger.error('❌ Error fetching pin images:', error)
        return []
      }

      logger.log('✅ Found pin images:', data?.length || 0)
      return data || []
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get the first image URL for a pin (for backward compatibility with map display)
   */
  static async getFirstPinImageUrl(pinId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('pin_images')
        .select('image_url')
        .eq('pin_id', pinId)
        .order('upload_order', { ascending: true })
        .limit(1)
        .single()

      if (error || !data) {
        return null
      }

      return data.image_url
    } catch (error) {
      logger.error('Error getting first pin image:', error)
      return null
    }
  }

  /**
   * Delete all images for a pin (used when deleting a pin)
   */
  static async deletePinImages(pinId: string, userId: string) {
    logger.log('🔧 DatabaseService.deletePinImages called for pin:', pinId)

    try {
      // First get the image paths so we can delete from storage
      const { data: images } = await supabase
        .from('pin_images')
        .select('image_path')
        .eq('pin_id', pinId)
        .eq('user_id', userId)

      // Delete from database
      const { error } = await supabase
        .from('pin_images')
        .delete()
        .eq('pin_id', pinId)
        .eq('user_id', userId)

      if (error) {
        logger.error('❌ Error deleting pin images from database:', error)
        return { success: false, error: error.message }
      }

      // Delete from storage (background task - don't wait for it)
      if (images && images.length > 0) {
        images.forEach(async (img) => {
          try {
            await supabase.storage
              .from('travlr-images')
              .remove([img.image_path])
          } catch (storageError) {
            logger.warn('Failed to delete image from storage:', storageError)
          }
        })
      }

      logger.log('✅ Pin images deleted successfully')
      return { success: true }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return { success: false, error: 'Failed to delete pin images' }
    }
  }

  /**
   * Check if username is available
   */
  static async isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean> {
    try {
      let query = supabase
        .from('users')
        .select('username')
        .eq('username', username)

      if (excludeUserId) {
        query = query.neq('id', excludeUserId)
      }

      const { data, error } = await query.single()

      if (error && error.code === 'PGRST116') {
        // No rows found = username is available
        return true
      }

      // Username found = not available
      return false
    } catch (error) {
      logger.error('Error checking username availability:', error)
      return false
    }
  }

  /**
   * Get pin creator information
   */
  static async getPinCreator(pinId: string): Promise<PinCreator | null> {
    logger.log('🔧 DatabaseService.getPinCreator called for pin:', pinId)

    try {
      // First get the pin to find the user_id
      const { data: pinData, error: pinError } = await supabase
        .from('pins')
        .select('user_id')
        .eq('id', pinId)
        .single()

      if (pinError || !pinData) {
        logger.error('❌ Error fetching pin:', pinError)
        return null
      }

      // Then get the user data
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('username, profile_image')
        .eq('id', pinData.user_id)
        .single()

      if (userError) {
        logger.error('❌ Error fetching user data:', userError)
        return null
      }

      return {
        user_id: pinData.user_id,
        username: userData?.username || null,
        profile_image: userData?.profile_image || null
      }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return null
    }
  }

  /**
   * Get pin collection information
   */
  static async getPinCollection(collectionId: string): Promise<PinCollection | null> {
    logger.log('🔧 DatabaseService.getPinCollection called for collection:', collectionId)

    try {
      const { data, error } = await supabase
        .from('collections')
        .select('id, title, is_public, color')
        .eq('id', collectionId)
        .single()

      if (error) {
        logger.error('❌ Error fetching collection:', error)
        return null
      }

      if (!data) {
        logger.log('❌ Collection not found')
        return null
      }

      return {
        collection_id: data.id,
        collection_title: data.title,
        is_public: data.is_public,
        collection_color: data.color
      }
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return null
    }
  }

  /**
   * Get complete pin data with creator, collection, and images
   * Fetches all pin profile information using separate queries
   */
  static async getCompletePinData(pinId: string): Promise<CompletePinData | null> {
    logger.log('🔧 DatabaseService.getCompletePinData called for pin:', pinId)

    try {
      // Fetch basic pin data
      const { data: pinData, error: pinError } = await supabase
        .from('pins')
        .select('*')
        .eq('id', pinId)
        .single()

      if (pinError || !pinData) {
        logger.error('❌ Error fetching pin data:', pinError)
        return null
      }

      // Fetch creator info
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('username, profile_image')
        .eq('id', pinData.user_id)
        .single()

      if (userError) {
        logger.warn('⚠️ Error fetching user data:', userError)
      }

      // Fetch collection info
      const { data: collectionData, error: collectionError } = await supabase
        .from('collections')
        .select('title, is_public, color')
        .eq('id', pinData.collection_id)
        .single()

      if (collectionError) {
        logger.warn('⚠️ Error fetching collection data:', collectionError)
      }

      // Fetch pin images
      const images = await this.getPinImages(pinId)

      const completePinData: CompletePinData = {
        // Pin basics
        id: pinData.id,
        title: pinData.title,
        description: pinData.description,
        editorial_summary: pinData.editorial_summary,
        category: pinData.category,
        latitude: pinData.latitude,
        longitude: pinData.longitude,
        created_at: pinData.created_at,

        // Creator info
        creator_id: pinData.user_id,
        creator_username: userData?.username || null,
        creator_profile_image: userData?.profile_image || null,

        // Collection info
        collection_id: pinData.collection_id,
        collection_title: collectionData?.title || 'Unnamed Collection',
        collection_is_public: collectionData?.is_public || false,
        collection_color: collectionData?.color || '#3b82f6',

        // Images
        images: images,

        // Google Places enriched data (pinData already has these via
        // select('*') above - just wasn't being copied onto the return value)
        place_id: pinData.place_id,
        place_name: pinData.place_name,
        place_types: pinData.place_types,
        business_status: pinData.business_status,
        rating: pinData.rating,
        rating_count: pinData.rating_count,
        phone_number: pinData.phone_number,
        website: pinData.website,
        price_level: pinData.price_level,
        opening_hours: pinData.opening_hours,
        last_place_refresh: pinData.last_place_refresh,
        city: pinData.city,
        state: pinData.state,
        country: pinData.country,
        country_code: pinData.country_code
      }

      logger.log('✅ Complete pin data fetched successfully')
      return completePinData
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return null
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
   * Get list of users the current user follows
   */
  static async getFollowingUsers(): Promise<FollowingUser[]> {
    logger.log('🔧 DatabaseService.getFollowingUsers called')

    try {
      const { data, error } = await supabase.rpc('get_following_users')

      if (error) {
        logger.error('❌ Error getting following users:', error)
        return []
      }

      logger.log('✅ Following users fetched:', data?.length || 0)
      return data as FollowingUser[]
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get friends' public collections for Friends tab
   */
  static async getFriendsPublicCollections(): Promise<FriendsCollection[]> {
    logger.log('🔧 DatabaseService.getFriendsPublicCollections called')

    try {
      const { data, error } = await supabase.rpc('get_friends_public_collections')

      if (error) {
        logger.error('❌ Error getting friends collections:', error)
        return []
      }

      logger.log('✅ Friends collections fetched:', data?.length || 0)
      return data as FriendsCollection[]
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get public collections with a pin inside the given map bounds, for the
   * /map Discover tab's viewport-driven feed. Re-run as the user pans/zooms.
   */
  static async getDiscoverCollectionsInBounds(
    bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number },
    limit: number = 100
  ): Promise<DiscoverCollectionInBounds[]> {
    logger.log('🔧 DatabaseService.getDiscoverCollectionsInBounds called', { bounds, limit })

    try {
      const { data, error } = await supabase.rpc('get_discover_collections_in_bounds', {
        min_lat: bounds.minLat,
        max_lat: bounds.maxLat,
        min_lng: bounds.minLng,
        max_lng: bounds.maxLng,
        limit_count: limit
      })

      if (error) {
        logger.error('❌ Error getting discover collections in bounds:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        return []
      }

      logger.log('✅ Discover collections in bounds fetched:', data?.length || 0)
      return data as DiscoverCollectionInBounds[]
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get a collection's pins on demand - used by the Discover detail modal,
   * which no longer receives full pin arrays eagerly from the bounds feed.
   */
  static async getCollectionPins(collectionId: string): Promise<CollectionPin[]> {
    logger.log('🔧 DatabaseService.getCollectionPins called', { collectionId })

    try {
      const { data, error } = await supabase
        .from('pins')
        .select('id, title, latitude, longitude')
        .eq('collection_id', collectionId)
        .order('created_at', { ascending: false })

      if (error) {
        logger.error('❌ Error getting collection pins:', error)
        return []
      }

      return data || []
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get all cities that have public collections
   * Used for city selector in feed
   */
  static async getCitiesWithCollections(): Promise<CityWithCollections[]> {
    logger.log('🔧 DatabaseService.getCitiesWithCollections called')

    try {
      const { data, error } = await supabase.rpc('get_cities_with_collections')

      if (error) {
        logger.error('❌ Error getting cities with collections:', error)
        logger.error('Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        return []
      }

      logger.log('✅ Cities fetched:', data?.length || 0)
      return data as CityWithCollections[]
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Get collections filtered by city
   * @param city - City name to filter by
   * @param sortBy - Sort option: 'recent', 'popular', 'top_rated'
   * @param limit - Maximum number of results
   * @param offset - Pagination offset
   * @param friendsOnly - Filter to only friends' collections
   */
  static async getCollectionsByCity(
    city: string,
    sortBy: 'recent' | 'popular' | 'top_rated' = 'recent',
    limit: number = 50,
    offset: number = 0,
    friendsOnly: boolean = false
  ): Promise<CityFeedCollection[]> {
    logger.log('🔧 DatabaseService.getCollectionsByCity called', { city, sortBy, limit, offset, friendsOnly })

    try {
      const { data, error } = await supabase.rpc('get_collections_by_city', {
        p_city: city,
        p_sort_by: sortBy,
        p_limit: limit,
        p_offset: offset,
        p_friends_only: friendsOnly
      })

      if (error) {
        logger.error('❌ Error getting collections by city:', error)
        logger.error('Error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        return []
      }

      logger.log('✅ Collections by city fetched:', data?.length || 0)
      return data as CityFeedCollection[]
    } catch (error) {
      logger.error('💥 DatabaseService error:', error)
      return []
    }
  }

  /**
   * Refresh place data for a pin from Google Places API
   */
  static async refreshPlaceData(pinId: string): Promise<{ success: boolean; error?: string }> {
    logger.log('🔧 DatabaseService.refreshPlaceData called for pin:', pinId)

    try {
      // First get the pin to verify it has a place_id
      const { data: pin, error: fetchError } = await supabase
        .from('pins')
        .select('place_id, user_id')
        .eq('id', pinId)
        .single()

      if (fetchError || !pin) {
        logger.error('❌ Error fetching pin:', fetchError)
        return { success: false, error: 'Pin not found' }
      }

      if (!pin.place_id) {
        logger.log('⚠️ Pin has no place_id, skipping refresh')
        return { success: false, error: 'Pin has no place_id (manual pin)' }
      }

      // Fetch fresh place details from Google Places API
      const response = await fetch(`/api/google-places/details?place_id=${pin.place_id}`)
      const data = await response.json()

      if (data.error || !data.result) {
        logger.error('❌ Error fetching place details:', data.error)
        return { success: false, error: data.error || 'Failed to fetch place details' }
      }

      const placeDetails = data.result

      // Update pin with fresh data
      const { error: updateError } = await supabase
        .from('pins')
        .update({
          place_name: placeDetails.name || null,
          place_types: placeDetails.types || null,
          business_status: placeDetails.business_status || null,
          rating: placeDetails.rating || null,
          rating_count: placeDetails.user_ratings_total || null,
          phone_number: placeDetails.formatted_phone_number || placeDetails.international_phone_number || null,
          website: placeDetails.website || null,
          price_level: convertPriceLevel(placeDetails.price_level),
          opening_hours: placeDetails.opening_hours || null,
          last_place_refresh: new Date().toISOString()
        })
        .eq('id', pinId)

      if (updateError) {
        logger.error('❌ Error updating pin with fresh data:', updateError)
        return { success: false, error: updateError.message }
      }

      logger.log('✅ Place data refreshed successfully')
      return { success: true }

    } catch (error) {
      logger.error('💥 DatabaseService.refreshPlaceData error:', error)
      return { success: false, error: 'Failed to refresh place data' }
    }
  }

  /**
   * Update images for a pin (handle additions, deletions, reordering)
   */
  static async updatePinImages(
    pinId: string,
    userId: string,
    newImages: { image_url: string; image_path: string; upload_order: number }[]
  ) {
    logger.log('🔧 DatabaseService.updatePinImages called with:', { pinId, imageCount: newImages.length })

    try {
      // 1. Get existing images
      const existingImages = await this.getPinImages(pinId)

      // 2. Identify images to delete (in DB but not in new list)
      // We match by image_path as it's unique
      const newImagePaths = new Set(newImages.map(img => img.image_path))
      const imagesToDelete = existingImages.filter(img => !newImagePaths.has(img.image_path))

      // 3. Delete removed images
      if (imagesToDelete.length > 0) {
        logger.log(`🗑️ Deleting ${imagesToDelete.length} removed images`)

        // Delete from DB
        const { error: deleteError } = await supabase
          .from('pin_images')
          .delete()
          .in('id', imagesToDelete.map(img => img.id))

        if (deleteError) {
          logger.error('❌ Error deleting removed images:', deleteError)
          return { success: false, error: deleteError.message }
        }

        // Delete from Storage (fire and forget)
        imagesToDelete.forEach(async (img) => {
          try {
            await supabase.storage
              .from('travlr-images')
              .remove([img.image_path])
          } catch (e) {
            logger.warn('Failed to delete image from storage:', e)
          }
        })
      }

      // 4. Upsert all new images (update order for existing, insert new ones)

      const existingMap = new Map(existingImages.map(img => [img.image_path, img]))

      const imagesToInsert = []
      const imagesToUpdate = [] // { id, upload_order }

      for (const img of newImages) {
        const existing = existingMap.get(img.image_path)
        if (existing) {
          if (existing.upload_order !== img.upload_order) {
            imagesToUpdate.push({ id: existing.id, upload_order: img.upload_order })
          }
        } else {
          imagesToInsert.push({
            pin_id: pinId,
            user_id: userId,
            image_url: img.image_url,
            image_path: img.image_path,
            upload_order: img.upload_order
          })
        }
      }

      // Perform updates
      if (imagesToUpdate.length > 0) {
        logger.log(`🔄 Updating order for ${imagesToUpdate.length} images`)
        for (const update of imagesToUpdate) {
          const { error } = await supabase
            .from('pin_images')
            .update({ upload_order: update.upload_order })
            .eq('id', update.id)

          if (error) logger.error('Error updating image order:', error)
        }
      }

      // Perform inserts
      if (imagesToInsert.length > 0) {
        logger.log(`➕ Inserting ${imagesToInsert.length} new images`)
        const { error } = await supabase
          .from('pin_images')
          .insert(imagesToInsert)

        if (error) {
          logger.error('Error inserting new images:', error)
          return { success: false, error: error.message }
        }
      }

      return { success: true }

    } catch (error) {
      logger.error('💥 DatabaseService.updatePinImages error:', error)
      return { success: false, error: 'Failed to update pin images' }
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

      return data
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
      const { data, error } = await supabase.rpc('delete_user_account')

      if (error) {
        logger.error('Error deleting user account:', error)
        return { success: false, error: error.message }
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

