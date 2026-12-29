import { supabase } from '@/lib/supabase'

async function getUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw new Error(error.message)
  return data.user.id
}

/** Everything the signed-in author has written, for their data download */
export async function getOwnStoryData() {
  const { data, error } = await supabase
    .from('stories')
    .select('*, places:story_chapters(*, photos:story_media(*))')
    .eq('user_id', await getUserId())
  if (error) throw new Error(error.message)
  return data
}

export async function getOwnSavedStories() {
  const { data, error } = await supabase
    .from('saved_stories')
    .select('story_id, created_at')
    .eq('user_id', await getUserId())
  if (error) throw new Error(error.message)
  return data
}

interface PhotoRow {
  cover_image_path: string | null
  chapters: { media: { path: string }[] }[]
}

export async function getOwnStoryPhotoPaths(): Promise<string[]> {
  const { data, error } = await supabase
    .from('stories')
    .select('cover_image_path, chapters:story_chapters(media:story_media(path))')
    .eq('user_id', await getUserId())
    .overrideTypes<PhotoRow[], { merge: false }>()
  if (error) throw new Error(error.message)

  return data.flatMap(story => [
    ...(story.cover_image_path ? [story.cover_image_path] : []),
    ...story.chapters.flatMap(chapter => chapter.media.map(photo => photo.path)),
  ])
}
