'use client'

import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import UserAvatar from '@/components/UserAvatar'
import { useAuth, type UserProfile } from '@/hooks/useAuth'
import { logger } from '@/lib/logger'
import { parseLink, type LinkField, type LinkValues } from '@/lib/profileLinks'
import { getPhotoProblem, uploadProfilePhoto } from '@/lib/profileImage'
import { supabase } from '@/lib/supabase'
import LinkFields from './LinkFields'
import styles from './Account.module.css'

const NAME_LIMIT = 60
const BIO_LIMIT = 200
const LINK_FIELDS: LinkField[] = ['instagram', 'tiktok', 'youtube', 'website']

type LinkInputs = Record<LinkField, string>

/** Handles are shown with the @ people know them by */
function toInputs(stored: Partial<LinkValues>): LinkInputs {
  const show = (handle?: string | null) => (handle ? `@${handle}` : '')
  return {
    instagram: show(stored.instagram),
    tiktok: show(stored.tiktok),
    youtube: show(stored.youtube),
    website: stored.website ?? '',
  }
}

interface ProfileFormProps {
  user: User
  profile: UserProfile
  refreshProfile: () => Promise<void>
}

function ProfileForm({ user, profile, refreshProfile }: ProfileFormProps) {
  const [name, setName] = useState(profile.full_name ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [links, setLinks] = useState<LinkInputs>(() => toInputs(profile))
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const saveFields = async (fields: Record<string, string | null>, done: string) => {
    setIsBusy(true)
    setError('')
    setStatus('')
    const { error: saveError } = await supabase
      .from('users')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', user.id)
    setIsBusy(false)
    if (saveError) {
      logger.error('Failed to save profile:', saveError.message)
      setError("That didn't save. Check your connection and try again.")
      return false
    }
    await refreshProfile()
    setStatus(done)
    return true
  }

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const problem = getPhotoProblem(file)
    if (problem) return setError(problem)
    setIsBusy(true)
    setError('')
    try {
      const url = await uploadProfilePhoto(file, user.id)
      await saveFields({ profile_image: url }, 'Photo updated. Your page shows it within a minute.')
    } catch {
      setIsBusy(false)
      setError("Your photo didn't upload. Check your connection and try again.")
    }
  }

  const storedLinks = toInputs(profile)
  const changedLinks = LINK_FIELDS.filter(field => links[field].trim() !== storedLinks[field])
  const isChanged =
    name.trim() !== (profile.full_name ?? '') || bio.trim() !== (profile.bio ?? '') || changedLinks.length > 0

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const changes: Partial<LinkValues> = {}
    for (const field of changedLinks) {
      const result = parseLink(field, links[field])
      if ('problem' in result) {
        setStatus('')
        return setError(result.problem)
      }
      changes[field] = result.value
    }
    const isSaved = await saveFields(
      { full_name: name.trim() || null, bio: bio.trim() || null, ...changes },
      'Saved. Your page shows it within a minute.'
    )
    // Show what was kept, which may be tidier than what was pasted
    if (isSaved) setLinks(toInputs({ ...profile, ...changes }))
  }

  return (
    <form className={styles.profile} onSubmit={handleSubmit}>
      <div className={styles.photoRow}>
        <UserAvatar profileImageUrl={profile.profile_image} email={user.email || ''} size="large" />
        <label className={styles.photoButton}>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} disabled={isBusy} />
          <span>{profile.profile_image ? 'Change photo' : 'Add a photo'}</span>
        </label>
        {profile.profile_image && (
          <button
            type="button"
            className={styles.quiet}
            disabled={isBusy}
            onClick={() => saveFields({ profile_image: null }, 'Photo removed.')}
          >
            Remove
          </button>
        )}
      </div>

      <label className={styles.field}>
        <span>Name</span>
        <input value={name} maxLength={NAME_LIMIT} onChange={event => setName(event.target.value)} placeholder={profile.username ?? ''} />
        <small>Shown on your stories. Leave it empty to use your username.</small>
      </label>
      <label className={styles.field}>
        <span>About you <small>optional</small></span>
        <textarea
          value={bio}
          rows={3}
          maxLength={BIO_LIMIT}
          onChange={event => setBio(event.target.value)}
          placeholder="What kind of places do you pick?"
        />
        <small>{BIO_LIMIT - bio.length} characters left</small>
      </label>

      <LinkFields
        values={links}
        onChange={(field, value) => setLinks(current => ({ ...current, [field]: value }))}
      />

      {error && <p role="alert" className={styles.error}>{error}</p>}
      <p role="status" className={styles.hint}>{isBusy ? 'Saving…' : status}</p>
      <button className={styles.primary} disabled={isBusy || !isChanged}>Save profile</button>
    </form>
  )
}

/**
 * Name, bio, photo and links: the parts of a profile readers see on your page. The
 * form waits for the profile, as starting empty would let a save erase it.
 */
export default function ProfileEditor() {
  const { user, profile, loading, refreshProfile } = useAuth()
  if (loading) return <p className={styles.hint}>Loading your profile…</p>
  if (!user || !profile) {
    return <p role="alert" className={styles.error}>Your profile didn&apos;t load. Close this and open it again.</p>
  }
  return <ProfileForm user={user} profile={profile} refreshProfile={refreshProfile} />
}
