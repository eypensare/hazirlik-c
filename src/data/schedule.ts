import type { HolidayItem, SubjectCode, SubjectFilter } from '../types/portal'
import { toLocalDateStr } from '../lib/academic'

export const SCHOOL_FULL_NAME =
  'Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi'
export const SCHOOL_COMPACT_NAME = 'YTÜ Maçka MTAL • Hazırlık C'
export const SCHOOL_CLASS_NAME = 'Hazırlık C Portalı'
export const SCHOOL_LOGO_URL = 'https://i.ibb.co/Q7v8LSGr/ytumackamtal.png'

export const SCHOOL_START_DATE = '2026-09-07'
export const SCHOOL_END_DATE = '2027-06-25'

export interface SubjectInfo {
  code: SubjectFilter
  label: string
  fullLabel: string
}

export const PDF_SUBJECT_FILTERS: SubjectInfo[] = [
  { code: 'ALL', label: 'Tümü', fullLabel: 'Tüm Dersler' },
  { code: 'MAIN', label: 'İngilizce', fullLabel: 'İngilizce (Main / Skills)' },
  { code: 'BILGH', label: 'Bilgisayar', fullLabel: 'Bilgisayar Bilimi' },
  { code: 'MATH', label: 'Matematik', fullLabel: 'Matematik' },
  { code: 'TDEH', label: 'Edebiyat', fullLabel: 'Türk Dili ve Edebiyatı' },
  { code: 'ALMANCA', label: 'Almanca', fullLabel: 'Almanca' },
  { code: 'OTHER', label: 'Diğer', fullLabel: 'Diğer / Genel' },
]

export const SUBJECT_LABELS: Record<SubjectCode, string> = {
  MAIN: 'İngilizce',
  BILGH: 'Bilgisayar',
  MATH: 'Matematik',
  TDEH: 'Edebiyat',
  ALMANCA: 'Almanca',
  OTHER: 'Diğer',
}

export type WeekdayIndex = 1 | 2 | 3 | 4 | 5

export interface DayMeta {
  day: WeekdayIndex
  short: string
  name: string
}

export const WEEKDAYS: DayMeta[] = [
  { day: 1, short: 'Pzt', name: 'Pazartesi' },
  { day: 2, short: 'Sal', name: 'Salı' },
  { day: 3, short: 'Çar', name: 'Çarşamba' },
  { day: 4, short: 'Per', name: 'Perşembe' },
  { day: 5, short: 'Cum', name: 'Cuma' },
]

export interface PeriodTimeSlot {
  period: number
  label: string
  start: string // HH:MM
  end: string // HH:MM
  startMin: number
  endMin: number
}

function hmToMin(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + m
}

export const PERIOD_SLOTS: PeriodTimeSlot[] = [
  { period: 1, label: '1. Ders', start: '08:30', end: '09:10', startMin: hmToMin('08:30'), endMin: hmToMin('09:10') },
  { period: 2, label: '2. Ders', start: '09:20', end: '10:00', startMin: hmToMin('09:20'), endMin: hmToMin('10:00') },
  { period: 3, label: '3. Ders', start: '10:10', end: '10:50', startMin: hmToMin('10:10'), endMin: hmToMin('10:50') },
  { period: 4, label: '4. Ders', start: '11:00', end: '11:40', startMin: hmToMin('11:00'), endMin: hmToMin('11:40') },
  { period: 5, label: '5. Ders', start: '11:50', end: '12:15', startMin: hmToMin('11:50'), endMin: hmToMin('12:15') },
  { period: 6, label: '6. Ders', start: '13:10', end: '13:50', startMin: hmToMin('13:10'), endMin: hmToMin('13:50') },
  { period: 7, label: '7. Ders', start: '14:00', end: '14:40', startMin: hmToMin('14:00'), endMin: hmToMin('14:40') },
  { period: 8, label: '8. Ders', start: '14:50', end: '15:30', startMin: hmToMin('14:50'), endMin: hmToMin('15:30') },
]

export const LUNCH_BREAK = {
  label: 'Öğle Arası',
  detail: '55 Dk Yemek & Dinlenme',
  start: '12:15',
  end: '13:10',
  startMin: hmToMin('12:15'),
  endMin: hmToMin('13:10'),
}

export interface LessonEntry {
  period: number
  subject: string
  teacher: string
  room: string
  category: SubjectCode
  isLabBlock?: boolean
}

export const WEEKLY_SCHEDULE: Record<WeekdayIndex, LessonEntry[]> = {
  // Pazartesi
  1: [
    { period: 1, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 2, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 3, subject: 'TÜRKÇE DİLİ VE EDEBİYATI', teacher: 'Segah Safran', room: 'Kat1 - 410', category: 'TDEH' },
    { period: 4, subject: 'TÜRKÇE DİLİ VE EDEBİYATI', teacher: 'Segah Safran', room: 'Kat1 - 410', category: 'TDEH' },
    { period: 5, subject: 'MAIN3 - İNGİLİZCE', teacher: 'Filiz Tüzün', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 6, subject: 'MAIN3 - İNGİLİZCE', teacher: 'Filiz Tüzün', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 7, subject: 'SEÇMELİ HAZIRLIK', teacher: 'Seçmeli Öğretmen', room: 'Kat1 - 410', category: 'OTHER' },
    { period: 8, subject: 'SEÇMELİ HAZIRLIK', teacher: 'Seçmeli Öğretmen', room: 'Kat1 - 410', category: 'OTHER' },
  ],
  // Salı
  2: [
    { period: 1, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 2, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 3, subject: 'SKILLS2 - İNGİLİZCE', teacher: 'Bilge Seyyarsabit', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 4, subject: 'SKILLS2 - İNGİLİZCE', teacher: 'Bilge Seyyarsabit', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 5, subject: 'REHBERLİK', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'OTHER' },
    { period: 6, subject: 'MATEMATİK', teacher: 'Mutlu Titiz Avcı', room: 'Kat1 - 410', category: 'MATH' },
    { period: 7, subject: 'TÜRKÇE DİLİ VE EDEBİYATI', teacher: 'Segah Safran', room: 'Kat1 - 410', category: 'TDEH' },
    { period: 8, subject: 'TÜRKÇE DİLİ VE EDEBİYATI', teacher: 'Segah Safran', room: 'Kat1 - 410', category: 'TDEH' },
  ],
  // Çarşamba (1-4. ders Yazılım 2 Lab birleşik blok)
  3: [
    { period: 1, subject: 'BİLGİSAYAR BİLİMİ', teacher: 'Mahir Polat', room: 'Yazılım 2 Lab', category: 'BILGH', isLabBlock: true },
    { period: 2, subject: 'BİLGİSAYAR BİLİMİ', teacher: 'Mahir Polat', room: 'Yazılım 2 Lab', category: 'BILGH', isLabBlock: true },
    { period: 3, subject: 'BİLGİSAYAR BİLİMİ', teacher: 'Mahir Polat', room: 'Yazılım 2 Lab', category: 'BILGH', isLabBlock: true },
    { period: 4, subject: 'BİLGİSAYAR BİLİMİ', teacher: 'Mahir Polat', room: 'Yazılım 2 Lab', category: 'BILGH', isLabBlock: true },
    { period: 5, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 6, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 7, subject: 'SKILLS - İNGİLİZCE', teacher: 'Burcum Avcı Aydın', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 8, subject: 'SKILLS - İNGİLİZCE', teacher: 'Burcum Avcı Aydın', room: 'Kat1 - 410', category: 'MAIN' },
  ],
  // Perşembe
  4: [
    { period: 1, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 2, subject: 'MAIN1 - İNGİLİZCE', teacher: 'Eda Deeyüboğulları', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 3, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 4, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 5, subject: 'MATEMATİK', teacher: 'Mutlu Titiz Avcı', room: 'Kat1 - 410', category: 'MATH' },
    { period: 6, subject: 'MATEMATİK', teacher: 'Mutlu Titiz Avcı', room: 'Kat1 - 410', category: 'MATH' },
    { period: 7, subject: 'MAIN3 - İNGİLİZCE', teacher: 'Filiz Tüzün', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 8, subject: 'MAIN3 - İNGİLİZCE', teacher: 'Filiz Tüzün', room: 'Kat1 - 410', category: 'MAIN' },
  ],
  // Cuma
  5: [
    { period: 1, subject: 'ALMANCA', teacher: 'Gülsün Birtaç Güventepe', room: 'Kat1 - 410', category: 'ALMANCA' },
    { period: 2, subject: 'ALMANCA', teacher: 'Gülsün Birtaç Güventepe', room: 'Kat1 - 410', category: 'ALMANCA' },
    { period: 3, subject: 'SKILLS - İNGİLİZCE', teacher: 'Burcum Avcı Aydın', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 4, subject: 'SKILLS - İNGİLİZCE', teacher: 'Burcum Avcı Aydın', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 5, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 6, subject: 'MAIN2 - İNGİLİZCE', teacher: 'İrfan İmahanoğlu', room: 'Kat1 - 410', category: 'MAIN' },
    { period: 7, subject: 'BEDEN EĞİTİMİ', teacher: 'Yeliz Güngör', room: 'Spor Salonu', category: 'OTHER' },
    { period: 8, subject: 'BEDEN EĞİTİMİ', teacher: 'Yeliz Güngör', room: 'Spor Salonu', category: 'OTHER' },
  ],
}

export type LiveScheduleMode =
  | 'in_lesson'
  | 'break'
  | 'lunch'
  | 'before_school'
  | 'after_school'
  | 'weekend'
  | 'holiday'

export interface LiveScheduleStatus {
  mode: LiveScheduleMode
  badgeText: string
  headline: string
  subline: string
  countdownLabel?: string
  countdownFormatted?: string
  progressPercent?: number
  currentLesson?: LessonEntry & { slot: PeriodTimeSlot }
  nextLesson?: LessonEntry & { slot: PeriodTimeSlot; dayLabel?: string }
  activeWeekday: WeekdayIndex
}

function formatSecondsMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) {
    return `${hours} sa ${String(mins).padStart(2, '0')} dk`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getNextSchoolWeekday(jsDay: number): { day: WeekdayIndex; label: string } {
  if (jsDay === 5 || jsDay === 6 || jsDay === 0) {
    return { day: 1, label: 'Pazartesi' }
  }
  const next = (jsDay + 1) as WeekdayIndex
  const found = WEEKDAYS.find((w) => w.day === next)
  return { day: next, label: found ? found.name : 'Yarın' }
}

export function getDefaultWeekday(now: Date = new Date()): WeekdayIndex {
  const d = now.getDay()
  if (d >= 1 && d <= 5) return d as WeekdayIndex
  return 1
}

export function getLiveScheduleStatus(
  now: Date = new Date(),
  holidays: HolidayItem[] = []
): LiveScheduleStatus {
  const jsDay = now.getDay() // 0 = Pazar, 6 = Cumartesi
  const dateStr = toLocalDateStr(now)
  const secondsOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()

  const activeHoliday = holidays.find(
    (h) => dateStr >= h.start_date && dateStr <= h.end_date
  )

  const defaultDay = getDefaultWeekday(now)

  if (activeHoliday) {
    const nextInfo = getNextSchoolWeekday(jsDay)
    const firstNext = WEEKLY_SCHEDULE[nextInfo.day][0]
    return {
      mode: 'holiday',
      badgeText: 'Resmi Tatil / Ara',
      headline: activeHoliday.title,
      subline: activeHoliday.description || 'Bugün ders yapılmıyor. İyi tatiller!',
      nextLesson: { ...firstNext, slot: PERIOD_SLOTS[0], dayLabel: nextInfo.label },
      activeWeekday: defaultDay,
    }
  }

  if (jsDay === 0 || jsDay === 6) {
    const firstMon = WEEKLY_SCHEDULE[1][0]
    return {
      mode: 'weekend',
      badgeText: 'Hafta Sonu',
      headline: 'Hafta Sonu Tatili',
      subline: 'Pazartesi sabahı 08:30 itibarıyla dersler başlıyor.',
      nextLesson: { ...firstMon, slot: PERIOD_SLOTS[0], dayLabel: 'Pazartesi' },
      activeWeekday: 1,
    }
  }

  const weekday = jsDay as WeekdayIndex
  const dayLessons = WEEKLY_SCHEDULE[weekday]

  // Ders öncesi (< 08:30)
  const firstSlot = PERIOD_SLOTS[0]
  if (secondsOfDay < firstSlot.startMin * 60) {
    const remainingSec = firstSlot.startMin * 60 - secondsOfDay
    return {
      mode: 'before_school',
      badgeText: 'Ders Öncesi',
      headline: '1. Derse Hazırlık',
      subline: `${firstSlot.start} • ${dayLessons[0].subject} (${dayLessons[0].room})`,
      countdownLabel: 'İlk derse kalan',
      countdownFormatted: formatSecondsMMSS(remainingSec),
      nextLesson: { ...dayLessons[0], slot: firstSlot },
      activeWeekday: weekday,
    }
  }

  // Ders saatleri ve teneffüsler (08:30 - 15:30)
  for (let i = 0; i < PERIOD_SLOTS.length; i++) {
    const slot = PERIOD_SLOTS[i]
    const lesson = dayLessons[i]
    const startSec = slot.startMin * 60
    const endSec = slot.endMin * 60

    if (secondsOfDay >= startSec && secondsOfDay < endSec) {
      const remainingSec = endSec - secondsOfDay
      const totalSec = endSec - startSec
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.round(((secondsOfDay - startSec) / totalSec) * 100))
      )
      const nextEntry =
        i + 1 < PERIOD_SLOTS.length
          ? { ...dayLessons[i + 1], slot: PERIOD_SLOTS[i + 1] }
          : undefined

      const isBeforeLunch = slot.period === 5
      const isLastPeriod = slot.period === 8

      return {
        mode: 'in_lesson',
        badgeText: `${slot.label} • ${slot.start}–${slot.end}`,
        headline: lesson.subject,
        subline: `${lesson.teacher} • ${lesson.room}`,
        countdownLabel: isLastPeriod
          ? 'Okul çıkışına kalan'
          : isBeforeLunch
            ? 'Öğle arasına kalan'
            : 'Teneffüse kalan',
        countdownFormatted: formatSecondsMMSS(remainingSec),
        progressPercent,
        currentLesson: { ...lesson, slot },
        nextLesson: nextEntry,
        activeWeekday: weekday,
      }
    }

    // Bu ders ile bir sonraki ders arasındaki boşluk (Teneffüs veya Öğle Arası)
    if (i + 1 < PERIOD_SLOTS.length) {
      const nextSlot = PERIOD_SLOTS[i + 1]
      const nextLesson = dayLessons[i + 1]
      const breakStartSec = endSec
      const breakEndSec = nextSlot.startMin * 60

      if (secondsOfDay >= breakStartSec && secondsOfDay < breakEndSec) {
        const remainingSec = breakEndSec - secondsOfDay
        const totalSec = breakEndSec - breakStartSec
        const progressPercent = Math.min(
          100,
          Math.max(0, Math.round(((secondsOfDay - breakStartSec) / totalSec) * 100))
        )
        const isLunch = slot.period === 5

        return {
          mode: isLunch ? 'lunch' : 'break',
          badgeText: isLunch
            ? `Öğle Arası • ${LUNCH_BREAK.start}–${LUNCH_BREAK.end}`
            : `Teneffüs • ${slot.end}–${nextSlot.start}`,
          headline: isLunch ? LUNCH_BREAK.detail : `${nextSlot.label} Bekleniyor`,
          subline: `Sıradaki: ${nextLesson.subject} (${nextLesson.room})`,
          countdownLabel: `${nextSlot.label} başlangıcına`,
          countdownFormatted: formatSecondsMMSS(remainingSec),
          progressPercent,
          nextLesson: { ...nextLesson, slot: nextSlot },
          activeWeekday: weekday,
        }
      }
    }
  }

  // Okul çıkış sonrası (>= 15:30)
  const nextDayInfo = getNextSchoolWeekday(jsDay)
  const tomorrowFirst = WEEKLY_SCHEDULE[nextDayInfo.day][0]
  return {
    mode: 'after_school',
    badgeText: 'Okul Sonrası',
    headline: 'Bugünkü Dersler Tamamlandı',
    subline: `${nextDayInfo.label} ilk ders: ${tomorrowFirst.subject} (${tomorrowFirst.room})`,
    nextLesson: {
      ...tomorrowFirst,
      slot: PERIOD_SLOTS[0],
      dayLabel: nextDayInfo.label,
    },
    activeWeekday: weekday,
  }
}
