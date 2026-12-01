import { z } from 'zod'
import { toLocalDateStr } from './academic'

export const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024 // 15 MB

const noAngleBrackets = (val: string) => !/[<>]/.test(val)

const isoDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Geçerli bir tarih seçin (YYYY-AA-GG).')
  .refine((val) => {
    const parsed = new Date(`${val}T00:00:00`)
    return !Number.isNaN(parsed.getTime()) && toLocalDateStr(parsed) === val
  }, 'Geçersiz takvim tarihi.')

export const subjectCodeSchema = z.enum([
  'MAIN',
  'BILGH',
  'MATH',
  'TDEH',
  'ALMANCA',
  'OTHER',
])

export const onboardingSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(2, 'Ad en az 2 karakter olmalıdır.')
    .max(50, 'Ad en fazla 50 karakter olabilir.')
    .refine(noAngleBrackets, 'Ad alanında geçersiz karakter kullanılamaz.')
    .refine(
      (v) => /^[A-Za-zÇĞİÖŞÜçğıöşü\s'.-]+$/.test(v),
      'Ad yalnızca harf ve boşluk içerebilir.'
    ),
  last_name: z
    .string()
    .trim()
    .min(2, 'Soyad en az 2 karakter olmalıdır.')
    .max(50, 'Soyad en fazla 50 karakter olabilir.')
    .refine(noAngleBrackets, 'Soyad alanında geçersiz karakter kullanılamaz.')
    .refine(
      (v) => /^[A-Za-zÇĞİÖŞÜçğıöşü\s'.-]+$/.test(v),
      'Soyad yalnızca harf ve boşluk içerebilir.'
    ),
  school_number: z
    .string()
    .trim()
    .min(1, 'Okul numarası zorunludur.')
    .max(10, 'Okul numarası en fazla 10 haneli olabilir.')
    .regex(/^\d+$/, 'Okul numarası yalnızca rakamlardan oluşmalıdır.'),
})

export const announcementSchema = z.object({
  content: z
    .string()
    .trim()
    .min(3, 'Duyuru metni en az 3 karakter olmalıdır.')
    .max(280, 'Duyuru metni en fazla 280 karakter olabilir.')
    .refine(noAngleBrackets, 'Duyuru metninde HTML etiketlerine izin verilmez.'),
})

export const calendarItemSchema = z
  .object({
    category: z.enum(['task', 'event', 'holiday']),
    title: z
      .string()
      .trim()
      .min(2, 'Başlık en az 2 karakter olmalıdır.')
      .max(120, 'Başlık en fazla 120 karakter olabilir.')
      .refine(noAngleBrackets, 'Başlıkta HTML etiketlerine izin verilmez.'),
    description: z
      .string()
      .trim()
      .max(500, 'Açıklama en fazla 500 karakter olabilir.')
      .refine(noAngleBrackets, 'Açıklamada HTML etiketlerine izin verilmez.'),
    subject: subjectCodeSchema.default('OTHER'),
    start_date: isoDateString,
    end_date: isoDateString,
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: 'Bitiş tarihi başlangıç tarihinden önce olamaz.',
    path: ['end_date'],
  })

export const httpsUrlSchema = z
  .string()
  .trim()
  .min(10, 'Geçerli bir HTTPS bağlantısı girin.')
  .max(2048, 'Bağlantı çok uzun.')
  .refine((raw) => !/[\s<>"']/.test(raw), 'Bağlantıda geçersiz karakterler bulunuyor.')
  .refine((raw) => {
    try {
      const parsed = new URL(raw)
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password
    } catch {
      return false
    }
  }, 'Güvenlik nedeniyle yalnızca https:// ile başlayan bağlantılar kabul edilir.')

export const pdfRecordSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'PDF başlığı en az 2 karakter olmalıdır.')
    .max(140, 'PDF başlığı en fazla 140 karakter olabilir.')
    .refine(noAngleBrackets, 'Başlıkta HTML etiketlerine izin verilmez.'),
  description: z
    .string()
    .trim()
    .max(400, 'Açıklama en fazla 400 karakter olabilir.')
    .refine(noAngleBrackets, 'Açıklamada HTML etiketlerine izin verilmez.'),
  subject: subjectCodeSchema,
  external_url: httpsUrlSchema.optional(),
})

export function isSafeHttpsUrl(raw: string): boolean {
  return httpsUrlSchema.safeParse(raw).success
}

/**
 * Harici veya imzalı PDF URL'ini uygulama içi güvenli önizleme adresine dönüştürür.
 * Yalnızca doğrulanmış `https://` adreslerini kabul eder; `javascript:`, `data:`, `blob:` reddedilir.
 */
export function toSafePdfPreviewUrl(rawUrl: string): string | null {
  const parsed = httpsUrlSchema.safeParse(rawUrl)
  if (!parsed.success) return null

  const clean = parsed.data
  try {
    const u = new URL(clean)
    if (u.hostname === 'drive.google.com') {
      const match = u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)/)
      if (match) {
        return `https://drive.google.com/file/d/${match[1]}/preview`
      }
    }
    return u.toString()
  } catch {
    return null
  }
}

/**
 * PDF dosyasının uzantı, MIME türü, 15 MB boyut sınırı ve `%PDF-` sihirli bayt (magic bytes) kontrolü.
 */
export async function validatePdfFile(file: File): Promise<{ valid: true } | { valid: false; error: string }> {
  if (!file) {
    return { valid: false, error: 'Lütfen bir PDF dosyası seçin.' }
  }
  if (!file.name.toLowerCase().endsWith('.pdf') || file.type !== 'application/pdf') {
    return { valid: false, error: 'Yalnızca PDF (.pdf / application/pdf) dosyaları yüklenebilir.' }
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Seçilen dosya boş görünüyor.' }
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return { valid: false, error: 'PDF dosya boyutu en fazla 15 MB olabilir.' }
  }

  try {
    const headerSlice = file.slice(0, 5)
    const buffer = await headerSlice.arrayBuffer()
    const bytes = new Uint8Array(buffer)
    // %PDF- = 0x25 0x50 0x44 0x46 0x2D
    const isPdfSignature =
      bytes.length === 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d

    if (!isPdfSignature) {
      return { valid: false, error: 'Dosya içeriği geçerli bir PDF imzası (%PDF-) taşımıyor.' }
    }
  } catch {
    return { valid: false, error: 'Dosya doğrulanırken bir hata oluştu.' }
  }

  return { valid: true }
}

export function sanitizeStorageFileName(originalName: string): string {
  const base = originalName
    .toLowerCase()
    .replace(/\.pdf$/i, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)

  return `${base || 'ders-notu'}.pdf`
}
