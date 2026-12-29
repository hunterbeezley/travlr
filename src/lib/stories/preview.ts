import type { StoryDraft } from './draft'
import { toImage } from './images'
import type { Story, StoryAuthor } from './types'

/** The draft as readers will see it, for the editor's preview */
export function draftToStory(draft: StoryDraft, author: StoryAuthor): Story {
  return {
    id: draft.id,
    slug: draft.slug,
    title: draft.title || 'Untitled story',
    intro: draft.intro,
    city: draft.city,
    cover: draft.coverPath ? toImage(draft.coverPath, draft.coverAlt) : null,
    author,
    chapters: draft.chapters.map(chapter => ({
      id: chapter.id,
      placeName: chapter.placeName,
      neighborhood: chapter.neighborhood,
      body: chapter.body,
      whatToGet: chapter.whatToGet,
      bestTime: chapter.bestTime,
      googlePlaceId: chapter.googlePlaceId,
      location: null,
      images: chapter.photos.map(photo => toImage(photo.path, photo.alt)),
    })),
  }
}
