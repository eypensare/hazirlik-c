import { createContext, useContext } from 'react'
import type {
  AccountStatus,
  Announcement,
  CalendarCategory,
  EventItem,
  HolidayItem,
  PdfItem,
  Profile,
  SubjectCode,
  SyncState,
  TaskItem,
  ToastMessage,
  UserRole,
} from '../types/portal'

export interface CalendarFormValues {
  category: CalendarCategory
  title: string
  description: string
  subject: SubjectCode
  start_date: string
  end_date: string
}

export interface PdfFormValues {
  title: string
  description: string
  subject: SubjectCode
  external_url?: string
  file?: File | null
}

export interface PortalContextValue {
  isFallbackMode: boolean
  announcement: Announcement | null
  tasks: TaskItem[]
  events: EventItem[]
  holidays: HolidayItem[]
  pdfs: PdfItem[]
  completedTaskIds: Set<string>
  syncState: SyncState
  initialLoading: boolean
  toasts: ToastMessage[]
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void
  dismissToast: (id: string) => void
  refreshAll: () => Promise<void>
  toggleTaskCompletion: (taskId: string) => Promise<void>
  resolvePdfAccessUrl: (pdf: PdfItem) => Promise<{ url?: string; error?: string }>
  saveAnnouncement: (content: string) => Promise<{ ok: boolean; error?: string }>
  saveCalendarItem: (
    values: CalendarFormValues,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string }>
  deleteCalendarItem: (
    category: CalendarCategory,
    id: string
  ) => Promise<{ ok: boolean; error?: string }>
  savePdfItem: (
    values: PdfFormValues,
    editingPdf?: PdfItem | null
  ) => Promise<{ ok: boolean; error?: string }>
  deletePdfItem: (pdf: PdfItem) => Promise<{ ok: boolean; error?: string }>
  fetchAllProfiles: () => Promise<{ data: Profile[]; error?: string }>
  moderateUserProfile: (
    targetUserId: string,
    updates: { status?: AccountStatus; role?: UserRole }
  ) => Promise<{ ok: boolean; data?: Profile; error?: string }>
}

export const PortalContext = createContext<PortalContextValue | undefined>(undefined)

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext)
  if (!ctx) {
    throw new Error('usePortal yalnızca PortalProvider içinde kullanılabilir.')
  }
  return ctx
}
