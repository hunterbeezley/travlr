import type { Story } from './types'

/**
 * A made-up story for reviewing the design. Served only outside production,
 * at /s/sample/hot-dogs. Pins mark neighborhoods, not real businesses.
 */
export const SAMPLE_STORY: Story = {
  id: 'sample',
  slug: 'hot-dogs',
  title: 'Top five hot dogs in Portland',
  intro:
    "I ate thirty-one hot dogs in six weeks so you can eat five. All of them are places I went back to with my own money, and you could do the lot in a weekend.",
  city: 'Portland',
  cover: {
    src: '/samples/hot-dogs/cover.jpg',
    alt: 'Bratwurst in a crusty roll with fried onions, beside a spoon of mustard',
  },
  author: { id: null, username: 'sample', name: 'Juno', bio: 'Nine years in Portland, most of them hungry.', avatarUrl: null },
  chapters: [
    {
      id: 'sample-1',
      placeName: 'The Good Bun',
      neighborhood: 'St. Johns',
      body: 'Start here, because this is the one the others are measured against. The casing snaps, the bun is soft, and the relish is sharp enough to matter. There are four stools and no menu to speak of.',
      whatToGet: 'One with relish',
      bestTime: 'Before noon',
      googlePlaceId: null,
      location: { lat: 45.5903, lng: -122.7546 },
      images: [{ src: '/samples/hot-dogs/bun.jpg', alt: 'Hot dog with relish and mustard' }],
    },
    {
      id: 'sample-2',
      placeName: 'Kraut & Co.',
      neighborhood: 'Alberta',
      body: 'They make the sauerkraut in the back, and you can smell it from the corner, which I mean as praise. It arrives buried. Eat it at the counter and walk Alberta Street afterward.',
      whatToGet: 'Bratwurst, extra kraut',
      bestTime: 'Weekday lunch',
      googlePlaceId: null,
      location: { lat: 45.559, lng: -122.644 },
      images: [{ src: '/samples/hot-dogs/kraut.jpg', alt: 'Sausage under a pile of sauerkraut' }],
    },
    {
      id: 'sample-3',
      placeName: 'Smoke Break',
      neighborhood: 'Hawthorne',
      body: "Everything goes over real charcoal, so you'll wait ten minutes and be glad. The outside is nearly black and the middle is still juicy. Skip the toppings. It doesn't need the help.",
      whatToGet: 'Hot link, just mustard',
      bestTime: 'Late afternoon',
      googlePlaceId: null,
      location: { lat: 45.512, lng: -122.622 },
      images: [{ src: '/samples/hot-dogs/smoke.jpg', alt: 'Grilled sausage with mustard in a toasted bun' }],
    },
    {
      id: 'sample-4',
      placeName: 'Garden State',
      neighborhood: 'Sellwood',
      body: "Tomato, pickle, peppers, celery salt: closer to a salad with ambitions. It's a short walk from the river, so take it with you and find a bench.",
      whatToGet: 'The full garden',
      bestTime: 'Saturday',
      googlePlaceId: null,
      location: { lat: 45.464, lng: -122.653 },
      images: [{ src: '/samples/hot-dogs/garden.jpg', alt: 'Hot dog piled with tomato, pickle and peppers' }],
    },
    {
      id: 'sample-5',
      placeName: 'Late Checkout',
      neighborhood: 'Downtown',
      body: "The last stop of the night, a few blocks from most hotels. Bacon, mustard, a bun toasted in butter. It isn't subtle, and at eleven at night you won't want it to be.",
      whatToGet: 'Bacon, toasted bun',
      bestTime: 'After ten',
      googlePlaceId: null,
      location: { lat: 45.519, lng: -122.679 },
      images: [{ src: '/samples/hot-dogs/late.jpg', alt: 'Hot dog with bacon and mustard on a toasted bun' }],
    },
  ],
  sample: {
    credits: [
      { title: 'Bratwurst...', author: 'Eric Hossinger', url: 'https://www.flickr.com/photos/hozinja/5078482102' },
      { title: 'My first Fenway Frank of the year - half off!', author: 'Joy', url: 'https://www.flickr.com/photos/joyosity/3422047843' },
      { title: 'Bavarian smokie with sauerkraut from The Wee Hut, Edinburgh', author: 'Edinburgh Blog', url: 'https://www.flickr.com/photos/theedinburghblog/2779171570' },
      { title: 'Hot Dog, Romar Bowling Lanes', author: 'Ms. Tharpe', url: 'https://www.flickr.com/photos/mstharpe/4016015784' },
      { title: 'A serious hotdog', author: 'Hannah Donovan', url: 'https://www.flickr.com/photos/hannahdonovan/5901001836' },
      { title: 'IMG_0769', author: 'AJ Bombers', url: 'https://www.flickr.com/photos/ajbombers/4968120032' },
    ],
  },
}
