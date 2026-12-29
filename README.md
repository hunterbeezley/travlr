# Travlr

Locals write stories about the places they love. Visitors use them to find their way around a city.

<p align="center">
  <img src="public/screenshots/screenshot-1.png" width="32%" />
  <img src="public/screenshots/screenshot-2.png" width="32%" />
  <img src="public/screenshots/screenshot-3.png" width="32%" />
</p>

> **🚧 In development.** Portland is the first city. Terms of Service and a Privacy Policy are still needed before launch ([#21](https://github.com/hunterbeezley/travlr/issues/21)).

## What it does

- **Stories:** an ordered set of real places with photos and notes. Drafts are private, and published stories can be read without an account.
- **Places come from Google:** authors search for a place, or tap one on the map. Only the Google place ID is stored.
- **Map:** your own places in blue, and places from a few recommended stories in black. Any place can be added to a story.
- **City page:** every Portland story, with search across titles, places and notes.
- **Writers:** each has a public page with all their stories. Shared links show a preview card, and Share makes pictures for Instagram stories and posts.
- **Saving:** keep a story for later, with or without an account.
- **People:** follow others and read the stories on their profile.
- **Your data:** export or delete everything from settings.

Collections and custom pins were replaced by stories. Their database tables are still there, but nothing in the app writes to them.

## 🚀 Get It Running

### You'll Need
- Node.js 20+ (required for Next.js 16)
- npm or yarn
- A Google Maps API key (with Maps JavaScript API enabled)
- A Supabase project

### Setup

Clone and install:
```bash
git clone https://github.com/hunterbeezley/Travlr.git
cd Travlr
npm install
```

Environment setup:
```bash
cp .env.example .env.local
```
Fill this out with your API keys (see below)

Run it:
```bash
npm run dev
```

Open http://localhost:3000 and start writing.

### API Keys Setup

Create `.env.local` with:
```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Get your keys:**
- Google Maps: Create project at console.cloud.google.com → APIs & Services → Credentials (enable Maps JavaScript API)
- Supabase: New project at supabase.com → Settings → API

### Supabase Storage Setup

**⚠️ Important:** Image uploads require Supabase Storage to be configured.

Follow the detailed guide: [STORAGE_SETUP.md](./STORAGE_SETUP.md)

Quick steps:
1. Create a public bucket named `travlr-images` in Supabase Storage
2. Set up RLS policies to allow authenticated uploads
3. Test at http://localhost:3000/test-images


## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19
- **Backend:** Supabase (PostgreSQL + Auth + Storage + RLS)
- **Maps:** Google Maps JavaScript API with Places integration
- **Styling:** Pure CSS with CSS variables (no framework)
- **Language:** TypeScript (strict mode)
- **Security:** Rate limiting, route protection middleware, server-side validation

## 📁 Project Structure

```
travlr/
├── src/
│   ├── app/
│   │   ├── (main)/            # Map, friends, profile, settings, sign-in
│   │   ├── (story)/           # Story pages, city pages, story editor
│   │   └── api/               # Google Places proxies and feedback, rate limited
│   ├── components/
│   │   ├── story/             # Story page, city page, editor and map
│   │   └── ...                # Navigation, profile, shared pieces
│   ├── hooks/
│   ├── lib/
│   │   └── stories/           # Loading, saving and searching stories
│   ├── styles/                # Colors and fonts shared by every page
│   └── middleware.ts
├── migrations/                # SQL migrations & RLS policies
├── scripts/                   # Utility scripts
├── public/                    # Static assets
└── docs/                      # Documentation
```



