import type { EventItem, HolidayItem } from '../types/portal'

export const SCHOOL_START_DATE_ISO = '2026-09-07'
export const SCHOOL_END_DATE_ISO = '2027-06-25'

export function toLocalDateStr(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00`)
}

export function isDateInRange(targetDateStr: string, startStr: string, endStr: string): boolean {
  return targetDateStr >= startStr && targetDateStr <= endStr
}

export interface AcademicMetrics {
  daysUntilSchoolEnd: number
  netSchoolDaysRemaining: number
  termProgressPercent: number
  nextMilestoneTitle: string
  nextMilestoneDays: number | null
}

export function calculateAcademicMetrics(
  now: Date = new Date(),
  holidays: HolidayItem[] = [],
  events: EventItem[] = []
): AcademicMetrics {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startDate = parseLocalDate(SCHOOL_START_DATE_ISO)
  const endDate = parseLocalDate(SCHOOL_END_DATE_ISO)

  const msPerDay = 1000 * 60 * 60 * 24
  const daysUntilSchoolEnd = Math.max(
    0,
    Math.ceil((endDate.getTime() - today.getTime()) / msPerDay)
  )

  const totalTermMs = Math.max(msPerDay, endDate.getTime() - startDate.getTime())
  const elapsedMs = today.getTime() - startDate.getTime()
  const termProgressPercent = Math.min(
    100,
    Math.max(0, Number(((elapsedMs / totalTermMs) * 100).toFixed(1)))
  )

  // Resmi tatil günleri kümesini çıkar
  const holidayDates = new Set<string>()
  for (const h of holidays) {
    if (!h.start_date || !h.end_date || h.end_date < h.start_date) continue
    const cursor = parseLocalDate(h.start_date)
    const hEnd = parseLocalDate(h.end_date)
    let guard = 0
    while (cursor <= hEnd && guard < 370) {
      holidayDates.add(toLocalDateStr(cursor))
      cursor.setDate(cursor.getDate() + 1)
      guard++
    }
  }

  let netSchoolDaysRemaining = 0
  if (today <= endDate) {
    const cursor = new Date(today)
    let guard = 0
    while (cursor <= endDate && guard < 500) {
      const dow = cursor.getDay()
      const dStr = toLocalDateStr(cursor)
      if (dow !== 0 && dow !== 6 && !holidayDates.has(dStr)) {
        netSchoolDaysRemaining++
      }
      cursor.setDate(cursor.getDate() + 1)
      guard++
    }
  }

  // Yaklaşan en yakın tatil veya sınav/etkinlik
  const todayStr = toLocalDateStr(today)
  const upcomingCandidates = [
    ...holidays.map((h) => ({ title: h.title, start_date: h.start_date, end_date: h.end_date })),
    ...events.map((e) => ({ title: e.title, start_date: e.start_date, end_date: e.end_date })),
  ]
    .filter((item) => item.end_date >= todayStr)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))

  if (upcomingCandidates.length > 0) {
    const nextItem = upcomingCandidates[0]
    const targetStart = parseLocalDate(nextItem.start_date)
    const diffDays = Math.max(
      0,
      Math.ceil((targetStart.getTime() - today.getTime()) / msPerDay)
    )
    return {
      daysUntilSchoolEnd,
      netSchoolDaysRemaining,
      termProgressPercent,
      nextMilestoneTitle: nextItem.title,
      nextMilestoneDays: diffDays,
    }
  }

  return {
    daysUntilSchoolEnd,
    netSchoolDaysRemaining,
    termProgressPercent,
    nextMilestoneTitle: 'Yaklaşan Tatil / Sınav Yok',
    nextMilestoneDays: null,
  }
}

export interface RelativeDayBadge {
  label: string
  tone: 'urgent' | 'soon' | 'active' | 'neutral' | 'past'
}

export function getRelativeDayBadge(
  startDateStr: string,
  endDateStr: string,
  now: Date = new Date()
): RelativeDayBadge {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayStr = toLocalDateStr(today)
  const msPerDay = 1000 * 60 * 60 * 24

  if (endDateStr < todayStr) {
    return { label: 'Süresi geçti', tone: 'past' }
  }

  if (startDateStr === todayStr) {
    return { label: 'Bugün', tone: 'urgent' }
  }

  if (startDateStr < todayStr && endDateStr >= todayStr) {
    const left = Math.ceil((parseLocalDate(endDateStr).getTime() - today.getTime()) / msPerDay)
    return {
      label: left === 0 ? 'Son gün' : `Devam ediyor (${left}g)`,
      tone: left <= 1 ? 'urgent' : 'active',
    }
  }

  const diffDays = Math.ceil((parseLocalDate(startDateStr).getTime() - today.getTime()) / msPerDay)
  if (diffDays === 1) {
    return { label: 'Yarın', tone: 'urgent' }
  }
  if (diffDays <= 3) {
    return { label: `${diffDays} gün kaldı`, tone: 'soon' }
  }
  return { label: `${diffDays} gün kaldı`, tone: 'neutral' }
}

export interface CalendarWindowDay {
  dateStr: string
  dayNumber: number
  monthShort: string
  isToday: boolean
  isPast: boolean
}

export function buildTwoWeekCalendar(
  weekOffset: number = 0,
  now: Date = new Date()
): { days: CalendarWindowDay[]; rangeLabel: string } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const todayStr = toLocalDateStr(today)

  const startOfCurrentWeek = new Date(today)
  const mondayIdx = (today.getDay() + 6) % 7
  startOfCurrentWeek.setDate(today.getDate() - mondayIdx + weekOffset * 7)

  const endWindowDate = new Date(startOfCurrentWeek)
  endWindowDate.setDate(startOfCurrentWeek.getDate() + 13)

  const fmtShort = (d: Date) =>
    `${d.getDate()} ${d.toLocaleDateString('tr-TR', { month: 'short' })}`

  const days: CalendarWindowDay[] = []
  for (let i = 0; i < 14; i++) {
    const cur = new Date(startOfCurrentWeek)
    cur.setDate(startOfCurrentWeek.getDate() + i)
    const dateStr = toLocalDateStr(cur)
    days.push({
      dateStr,
      dayNumber: cur.getDate(),
      monthShort: cur.toLocaleDateString('tr-TR', { month: 'short' }),
      isToday: dateStr === todayStr,
      isPast: dateStr < todayStr,
    })
  }

  return {
    days,
    rangeLabel: `${fmtShort(startOfCurrentWeek)} – ${fmtShort(endWindowDate)}`,
  }
}

export function formatDateRangeTR(startStr: string, endStr: string): string {
  const start = parseLocalDate(startStr)
  const startFmt = start.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  if (startStr === endStr) return startFmt
  const end = parseLocalDate(endStr)
  const endFmt = end.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
  return `${startFmt} – ${endFmt}`
}
