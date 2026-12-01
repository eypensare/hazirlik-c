export type UserRole = 'student' | 'admin'

export type AccountStatus = 'active' | 'restricted' | 'disabled'

export type SubjectCode = 'MAIN' | 'BILGH' | 'MATH' | 'TDEH' | 'ALMANCA' | 'OTHER'

export type SubjectFilter = 'ALL' | SubjectCode

export type NavTab = 'overview' | 'calendar' | 'archive' | 'schedule' | 'admin'

export type CalendarCategory = 'task' | 'event' | 'holiday'

export type SyncState = 'synced' | 'syncing' | 'offline'

export type ThemeMode = 'dark' | 'light'

export interface Profile {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  school_number: string | null
  role: UserRole
  status: AccountStatus
  created_at: string
  updated_at: string
}

export interface Announcement {
  id: string
  content: string
  is_active: boolean
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface TaskItem {
  id: string
  title: string
  description: string
  subject: SubjectCode
  start_date: string
  end_date: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface EventItem {
  id: string
  title: string
  description: string
  start_date: string
  end_date: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface HolidayItem {
  id: string
  title: string
  description: string
  start_date: string
  end_date: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface PdfItem {
  id: string
  title: string
  description: string
  subject: SubjectCode
  file_url: string
  storage_path: string | null
  file_size_bytes: number | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface UserTaskCompletion {
  user_id: string
  task_id: string
  completed_at: string
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: 'info' | 'success' | 'warning' | 'error'
}

export function isProfileOnboarded(profile: Profile | null | undefined): boolean {
  if (!profile) return false
  return Boolean(
    profile.first_name?.trim() &&
      profile.last_name?.trim() &&
      profile.school_number?.trim() &&
      /^\d{1,10}$/.test(profile.school_number.trim())
  )
}
