import { useMemo, useState, type FormEvent } from 'react'
import {
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { PDF_SUBJECT_FILTERS, SUBJECT_LABELS } from '../../data/schedule'
import { toSafePdfPreviewUrl } from '../../lib/validation'
import { usePortal } from '../../context/portalContextDef'
import type { PdfItem, SubjectCode, SubjectFilter } from '../../types/portal'
import { BottomSheetModal } from '../ui/BottomSheetModal'

interface PdfArchiveSectionProps {
  isAdmin: boolean
  isRestricted: boolean
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function PdfArchiveSection({ isAdmin, isRestricted }: PdfArchiveSectionProps) {
  const {
    isFallbackMode,
    pdfs,
    savePdfItem,
    deletePdfItem,
    resolvePdfAccessUrl,
    pushToast,
  } = usePortal()

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')

  // Önizleme Modal Durumu
  const [previewTitle, setPreviewTitle] = useState<string>('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [loadingPdfId, setLoadingPdfId] = useState<string | null>(null)

  // Admin PDF Ekle/Düzenle Modal Durumu
  const [editorOpen, setEditorOpen] = useState<boolean>(false)
  const [editingPdf, setEditingPdf] = useState<PdfItem | null>(null)
  const [sourceMode, setSourceMode] = useState<'upload' | 'url'>('upload')
  const [formTitle, setFormTitle] = useState<string>('')
  const [formDesc, setFormDesc] = useState<string>('')
  const [formSubject, setFormSubject] = useState<SubjectCode>('MAIN')
  const [formUrl, setFormUrl] = useState<string>('')
  const [formFile, setFormFile] = useState<File | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState<boolean>(false)

  const filteredPdfs = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR')
    return pdfs.filter((pdf) => {
      if (subjectFilter !== 'ALL' && pdf.subject !== subjectFilter) return false
      if (!q) return true
      const hay = `${pdf.title} ${pdf.description} ${SUBJECT_LABELS[pdf.subject]}`.toLocaleLowerCase(
        'tr-TR'
      )
      return hay.includes(q)
    })
  }, [pdfs, subjectFilter, searchQuery])

  if (isRestricted) {
    return (
      <section
        aria-label="Kısıtlı PDF Arşivi"
        className="glass-card rounded-3xl p-6 text-center sm:p-8"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-3 text-base font-extrabold sm:text-lg">
          PDF Arşivi Erişime Kısıtlı
        </h2>
        <p
          className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed sm:text-sm"
          style={{ color: 'var(--text-secondary)' }}
        >
          Hesabınız kısıtlı durumda olduğu için ders PDF’lerini görüntüleme ve indirme
          yetkiniz PostgreSQL güvenlik politikası tarafından kapatılmıştır.
        </p>
      </section>
    )
  }

  const openCreateModal = () => {
    setEditingPdf(null)
    setSourceMode('upload')
    setFormTitle('')
    setFormDesc('')
    setFormSubject(subjectFilter === 'ALL' ? 'MAIN' : subjectFilter)
    setFormUrl('')
    setFormFile(null)
    setFormError(null)
    setEditorOpen(true)
  }

  const openEditModal = (pdf: PdfItem) => {
    setEditingPdf(pdf)
    setSourceMode(pdf.storage_path ? 'upload' : 'url')
    setFormTitle(pdf.title)
    setFormDesc(pdf.description ?? '')
    setFormSubject(pdf.subject)
    setFormUrl(pdf.storage_path ? '' : pdf.file_url)
    setFormFile(null)
    setFormError(null)
    setEditorOpen(true)
  }

  const handlePreview = async (pdf: PdfItem) => {
    setLoadingPdfId(pdf.id)
    try {
      const res = await resolvePdfAccessUrl(pdf)
      if (!res.url) {
        pushToast(
          isFallbackMode ? 'Önizleme Modu' : 'Önizleme Hatası',
          res.error ?? 'PDF açılamadı.',
          isFallbackMode ? 'warning' : 'error'
        )
        return
      }
      const safeEmbed = toSafePdfPreviewUrl(res.url)
      if (!safeEmbed) {
        pushToast('Güvenlik Engeli', 'Yalnızca HTTPS bağlantıları önizlenebilir.', 'error')
        return
      }
      setPreviewTitle(pdf.title)
      setPreviewUrl(safeEmbed)
      setDownloadUrl(res.url)
    } finally {
      setLoadingPdfId(null)
    }
  }

  const handleExternalOpen = async (pdf: PdfItem) => {
    setLoadingPdfId(pdf.id)
    try {
      const res = await resolvePdfAccessUrl(pdf)
      if (!res.url) {
        pushToast(
          isFallbackMode ? 'Önizleme Modu' : 'İndirme Hatası',
          res.error ?? 'PDF bağlantısı alınamadı.',
          isFallbackMode ? 'warning' : 'error'
        )
        return
      }
      window.open(res.url, '_blank', 'noopener,noreferrer')
    } finally {
      setLoadingPdfId(null)
    }
  }

  const handleSavePdf = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const res = await savePdfItem(
        {
          title: formTitle,
          description: formDesc,
          subject: formSubject,
          file: sourceMode === 'upload' ? formFile : null,
          external_url: sourceMode === 'url' ? formUrl : undefined,
        },
        editingPdf
      )
      if (!res.ok) {
        setFormError(res.error ?? 'PDF kaydedilemedi.')
        return
      }
      setEditorOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePdf = async (pdf: PdfItem) => {
    if (!window.confirm(`"${pdf.title}" dosyasını arşivden silmek istediğinize emin misiniz?`)) {
      return
    }
    await deletePdfItem(pdf)
  }

  return (
    <section
      aria-label="Ders PDF'leri ve Çalışma Arşivi"
      className="glass-card rounded-3xl p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-rose-400" />
          <div>
            <h2 className="text-base font-extrabold sm:text-lg">
              Ders PDF’leri & Çalışma Arşivi
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Ders notları, çalışma kağıtları ve uygulama içi güvenli önizleme
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            id="btn-archive-add-pdf"
            onClick={openCreateModal}
            className="btn-accent touch-target inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>PDF Ekle</span>
          </button>
        )}
      </div>

      {/* Anlık Arama Kutusu */}
      <div className="relative mt-4">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
          style={{ color: 'var(--text-muted)' }}
        />
        <input
          id="input-pdf-search"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="PDF başlığı, konu veya ders ara..."
          className="surface-subtle touch-target w-full rounded-2xl py-2.5 pr-4 pl-10 text-base outline-none focus:ring-2"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {/* Tüm Ders Filtreleri (Tümü, İngilizce, Bilgisayar, Matematik, Edebiyat, Almanca, Diğer) */}
      <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {PDF_SUBJECT_FILTERS.map((f) => {
          const isActive = subjectFilter === f.code
          return (
            <button
              key={f.code}
              type="button"
              id={`pdf-filter-${f.code}`}
              onClick={() => setSubjectFilter(f.code)}
              className={`touch-target shrink-0 rounded-xl px-3.5 text-xs font-bold transition ${
                isActive ? 'btn-accent shadow-sm' : 'surface-subtle'
              }`}
              style={isActive ? undefined : { color: 'var(--text-secondary)' }}
            >
              {f.label}
            </button>
          )
        })}
      </div>

      {/* PDF Kart Listesi */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {filteredPdfs.length === 0 ? (
          <div
            className="surface-subtle col-span-full rounded-2xl px-4 py-10 text-center text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            {searchQuery
              ? 'Aramanızla eşleşen bir PDF veya çalışma notu bulunamadı.'
              : 'Bu ders kategorisinde henüz yüklenmiş PDF bulunmuyor.'}
          </div>
        ) : (
          filteredPdfs.map((pdf) => {
            const isBusy = loadingPdfId === pdf.id
            return (
              <article
                key={pdf.id}
                className="surface-subtle flex flex-col justify-between gap-3 rounded-2xl p-4"
                style={{ borderLeft: '4px solid #f43f5e' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      {SUBJECT_LABELS[pdf.subject]}
                    </span>

                    <span
                      className="text-[11px] font-semibold tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {pdf.storage_path ? 'Bulut PDF' : 'Harici Bağlantı'}
                      {pdf.file_size_bytes ? ` • ${formatBytes(pdf.file_size_bytes)}` : ''}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-extrabold leading-snug">{pdf.title}</h3>
                  {pdf.description && (
                    <p
                      className="mt-1 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {pdf.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handlePreview(pdf)}
                      className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3 text-xs font-bold text-sky-400 transition hover:bg-sky-500/25"
                    >
                      <Eye className="h-4 w-4" />
                      <span>{isBusy ? 'Açılıyor...' : 'Önizle'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleExternalOpen(pdf)}
                      className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>İndir</span>
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(pdf)}
                        className="touch-target inline-flex items-center justify-center rounded-xl opacity-80 hover:opacity-100"
                        aria-label={`${pdf.title} kaydını düzenle`}
                      >
                        <Pencil className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePdf(pdf)}
                        className="touch-target inline-flex items-center justify-center rounded-xl text-red-400 opacity-80 hover:bg-red-500/10 hover:opacity-100"
                        aria-label={`${pdf.title} kaydını sil`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })
        )}
      </div>

      {/* Tam Ekran Uygulama İçi Güvenli PDF Önizleme Modalı */}
      <BottomSheetModal
        open={Boolean(previewUrl)}
        onClose={() => {
          setPreviewUrl(null)
          setDownloadUrl(null)
        }}
        title={previewTitle || 'PDF Önizleme'}
        subtitle="Güvenli HTTPS Kum Havuzu (Sandbox) Önizlemesi"
        size="fullscreen"
      >
        {previewUrl && (
          <div className="flex h-full flex-col gap-3 pb-2">
            <div className="flex justify-end">
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-accent touch-target inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Yeni Sekmede Aç / İndir</span>
                </a>
              )}
            </div>

            <div
              className="min-h-0 flex-1 overflow-hidden rounded-2xl border bg-slate-950"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <iframe
                title={previewTitle}
                src={previewUrl}
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}
      </BottomSheetModal>

      {/* Admin PDF Ekle / Düzenle Bottom Sheet */}
      <BottomSheetModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingPdf ? 'PDF Kaydını Düzenle' : 'Yeni Ders PDF’i Ekle'}
        subtitle="Supabase Storage’a PDF yükleyin (maks. 15 MB) veya HTTPS bağlantı ekleyin."
      >
        <form onSubmit={handleSavePdf} className="space-y-4">
          <div className="surface-subtle grid grid-cols-2 gap-1 rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setSourceMode('upload')}
              className={`touch-target inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${
                sourceMode === 'upload' ? 'btn-accent' : ''
              }`}
            >
              <Upload className="h-4 w-4" />
              <span>Dosya Yükle (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('url')}
              className={`touch-target inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${
                sourceMode === 'url' ? 'btn-accent' : ''
              }`}
            >
              <Link2 className="h-4 w-4" />
              <span>Harici HTTPS URL</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="select-pdf-subject"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Ders Kategorisi
            </label>
            <select
              id="select-pdf-subject"
              value={formSubject}
              onChange={(e) => setFormSubject(e.target.value as SubjectCode)}
              className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            >
              <option value="MAIN">İngilizce (Main / Skills)</option>
              <option value="BILGH">Bilgisayar Bilimi</option>
              <option value="MATH">Matematik</option>
              <option value="TDEH">Türk Dili ve Edebiyatı</option>
              <option value="ALMANCA">Almanca</option>
              <option value="OTHER">Diğer / Genel</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="input-pdf-title"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              PDF Başlığı / Konu Adı
            </label>
            <input
              id="input-pdf-title"
              type="text"
              required
              maxLength={140}
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Örn: Unit 3 Grammar & Vocabulary Özeti"
              className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div>
            <label
              htmlFor="input-pdf-desc"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Kısa Not (İsteğe Bağlı)
            </label>
            <input
              id="input-pdf-desc"
              type="text"
              maxLength={400}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Örn: Sınav öncesi tekrar föyü"
              className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          {sourceMode === 'upload' ? (
            <div>
              <label
                htmlFor="input-pdf-file"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                PDF Dosyası Seçin (Yalnızca .pdf • Maks. 15 MB)
              </label>
              <input
                id="input-pdf-file"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFormFile(e.target.files?.[0] ?? null)}
                className="surface-subtle w-full rounded-xl p-3 text-xs file:mr-3 file:rounded-lg file:border-0 file:px-3 file:py-1.5 file:text-xs file:font-bold"
              />
              {editingPdf?.storage_path && !formFile && (
                <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Yeni dosya seçmezseniz mevcut yüklü PDF korunur.
                </p>
              )}
            </div>
          ) : (
            <div>
              <label
                htmlFor="input-pdf-url"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                HTTPS PDF Bağlantısı (Google Drive / OneDrive / HTTPS)
              </label>
              <input
                id="input-pdf-url"
                type="url"
                required
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view"
                className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          )}

          {formError && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs font-medium text-red-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-accent touch-target w-full rounded-2xl py-3 text-sm"
          >
            {saving
              ? 'Yükleniyor ve Kaydediliyor...'
              : editingPdf
                ? 'PDF Kaydını Güncelle'
                : 'Arşive Ekle ve Yayınla'}
          </button>
        </form>
      </BottomSheetModal>
    </section>
  )
}
