import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getLiveScheduleStatus,
  SCHOOL_END_DATE,
  SCHOOL_FULL_NAME,
  WEEKLY_SCHEDULE,
} from '../data/schedule'
import {
  buildTwoWeekCalendar,
  calculateAcademicMetrics,
  getRelativeDayBadge,
} from '../lib/academic'
import {
  httpsUrlSchema,
  onboardingSchema,
  toSafePdfPreviewUrl,
  validatePdfFile,
} from '../lib/validation'
import {
  buildFallbackPortalData,
  PREVIEW_MODE_BANNER_TEXT,
  PREVIEW_WRITE_DISABLED_MESSAGE,
} from '../data/fallbackData'
import { saveUserPortalCache } from '../lib/offlineCache'
import type { Profile } from '../types/portal'

// Supabase istemcisini senaryo bazlı simüle et
const mockState: {
  sessionUser: { id: string; email: string } | null
  profile: Profile | null
  allProfiles: Profile[]
  simulateUnreachable: boolean
} = {
  sessionUser: null,
  profile: null,
  allProfiles: [],
  simulateUnreachable: false,
}

vi.mock('../lib/supabase', () => {
  const channelMock = {
    on: () => channelMock,
    subscribe: () => channelMock,
  }

  const createQueryBuilder = (table: string) => {
    const builder: Record<string, unknown> = {}
    builder.select = () => builder
    builder.eq = () => builder
    builder.order = () => builder
    builder.limit = () => builder
    builder.maybeSingle = async () => {
      if (mockState.simulateUnreachable) {
        throw new TypeError('Failed to fetch')
      }
      if (table === 'profiles') {
        return { data: mockState.profile, error: null }
      }
      if (table === 'announcements') {
        return {
          data: {
            id: 'ann-1',
            content: 'Yarın İngilizce Main quiz yapılacaktır.',
            is_active: true,
            updated_by: null,
            created_at: '2026-12-01T08:00:00Z',
            updated_at: '2026-12-01T08:00:00Z',
          },
          error: null,
        }
      }
      return { data: null, error: null }
    }
    builder.single = async () => ({ data: mockState.profile, error: null })
    builder.then = (resolve: (val: unknown) => unknown) => {
      if (table === 'profiles') {
        return Promise.resolve(resolve({ data: mockState.allProfiles, error: null }))
      }
      if (table === 'tasks') {
        return Promise.resolve(
          resolve({
            data: [
              {
                id: 'task-1',
                title: 'Unit 5 Workbook Ödevi',
                description: 'Sayfa 40-45',
                subject: 'MAIN',
                start_date: '2027-01-10',
                end_date: '2027-01-12',
                created_by: null,
                created_at: '2026-12-01T08:00:00Z',
                updated_at: '2026-12-01T08:00:00Z',
              },
            ],
            error: null,
          })
        )
      }
      if (table === 'pdfs') {
        return Promise.resolve(
          resolve({
            data: [
              {
                id: 'pdf-1',
                title: 'Unit 5 Grammar Özeti',
                description: 'Tekrar föyü',
                subject: 'MAIN',
                file_url: 'https://drive.google.com/file/d/abc123XYZ/view',
                storage_path: null,
                file_size_bytes: null,
                created_by: null,
                created_at: '2026-12-01T08:00:00Z',
                updated_at: '2026-12-01T08:00:00Z',
              },
            ],
            error: null,
          })
        )
      }
      return Promise.resolve(resolve({ data: [], error: null }))
    }
    return builder
  }

  return {
    isSupabaseConfigured: true,
    supabaseProjectUrl: 'https://example.supabase.co',
    supabase: {
      auth: {
        getSession: async () => ({
          data: {
            session: mockState.sessionUser
              ? { user: mockState.sessionUser }
              : null,
          },
        }),
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: () => {} } },
        }),
        signInWithOAuth: async () => ({ data: {}, error: null }),
        signOut: async () => ({ error: null }),
      },
      from: (table: string) => createQueryBuilder(table),
      channel: () => channelMock,
      removeChannel: async () => {},
      storage: {
        from: () => ({
          createSignedUrl: async () => ({
            data: { signedUrl: 'https://example.supabase.co/storage/v1/sign/test.pdf' },
            error: null,
          }),
        }),
      },
    },
  }
})

import App from '../App'

describe('1. Güvenlik & Zod Girdi Doğrulamaları', () => {
  it('Onboarding şeması yalnızca geçerli isim ve rakamlardan oluşan okul numarasını kabul eder', () => {
    expect(
      onboardingSchema.safeParse({
        first_name: 'Eyüp Ensar',
        last_name: 'Erkul',
        school_number: '410',
      }).success
    ).toBe(true)

    expect(
      onboardingSchema.safeParse({
        first_name: 'Ali',
        last_name: 'Veli',
        school_number: '41A',
      }).success
    ).toBe(false)

    expect(
      onboardingSchema.safeParse({
        first_name: '<script>',
        last_name: 'Yılmaz',
        school_number: '123',
      }).success
    ).toBe(false)
  })

  it('HTTPS URL şeması javascript:, data:, http: protokollerini kesin olarak reddeder', () => {
    expect(httpsUrlSchema.safeParse('javascript:alert(1)').success).toBe(false)
    expect(httpsUrlSchema.safeParse('data:text/html;base64,PHNjcmlwdD4=').success).toBe(
      false
    )
    expect(httpsUrlSchema.safeParse('http://ornek.com/not.pdf').success).toBe(false)
    expect(httpsUrlSchema.safeParse('https://user:pass@ornek.com/a.pdf').success).toBe(
      false
    )
    expect(
      toSafePdfPreviewUrl('https://drive.google.com/file/d/1AbCdEfG/view?usp=sharing')
    ).toBe('https://drive.google.com/file/d/1AbCdEfG/preview')
  })

  it('PDF dosya doğrulayıcısı MIME türü, 15 MB sınırı ve %PDF- sihirli baytlarını kontrol eder', async () => {
    const validBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37])
    const validPdf = new File([validBytes], 'notlar.pdf', { type: 'application/pdf' })
    expect((await validatePdfFile(validPdf)).valid).toBe(true)

    const fakePdf = new File(['<html>xss</html>'], 'sahte.pdf', {
      type: 'application/pdf',
    })
    const fakeRes = await validatePdfFile(fakePdf)
    expect(fakeRes.valid).toBe(false)
  })
})

describe('2. Ders Programı, Canlı Durum & Akademik Sayaç Motoru', () => {
  it('Okul kapanış tarihi 2027-06-25 ve Çarşamba 1-4. ders Yazılım 2 Lab verisi eksiksizdir', () => {
    expect(SCHOOL_END_DATE).toBe('2027-06-25')
    const wed = WEEKLY_SCHEDULE[3]
    expect(wed).toHaveLength(8)
    expect(wed[0].subject).toBe('BİLGİSAYAR BİLİMİ')
    expect(wed[0].teacher).toBe('Mahir Polat')
    expect(wed[0].room).toBe('Yazılım 2 Lab')
    expect(wed[3].room).toBe('Yazılım 2 Lab')
    expect(WEEKLY_SCHEDULE[5][0].subject).toBe('ALMANCA')
    expect(WEEKLY_SCHEDULE[5][6].room).toBe('Spor Salonu')
  })

  it('Canlı ders durumu ders içi, öğle arası ve hafta sonunu doğru hesaplar', () => {
    // Çarşamba 08:45 -> 1. Ders BİLGİSAYAR BİLİMİ
    const wedMorning = new Date('2026-12-02T08:45:00')
    const statusLesson = getLiveScheduleStatus(wedMorning, [])
    expect(statusLesson.mode).toBe('in_lesson')
    expect(statusLesson.headline).toBe('BİLGİSAYAR BİLİMİ')
    expect(statusLesson.countdownFormatted).toBe('25:00')

    // Çarşamba 12:30 -> Öğle Arası
    const wedLunch = new Date('2026-12-02T12:30:00')
    const statusLunch = getLiveScheduleStatus(wedLunch, [])
    expect(statusLunch.mode).toBe('lunch')
    expect(statusLunch.countdownFormatted).toBe('40:00')
  })

  it('Net okul günü hesabında hafta sonlarını ve resmi tatilleri düşer', () => {
    const baseDate = new Date('2027-06-21T09:00:00') // Pazartesi -> Cuma 25 Haziran (5 iş günü)
    const withoutHoliday = calculateAcademicMetrics(baseDate, [], [])
    expect(withoutHoliday.netSchoolDaysRemaining).toBe(5)

    const withTwoDayHoliday = calculateAcademicMetrics(
      baseDate,
      [
        {
          id: 'h1',
          title: 'Test Tatili',
          description: '',
          start_date: '2027-06-22',
          end_date: '2027-06-23',
          created_by: null,
          created_at: '',
          updated_at: '',
        },
      ],
      []
    )
    expect(withTwoDayHoliday.netSchoolDaysRemaining).toBe(3)
    expect(buildTwoWeekCalendar(0, baseDate).days).toHaveLength(14)
    expect(getRelativeDayBadge('2027-06-22', '2027-06-22', baseDate).label).toBe('Yarın')
  })
})

describe('3. Tüm Yetki ve Güvenlik Senaryoları (6 Rol/Durum)', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn()
    localStorage.clear()
    mockState.sessionUser = null
    mockState.profile = null
    mockState.allProfiles = []
    mockState.simulateUnreachable = false
  })

  afterEach(() => {
    cleanup()
  })

  it('Senaryo 1 (Anonim - Supabase Erişilebilir): Örnek veri GÖSTERMEZ, Google ile Giriş ekranını açar', async () => {
    render(<App />)
    expect(await screen.findByText(SCHOOL_FULL_NAME)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Google ile Giriş Yap/i })).toBeInTheDocument()
    expect(screen.queryByText(PREVIEW_MODE_BANNER_TEXT)).not.toBeInTheDocument()
  })

  it('Senaryo 2 (Onboarding Bekleyen): Profil tamamlanmadan portala erişimi engeller', async () => {
    mockState.sessionUser = { id: 'u-new', email: 'yeni@ogrenci.com' }
    mockState.profile = {
      id: 'u-new',
      email: 'yeni@ogrenci.com',
      first_name: null,
      last_name: null,
      school_number: null,
      role: 'student',
      status: 'active',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }

    render(<App />)
    expect(await screen.findByText(/Öğrenci Profilini Tamamla/i)).toBeInTheDocument()
    expect(screen.queryByLabelText('Mobil alt menü')).not.toBeInTheDocument()
  })

  it('Senaryo 3 (Aktif Öğrenci): Portal özelliklerine erişir ancak Yönetim sekmesini göremez', async () => {
    mockState.sessionUser = { id: 'u-active', email: 'aktif@ogrenci.com' }
    mockState.profile = {
      id: 'u-active',
      email: 'aktif@ogrenci.com',
      first_name: 'Zeynep',
      last_name: 'Kaya',
      school_number: '215',
      role: 'student',
      status: 'active',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }

    render(<App />)
    expect(await screen.findByText(/Yarın İngilizce Main quiz/i)).toBeInTheDocument()
    expect(screen.queryByText('Yönetim')).not.toBeInTheDocument()

    // Arşiv sekmesinde tüm 7 ders filtresi mevcut
    fireEvent.click(screen.getAllByText('Arşiv')[0])
    for (const label of [
      'Tümü',
      'İngilizce',
      'Bilgisayar',
      'Matematik',
      'Edebiyat',
      'Almanca',
      'Diğer',
    ]) {
      expect(await screen.findByRole('button', { name: label })).toBeInTheDocument()
    }
  })

  it('Senaryo 4 (Kısıtlı Öğrenci - restricted): Üst uyarı bandını gösterir ve PDF arşivini kilitler', async () => {
    mockState.sessionUser = { id: 'u-rest', email: 'kisitli@ogrenci.com' }
    mockState.profile = {
      id: 'u-rest',
      email: 'kisitli@ogrenci.com',
      first_name: 'Mert',
      last_name: 'Demir',
      school_number: '308',
      role: 'student',
      status: 'restricted',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }

    render(<App />)
    expect(
      await screen.findByText(/Hesabınız yönetici tarafından kısıtlandı/i)
    ).toBeInTheDocument()

    fireEvent.click(screen.getAllByText('Arşiv')[0])
    expect(await screen.findByText(/PDF Arşivi Erişime Kısıtlı/i)).toBeInTheDocument()
  })

  it('Senaryo 5 (Devre Dışı Öğrenci - disabled): Portal erişimini tamamen keser ve çıkış ekranı gösterir', async () => {
    mockState.sessionUser = { id: 'u-dis', email: 'engelli@ogrenci.com' }
    mockState.profile = {
      id: 'u-dis',
      email: 'engelli@ogrenci.com',
      first_name: 'Can',
      last_name: 'Yıldız',
      school_number: '509',
      role: 'student',
      status: 'disabled',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }

    render(<App />)
    expect(
      await screen.findByText(/Hesabınız yönetici tarafından devre dışı bırakıldı/i)
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Güvenli Çıkış Yap/i })).toBeInTheDocument()
    expect(screen.queryByLabelText('Mobil alt menü')).not.toBeInTheDocument()
  })

  it('Senaryo 6 (Yönetici - admin): Yönetim panelini görür, öğrencileri listeler ve kendi hesabını devre dışı bırakamaz', async () => {
    const adminProf: Profile = {
      id: 'u-admin',
      email: 'baskan@ytumackamtal.edu.tr',
      first_name: 'Eyüp Ensar',
      last_name: 'Erkul',
      school_number: '101',
      role: 'admin',
      status: 'active',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }
    const studentProf: Profile = {
      id: 'u-stu-2',
      email: 'ogrenci2@gmail.com',
      first_name: 'Elif',
      last_name: 'Şahin',
      school_number: '204',
      role: 'student',
      status: 'active',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }

    mockState.sessionUser = { id: adminProf.id, email: adminProf.email }
    mockState.profile = adminProf
    mockState.allProfiles = [adminProf, studentProf]

    render(<App />)
    const adminNavBtns = await screen.findAllByText('Yönetim')
    expect(adminNavBtns.length).toBeGreaterThan(0)

    fireEvent.click(adminNavBtns[0])

    await waitFor(() => {
      expect(screen.getByText('Elif Şahin')).toBeInTheDocument()
    })
    expect(screen.getByText('#204')).toBeInTheDocument()
    expect(screen.getByText(/Kendi Hesabınız \(Korumalı\)/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Kısıtla/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Devre Dışı Bırak/i })).toBeInTheDocument()
    expect(screen.queryByText(PREVIEW_MODE_BANNER_TEXT)).not.toBeInTheDocument()
  })

  it('Senaryo 7 (Fallback / Demo Modu): Supabase erişilemezse örnek verileri, üst şeridi, yerel checkbox senkronunu ve yazma uyarısını çalıştırır', async () => {
    mockState.simulateUnreachable = true

    const ds = buildFallbackPortalData()
    expect(ds.tasks.length).toBeGreaterThanOrEqual(4)
    expect(ds.events).toHaveLength(2)
    expect(ds.holidays).toHaveLength(2)
    expect(new Set(ds.pdfs.map((p) => p.subject)).size).toBe(6)

    render(<App />)

    expect(await screen.findByText(PREVIEW_MODE_BANNER_TEXT)).toBeInTheDocument()
    expect(
      screen.getByText(/Unit 4 Workbook & Reading Kelime Analizi/i)
    ).toBeInTheDocument()

    // Yerel checkbox işaretleme localStorage'a kaydedilir
    const checkboxBtn = screen.getByRole('button', {
      name: /Unit 4 Workbook & Reading Kelime Analizi ödevini tamamlandı olarak işaretle/i,
    })
    fireEvent.click(checkboxBtn)
    expect(localStorage.getItem('ytu_macka_demo_completed_tasks_v1')).toContain(
      'demo-task-main'
    )

    // Yazma işlemi denendiğinde nazik uyarı verir
    fireEvent.click(screen.getByLabelText('Sınıf duyurusunu düzenle'))
    fireEvent.click(screen.getByRole('button', { name: /Duyuruyu Yayınla/i }))
    expect(
      await screen.findByText(PREVIEW_WRITE_DISABLED_MESSAGE)
    ).toBeInTheDocument()
  })

  it('Senaryo 8 (Gerçek Önbellek Koruması): Gerçek yerel verisi olan kullanıcı çevrimdışı olduğunda demo veriye düşmez', async () => {
    const cachedProfile: Profile = {
      id: 'u-cached',
      email: 'gercek@ogrenci.com',
      first_name: 'Selin',
      last_name: 'Aydın',
      school_number: '142',
      role: 'student',
      status: 'active',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    }
    saveUserPortalCache('u-cached', {
      profile: cachedProfile,
      announcement: {
        id: 'real-ann',
        content: 'Gerçek önbellekteki sınıf duyurusu.',
        is_active: true,
        updated_by: null,
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-01T00:00:00Z',
      },
      tasks: [],
      events: [],
      holidays: [],
      pdfs: [],
      completedTaskIds: [],
    })

    mockState.sessionUser = { id: 'u-cached', email: 'gercek@ogrenci.com' }
    mockState.simulateUnreachable = true

    render(<App />)

    expect(
      await screen.findByText('Gerçek önbellekteki sınıf duyurusu.')
    ).toBeInTheDocument()
    expect(screen.queryByText(PREVIEW_MODE_BANNER_TEXT)).not.toBeInTheDocument()
  })
})

