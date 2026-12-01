import { toLocalDateStr } from '../lib/academic'
import type {
  Announcement,
  EventItem,
  HolidayItem,
  PdfItem,
  Profile,
  TaskItem,
} from '../types/portal'

const DEMO_COMPLETIONS_STORAGE_KEY = 'ytu_macka_demo_completed_tasks_v1'

export const PREVIEW_MODE_BANNER_TEXT =
  'Önizleme Modu — Supabase bağlantısı bulunamadığı için örnek veriler gösteriliyor.'

export const PREVIEW_WRITE_DISABLED_MESSAGE =
  'Supabase bağlantısı kurulunca aktif olur.'

function addDays(base: Date, days: number): string {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  copy.setDate(copy.getDate() + days)
  return toLocalDateStr(copy)
}

export const DEMO_PREVIEW_PROFILE: Profile = {
  id: 'demo-preview-user',
  email: 'onizleme@ytumackamtal.local',
  first_name: 'Önizleme',
  last_name: 'Öğrenci',
  school_number: '410',
  role: 'admin',
  status: 'active',
  created_at: '2026-09-07T08:30:00.000Z',
  updated_at: '2026-09-07T08:30:00.000Z',
}

export interface FallbackPortalDataset {
  announcement: Announcement
  tasks: TaskItem[]
  events: EventItem[]
  holidays: HolidayItem[]
  pdfs: PdfItem[]
  demoProfiles: Profile[]
}

export function buildFallbackPortalData(
  now: Date = new Date()
): FallbackPortalDataset {
  const isoNow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    8,
    30,
    0
  ).toISOString()

  const announcement: Announcement = {
    id: 'demo-ann-1',
    content:
      'Hatırlatma: Cuma günü 3. ve 4. derslerde İngilizce Skills proje sunumları Kat1 - 410 sınıfında yapılacaktır. Sunum özetlerinizi Perşembe akşamına kadar kontrol ediniz.',
    is_active: true,
    updated_by: null,
    created_at: isoNow,
    updated_at: isoNow,
  }

  const tasks: TaskItem[] = [
    {
      id: 'demo-task-main',
      title: 'Unit 4 Workbook & Reading Kelime Analizi',
      description:
        'Main 1 & Main 2 ortak çalışma kitabı sayfa 34–39 alıştırmaları tamamlanacak.',
      subject: 'MAIN',
      start_date: addDays(now, 0),
      end_date: addDays(now, 1),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-task-bilgh',
      title: 'Python Döngüler ve Liste Algoritmaları Uygulaması',
      description:
        'Yazılım 2 Lab dersinde işlenen for/while döngü soruları kodlanıp test edilecek.',
      subject: 'BILGH',
      start_date: addDays(now, 1),
      end_date: addDays(now, 3),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-task-math',
      title: 'Birinci Dereceden Denklemler ve Eşitsizlikler Fasikülü',
      description: 'Çalışma yaprağındaki 25 problem çözümüyle deftere aktarılacak.',
      subject: 'MATH',
      start_date: addDays(now, 3),
      end_date: addDays(now, 5),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-task-tdeh',
      title: 'Türk Edebiyatında Hikâye İnceleme ve Özet Çalışması',
      description: 'Seçilen hikâyenin yapı unsurları (olay, mekân, zaman, kişiler) çıkarılacak.',
      subject: 'TDEH',
      start_date: addDays(now, 7),
      end_date: addDays(now, 9),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
  ]

  const events: EventItem[] = [
    {
      id: 'demo-event-vex',
      title: 'VEX Robotik & Teknoloji Kulübü Atölye Çalışması',
      description: 'Yazılım 2 Lab • Saat 15:40 otonom sürüş ve sensör kalibrasyon provası.',
      start_date: addDays(now, 2),
      end_date: addDays(now, 2),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-event-speaking',
      title: 'Hazırlık C İngilizce Speaking & Münazara Etkinliği',
      description: 'Kat1 - 410 • Grup sunumları ve sınıf içi değerlendirme oturumu.',
      start_date: addDays(now, 8),
      end_date: addDays(now, 8),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
  ]

  const holidays: HolidayItem[] = [
    {
      id: 'demo-holiday-1',
      title: 'Resmi Tatil / Akademik İzin Günü',
      description: 'Resmi takvim kapsamında ders yapılmayacak gün (Net okul gününden düşülür).',
      start_date: addDays(now, 11),
      end_date: addDays(now, 11),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-holiday-2',
      title: 'Dönem Ara Tatili',
      description: 'MEB akademik takvim ara tatil haftası.',
      start_date: addDays(now, 24),
      end_date: addDays(now, 28),
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
  ]

  const pdfs: PdfItem[] = [
    {
      id: 'demo-pdf-main',
      title: 'Main & Skills — B1 Grammar Reference ve Kelime Föyü',
      description: 'Present Perfect, Modals ve akademik kelime eş anlamlılar tablosu.',
      subject: 'MAIN',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-main.pdf',
      storage_path: null,
      file_size_bytes: 1843200,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-pdf-bilgh',
      title: 'Bilgisayar Bilimi — Python Veri Yapıları ve Akış Diyagramları',
      description: 'Yazılım 2 Lab uygulama dersleri için algoritma ve sözde kod rehberi.',
      subject: 'BILGH',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-bilgh.pdf',
      storage_path: null,
      file_size_bytes: 2411520,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-pdf-math',
      title: 'Matematik — Hazırlık Dönemi Cebir ve Fonksiyonlar Özeti',
      description: 'Temel kavramlar, üslü-köklü ifadeler ve çözümlü örnek sorular.',
      subject: 'MATH',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-math.pdf',
      storage_path: null,
      file_size_bytes: 1572864,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-pdf-tdeh',
      title: 'Türk Dili ve Edebiyatı — Yazım Kuralları ve Metin Türleri',
      description: 'Noktalama işaretleri, anlatım bozuklukları ve edebi türler ders notu.',
      subject: 'TDEH',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-tdeh.pdf',
      storage_path: null,
      file_size_bytes: 1290240,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-pdf-almanca',
      title: 'Almanca A1.1 — Artikel, Fiil Çekimleri ve Günlük Diyaloglar',
      description: 'Temel tanışma kalıpları, düzenli/düzensiz fiiller ve kelime kartları.',
      subject: 'ALMANCA',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-almanca.pdf',
      storage_path: null,
      file_size_bytes: 1126400,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-pdf-other',
      title: 'Hazırlık C — 2026–2027 Akademik Çalışma ve Sınav Planlama Rehberi',
      description: 'Haftalık tekrar çizelgesi ve verimli ders çalışma teknikleri.',
      subject: 'OTHER',
      file_url: 'https://eypensare.github.io/hazirlik-c/sample-other.pdf',
      storage_path: null,
      file_size_bytes: 962560,
      created_by: null,
      created_at: isoNow,
      updated_at: isoNow,
    },
  ]

  const demoProfiles: Profile[] = [
    DEMO_PREVIEW_PROFILE,
    {
      id: 'demo-stu-1',
      email: 'zeynep.kaya@ornek.local',
      first_name: 'Zeynep',
      last_name: 'Kaya',
      school_number: '215',
      role: 'student',
      status: 'active',
      created_at: isoNow,
      updated_at: isoNow,
    },
    {
      id: 'demo-stu-2',
      email: 'mert.demir@ornek.local',
      first_name: 'Mert',
      last_name: 'Demir',
      school_number: '308',
      role: 'student',
      status: 'restricted',
      created_at: isoNow,
      updated_at: isoNow,
    },
  ]

  return {
    announcement,
    tasks,
    events,
    holidays,
    pdfs,
    demoProfiles,
  }
}

export function loadDemoCompletedTaskIds(): string[] {
  try {
    const raw = localStorage.getItem(DEMO_COMPLETIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

export function saveDemoCompletedTaskIds(ids: string[]): void {
  try {
    localStorage.setItem(DEMO_COMPLETIONS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Depolama erişimi kısıtlıysa sessizce geç
  }
}

export function isSupabaseUnreachableError(err: unknown): boolean {
  if (!err) return false
  const message =
    typeof err === 'string'
      ? err
      : err instanceof Error
        ? err.message
        : typeof (err as { message?: unknown }).message === 'string'
          ? ((err as { message: string }).message)
          : ''
  const name =
    err instanceof Error
      ? err.name
      : typeof (err as { name?: unknown }).name === 'string'
        ? ((err as { name: string }).name)
        : ''

  if (name === 'AbortError' || name === 'TimeoutError') return true

  return /failed to fetch|networkerror|load failed|fetch failed|network request failed|timed out|timeout|connection refused|econnrefused|enotfound|err_name_not_resolved|err_connection|502|503|504/i.test(
    message
  )
}
