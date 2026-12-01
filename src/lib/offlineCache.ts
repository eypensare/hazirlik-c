import type {
  Announcement,
  EventItem,
  HolidayItem,
  PdfItem,
  Profile,
  TaskItem,
  ThemeMode,
} from '../types/portal'

const THEME_KEY = 'ytu_macka_theme_v2'
const CACHE_PREFIX = 'ytu_macka_portal_cache_v2_'

export interface CachedPortalSnapshot {
  profile?: Profile | null
  announcement: Announcement | null
  tasks: TaskItem[]
  events: EventItem[]
  holidays: HolidayItem[]
  pdfs: PdfItem[]
  completedTaskIds: string[]
  updatedAt: number
}

export function getSavedTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY)
    return val === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', theme)
  const metaTheme = document.getElementById('meta-theme-color')
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#070D1F' : '#F4F8FF')
  }
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Depolama erişimi kapalıysa sessizce devam et
  }
}

export function loadUserPortalCache(userId: string): CachedPortalSnapshot | null {
  if (!userId) return null
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${userId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CachedPortalSnapshot>
    return {
      profile: parsed.profile ?? null,
      announcement: parsed.announcement ?? null,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      holidays: Array.isArray(parsed.holidays) ? parsed.holidays : [],
      pdfs: Array.isArray(parsed.pdfs) ? parsed.pdfs : [],
      completedTaskIds: Array.isArray(parsed.completedTaskIds)
        ? parsed.completedTaskIds
        : [],
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    }
  } catch {
    return null
  }
}

export function saveUserPortalCache(
  userId: string,
  snapshot: Omit<CachedPortalSnapshot, 'updatedAt'>
): void {
  if (!userId) return
  try {
    const payload: CachedPortalSnapshot = {
      ...snapshot,
      updatedAt: Date.now(),
    }
    localStorage.setItem(`${CACHE_PREFIX}${userId}`, JSON.stringify(payload))
  } catch {
    // Kota aşımı durumunda sessizce geç
  }
}

export function clearUserPortalCache(userId?: string): void {
  try {
    if (userId) {
      localStorage.removeItem(`${CACHE_PREFIX}${userId}`)
      return
    }
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(k)
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k))
  } catch {
    // Sessizce geç
  }
}
