import { Bookmark, BookOpen, Map, PenLine, type LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /** Other pages that belong to this item, so it shows as the current one */
  matches: (pathname: string) => boolean
}

// One list for every screen size and both layouts, so the app is learned once
export const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: 'Stories',
    icon: BookOpen,
    matches: path => path === '/' || path.startsWith('/city/') || path.startsWith('/s/'),
  },
  { href: '/map', label: 'Map', icon: Map, matches: path => path.startsWith('/map') },
  { href: '/saved', label: 'Saved', icon: Bookmark, matches: path => path.startsWith('/saved') },
  { href: '/write', label: 'Write', icon: PenLine, matches: path => path.startsWith('/write') },
]

export const isAccountPage = (path: string) =>
  path === '/you' || path === '/profile' || path.startsWith('/settings') || path.startsWith('/friends')
