// Concept-based search: maps everyday intent phrases ("quick snack", "date
// night") to Google Places types + local synonym keywords, so search finds
// places by what the user means rather than only literal name/title matches.
//
// This is a curated dictionary rather than an LLM call - instant, free, and
// fully within our control. Coverage grows by adding entries here as real
// queries reveal gaps (see issue #161).

export interface SearchConcept {
  // Canonical label shown in the UI ("Matches for 'quick snack'")
  label: string
  // Phrases that trigger this concept. Checked as substring/word-overlap
  // matches against the normalized query, not exact equality.
  triggers: string[]
  // Google Places (New) API included types for a searchNearby call. Used
  // when textQuery is absent.
  placeTypes: string[]
  // Extra free-text words ORed into our own collection/pin search so
  // collections titled/described with these words also surface
  keywords: string[]
  // For concepts a place *type* can't express (dietary attributes, "pet
  // friendly", "live music" - there's no Places type for these) - runs a
  // Text Search instead of a type-filtered Nearby Search. Takes precedence
  // over placeTypes when set.
  textQuery?: string
}

export const SEARCH_CONCEPTS: SearchConcept[] = [
  {
    label: 'quick snack',
    triggers: ['quick snack', 'quick bite', 'grab a bite', 'grab a snack', 'small bite'],
    placeTypes: ['cafe', 'bakery', 'sandwich_shop', 'fast_food_restaurant', 'coffee_shop'],
    keywords: ['snack', 'quick', 'bite', 'cafe', 'bakery'],
  },
  {
    label: 'coffee',
    triggers: ['coffee', 'espresso', 'latte', 'need caffeine', 'cup of coffee'],
    placeTypes: ['coffee_shop', 'cafe'],
    keywords: ['coffee', 'espresso', 'cafe', 'roastery'],
  },
  {
    label: 'cheap eats',
    triggers: ['cheap eats', 'cheap food', 'budget food', 'inexpensive food', 'affordable dinner'],
    placeTypes: ['fast_food_restaurant', 'sandwich_shop', 'meal_takeaway', 'food_court'],
    keywords: ['cheap', 'budget', 'affordable', 'takeout'],
  },
  {
    label: 'fancy dinner',
    triggers: ['fancy dinner', 'fine dining', 'nice dinner', 'special occasion', 'upscale restaurant'],
    placeTypes: ['fine_dining_restaurant', 'restaurant'],
    keywords: ['fine dining', 'upscale', 'fancy', 'tasting menu'],
  },
  {
    label: 'date night',
    triggers: ['date night', 'romantic dinner', 'romantic spot', 'date idea'],
    placeTypes: ['restaurant', 'wine_bar', 'fine_dining_restaurant', 'bar'],
    keywords: ['romantic', 'date night', 'wine bar', 'intimate'],
  },
  {
    label: 'breakfast',
    triggers: ['breakfast', 'brunch', 'morning food', 'pancakes'],
    placeTypes: ['breakfast_restaurant', 'brunch_restaurant', 'bagel_shop'],
    keywords: ['breakfast', 'brunch', 'pancakes', 'eggs'],
  },
  {
    label: 'lunch',
    triggers: ['lunch', 'somewhere for lunch', 'lunch spot', 'lunch place'],
    placeTypes: ['restaurant', 'sandwich_shop', 'cafe', 'fast_food_restaurant', 'meal_takeaway'],
    keywords: ['lunch', 'sandwich', 'salad'],
  },
  {
    label: 'dinner',
    triggers: ['dinner', 'somewhere for dinner', 'dinner spot', 'dinner place', 'what to eat tonight'],
    placeTypes: ['restaurant', 'bar_and_grill', 'fine_dining_restaurant'],
    keywords: ['dinner', 'supper'],
  },
  {
    label: 'something to eat',
    triggers: ['hungry', 'something to eat', 'get some food', 'where to eat', 'food near me'],
    placeTypes: ['restaurant', 'cafe', 'fast_food_restaurant', 'meal_takeaway'],
    keywords: ['food', 'eat', 'restaurant'],
  },
  {
    label: 'dessert',
    triggers: ['dessert', 'sweet tooth', 'ice cream', 'something sweet', 'donuts'],
    placeTypes: ['dessert_shop', 'ice_cream_shop', 'bakery', 'donut_shop'],
    keywords: ['dessert', 'ice cream', 'sweet', 'bakery', 'donut'],
  },
  {
    label: 'late night',
    triggers: ['late night', 'open late', 'after midnight', 'late night food'],
    placeTypes: ['bar', 'night_club', 'fast_food_restaurant'],
    keywords: ['late night', 'open late', '24 hour'],
  },
  {
    label: 'nightlife',
    triggers: ['nightlife', 'drinks', 'bar hopping', 'night out', 'cocktails'],
    placeTypes: ['bar', 'night_club', 'wine_bar', 'pub'],
    keywords: ['bar', 'nightlife', 'cocktails', 'drinks', 'club'],
  },
  {
    label: 'rainy day',
    triggers: ['rainy day', 'indoor activity', 'stay dry', 'something indoors'],
    placeTypes: ['museum', 'art_gallery', 'movie_theater', 'shopping_mall', 'aquarium'],
    keywords: ['indoor', 'museum', 'gallery', 'mall'],
  },
  {
    label: 'family friendly',
    triggers: ['with kids', 'family friendly', 'kid friendly', 'family activity', 'for the kids'],
    placeTypes: ['amusement_park', 'zoo', 'aquarium', 'park', 'museum'],
    keywords: ['family', 'kids', 'children'],
  },
  {
    label: 'outdoors',
    triggers: ['outdoors', 'hiking', 'nature', 'fresh air', 'get outside'],
    placeTypes: ['park', 'hiking_area', 'campground', 'national_park'],
    keywords: ['outdoor', 'hiking', 'trail', 'nature', 'park'],
  },
  {
    label: 'shopping',
    triggers: ['shopping', 'go shopping', 'buy something', 'browse shops'],
    placeTypes: ['shopping_mall', 'clothing_store', 'book_store', 'gift_shop'],
    keywords: ['shopping', 'shop', 'boutique', 'store'],
  },
  {
    label: 'relax and unwind',
    triggers: ['relax', 'unwind', 'chill spot', 'de-stress', 'spa day'],
    placeTypes: ['spa', 'park', 'cafe'],
    keywords: ['relax', 'spa', 'chill', 'unwind'],
  },
  {
    label: 'work or study',
    triggers: ['work remotely', 'place to work', 'study spot', 'wifi', 'laptop friendly'],
    placeTypes: ['cafe', 'coffee_shop', 'library'],
    keywords: ['wifi', 'work', 'study', 'quiet'],
  },
  {
    label: 'vegan',
    triggers: ['vegan'],
    placeTypes: ['restaurant'],
    keywords: ['vegan', 'plant based'],
    textQuery: 'vegan restaurant',
  },
  {
    label: 'vegetarian',
    triggers: ['vegetarian'],
    placeTypes: ['restaurant'],
    keywords: ['vegetarian'],
    textQuery: 'vegetarian restaurant',
  },
  {
    label: 'gluten free',
    triggers: ['gluten free', 'gluten-free', 'celiac'],
    placeTypes: ['restaurant', 'bakery'],
    keywords: ['gluten free'],
    textQuery: 'gluten free restaurant',
  },
  {
    label: 'pet friendly',
    triggers: ['pet friendly', 'dog friendly', 'bring my dog', 'takes dogs'],
    placeTypes: ['restaurant', 'cafe', 'park'],
    keywords: ['pet friendly', 'dog friendly'],
    textQuery: 'dog friendly restaurant',
  },
  {
    label: 'live music',
    triggers: ['live music', 'music venue', 'concert'],
    placeTypes: ['bar', 'night_club'],
    keywords: ['live music', 'concert'],
    textQuery: 'live music venue',
  },
  {
    label: 'fitness',
    triggers: ['gym', 'workout', 'fitness', 'yoga'],
    placeTypes: ['gym'],
    keywords: ['gym', 'fitness', 'workout', 'yoga'],
  },
  {
    label: 'group activity',
    triggers: ['big group', 'group activity', 'birthday party', 'group event', 'large groups'],
    placeTypes: ['event_venue', 'bowling_alley', 'amusement_center'],
    keywords: ['group', 'party', 'event space'],
  },
  {
    label: 'things to do',
    triggers: ['things to do', 'bored', 'something to do', 'stuff to do'],
    placeTypes: ['tourist_attraction', 'amusement_park', 'bowling_alley', 'museum', 'park'],
    keywords: ['activity', 'attraction', 'fun'],
  },
  {
    label: 'hot day',
    triggers: ['hot day', 'stay cool', 'beat the heat', 'too hot outside'],
    placeTypes: ['ice_cream_shop', 'shopping_mall', 'cafe'],
    keywords: ['ice cream', 'air conditioned', 'cool'],
  },
  {
    label: 'cold day',
    triggers: ['cold day', 'freezing outside', 'warm up', 'chilly'],
    placeTypes: ['cafe', 'coffee_shop', 'museum'],
    keywords: ['warm', 'cozy', 'soup'],
  },
]

function normalize(query: string): string {
  return query.trim().toLowerCase()
}

// Substring containment is enough for this dictionary's size - a "smarter"
// token-overlap/fuzzy scorer isn't worth the complexity until real queries
// show it's needed.
export function matchConcept(query: string): SearchConcept | null {
  const normalized = normalize(query)
  if (!normalized) return null

  for (const concept of SEARCH_CONCEPTS) {
    if (concept.triggers.some(trigger => normalized.includes(trigger))) {
      return concept
    }
  }

  return null
}
