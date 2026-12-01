import { useMemo, useState, type FormEvent } from 'react'
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  FilterX,
  Palmtree,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { SUBJECT_LABELS } from '../../data/schedule'
import {
  buildTwoWeekCalendar,
  formatDateRangeTR,
  getRelativeDayBadge,
  isDateInRange,
  toLocalDateStr,
} from '../../lib/academic'
import { usePortal, type CalendarFormValues } from '../../context/portalContextDef'
import type {
  CalendarCategory,
  EventItem,
  HolidayItem,
  SubjectCode,
  TaskItem,
} from '../../types/portal'
import { BottomSheetModal } from '../ui/BottomSheetModal'

interface CalendarSectionProps {
  isAdmin: boolean
  isRestricted: boolean
  compactMode?: boolean
}

const DAY_HEADERS = ['Pt', 'Sa', 'Çr', 'Pş', 'Cm', 'Ct', 'Pz']

export function CalendarSection({
  isAdmin,
  isRestricted,
  compactMode = false,
}: CalendarSectionProps) {
  const {
    tasks,
    events,
    holidays,
    completedTaskIds,
    toggleTaskCompletion,
    saveCalendarItem,
    deleteCalendarItem,
  } = usePortal()

  const [weekOffset, setWeekOffset] = useState<number>(0)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<CalendarCategory>('task')
  const [showPastTasks, setShowPastTasks] = useState<boolean>(false)

  // Admin Ekle / Düzenle Modal Durumu
  const [modalOpen, setModalOpen] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<string | undefined>(undefined)
  const [formCategory, setFormCategory] = useState<CalendarCategory>('task')
  const [formTitle, setFormTitle] = useState<string>('')
  const [formDesc, setFormDesc] = useState<string>('')
  const [formSubject, setFormSubject] = useState<SubjectCode>('MAIN')
  const [formStartDate, setFormStartDate] = useState<string>(() =>
    toLocalDateStr(new Date())
  )
  const [formEndDate, setFormEndDate] = useState<string>(() =>
    toLocalDateStr(new Date())
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState<boolean>(false)

  const [referenceDate] = useState<Date>(() => new Date())

  const calendarWindow = useMemo(
    () => buildTwoWeekCalendar(weekOffset, referenceDate),
    [weekOffset, referenceDate]
  )

  const todayStr = toLocalDateStr(referenceDate)

  // Kişisel ödev tamamlama yüzdesi (aktif/yaklaşan ödevler üzerinden)
  const completionStats = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.end_date >= todayStr)
    const pool = activeTasks.length > 0 ? activeTasks : tasks
    if (pool.length === 0) return { completed: 0, total: 0, percent: 0 }
    const completed = pool.filter((t) => completedTaskIds.has(t.id)).length
    return {
      completed,
      total: pool.length,
      percent: Math.round((completed / pool.length) * 100),
    }
  }, [tasks, completedTaskIds, todayStr])

  const filteredItems = useMemo(() => {
    const rawList: Array<TaskItem | EventItem | HolidayItem> =
      activeCategory === 'task'
        ? tasks
        : activeCategory === 'event'
          ? events
          : holidays

    let list = [...rawList]
    if (selectedDate) {
      list = list.filter((i) => isDateInRange(selectedDate, i.start_date, i.end_date))
    } else if (activeCategory === 'task' && !showPastTasks) {
      list = list.filter((i) => i.end_date >= todayStr)
    }

    list.sort((a, b) => a.start_date.localeCompare(b.start_date))
    return compactMode ? list.slice(0, 5) : list
  }, [
    activeCategory,
    tasks,
    events,
    holidays,
    selectedDate,
    showPastTasks,
    todayStr,
    compactMode,
  ])

  const openCreateModal = () => {
    const defaultDate = selectedDate ?? toLocalDateStr(new Date())
    setEditingId(undefined)
    setFormCategory(activeCategory)
    setFormTitle('')
    setFormDesc('')
    setFormSubject('MAIN')
    setFormStartDate(defaultDate)
    setFormEndDate(defaultDate)
    setFormError(null)
    setModalOpen(true)
  }

  const openEditModal = (
    category: CalendarCategory,
    item: TaskItem | EventItem | HolidayItem
  ) => {
    setEditingId(item.id)
    setFormCategory(category)
    setFormTitle(item.title)
    setFormDesc(item.description ?? '')
    setFormSubject('subject' in item ? item.subject : 'OTHER')
    setFormStartDate(item.start_date)
    setFormEndDate(item.end_date)
    setFormError(null)
    setModalOpen(true)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const payload: CalendarFormValues = {
        category: formCategory,
        title: formTitle,
        description: formDesc,
        subject: formSubject,
        start_date: formStartDate,
        end_date: formEndDate < formStartDate ? formStartDate : formEndDate,
      }
      const res = await saveCalendarItem(payload, editingId)
      if (!res.ok) {
        setFormError(res.error ?? 'Kayıt sırasında hata oluştu.')
        return
      }
      setActiveCategory(formCategory)
      setModalOpen(false)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (category: CalendarCategory, id: string, title: string) => {
    if (!window.confirm(`"${title}" kaydını silmek istediğinize emin misiniz?`)) return
    await deleteCalendarItem(category, id)
  }

  const badgeToneStyle = (tone: ReturnType<typeof getRelativeDayBadge>['tone']) => {
    switch (tone) {
      case 'urgent':
        return 'bg-amber-500/18 text-amber-400 border border-amber-500/30'
      case 'soon':
        return 'bg-sky-500/18 text-sky-400 border border-sky-500/30'
      case 'active':
        return 'bg-emerald-500/18 text-emerald-400 border border-emerald-500/30'
      case 'past':
        return 'bg-slate-500/15 text-slate-400'
      default:
        return 'surface-subtle'
    }
  }

  return (
    <section
      aria-label="Akıllı Takvim ve Ödev Takibi"
      className="glass-card rounded-3xl p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          <div>
            <h2 className="text-base font-extrabold sm:text-lg">
              Akıllı Takvim & Ödevler
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {isRestricted
                ? 'Salt-okunur takvim görünümü'
                : 'Bulut senkronlu kişisel ödev takibi'}
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            id="btn-calendar-add"
            onClick={openCreateModal}
            className="btn-accent touch-target inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>İçerik Ekle</span>
          </button>
        )}
      </div>

      {/* Kişisel Ödev Tamamlama Oranı */}
      {!isRestricted && completionStats.total > 0 && (
        <div className="surface-subtle mt-4 rounded-2xl p-3.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Kişisel Ödev Tamamlama Oranın</span>
            <span className="tabular-nums" style={{ color: 'var(--accent)' }}>
              {completionStats.completed}/{completionStats.total} (%{completionStats.percent})
            </span>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: 'var(--bg-canvas)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${completionStats.percent}%`,
                backgroundColor: '#10b981',
              }}
            />
          </div>
        </div>
      )}

      <div
        className={`mt-4 grid gap-5 ${
          compactMode ? 'grid-cols-1' : 'lg:grid-cols-[320px_1fr]'
        }`}
      >
        {/* Sol Sütun: İleri/Geri Hafta Geçişli 2 Haftalık İnteraktif Takvim */}
        {!compactMode && (
          <div className="surface-subtle rounded-2xl p-3.5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold" style={{ color: 'var(--accent)' }}>
                {calendarWindow.rangeLabel}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w - 1)}
                  className="touch-target inline-flex items-center justify-center rounded-xl transition hover:opacity-80"
                  aria-label="Önceki hafta"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {weekOffset !== 0 && (
                  <button
                    type="button"
                    onClick={() => setWeekOffset(0)}
                    className="rounded-lg px-2 py-1 text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    Bugün
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w + 1)}
                  className="touch-target inline-flex items-center justify-center rounded-xl transition hover:opacity-80"
                  aria-label="Sonraki hafta"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {DAY_HEADERS.map((dh) => (
                <div
                  key={dh}
                  className="py-1 text-[11px] font-bold uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {dh}
                </div>
              ))}

              {calendarWindow.days.map((day) => {
                const isSelected = selectedDate === day.dateStr
                const hasTask = tasks.some((t) =>
                  isDateInRange(day.dateStr, t.start_date, t.end_date)
                )
                const hasEvent = events.some((ev) =>
                  isDateInRange(day.dateStr, ev.start_date, ev.end_date)
                )
                const hasHoliday = holidays.some((h) =>
                  isDateInRange(day.dateStr, h.start_date, h.end_date)
                )

                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() =>
                      setSelectedDate((cur) => (cur === day.dateStr ? null : day.dateStr))
                    }
                    className={`touch-target relative flex flex-col items-center justify-center rounded-xl text-xs font-bold tabular-nums transition ${
                      day.isPast && !day.isToday && !isSelected ? 'opacity-50' : ''
                    }`}
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent)'
                        : day.isToday
                          ? 'var(--accent-soft)'
                          : 'var(--bg-canvas)',
                      color: isSelected
                        ? 'var(--accent-contrast)'
                        : day.isToday
                          ? 'var(--accent)'
                          : 'var(--text-primary)',
                      border: day.isToday
                        ? '1px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                    }}
                    aria-label={`${day.dayNumber} ${day.monthShort}`}
                  >
                    <span>{day.dayNumber}</span>
                    <span className="mt-1 flex items-center gap-0.5">
                      {hasTask && <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />}
                      {hasEvent && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      )}
                      {hasHoliday && (
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            <div
              className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Ödev
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Etkinlik
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-400" /> Tatil
              </span>
            </div>
          </div>
        )}

        {/* Sağ Sütun: Kategori Sekmeleri & İçerik Kartları */}
        <div className="min-w-0">
          <div className="surface-subtle grid grid-cols-3 gap-1 rounded-2xl p-1">
            {(
              [
                { id: 'task', label: 'Ödevler', icon: BookOpen, count: tasks.length },
                { id: 'event', label: 'Etkinlikler', icon: Sparkles, count: events.length },
                { id: 'holiday', label: 'Tatiller', icon: Palmtree, count: holidays.length },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              const isActive = activeCategory === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`cal-tab-${tab.id}`}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`touch-target inline-flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition ${
                    isActive ? 'btn-accent shadow-sm' : ''
                  }`}
                  style={isActive ? undefined : { color: 'var(--text-secondary)' }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Gün Filtresi Aktif Şeridi */}
          {selectedDate && (
            <div
              className="mt-3 flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <span>
                Seçili Tarih:{' '}
                {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="inline-flex items-center gap-1 font-extrabold underline"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Tümünü Göster</span>
              </button>
            </div>
          )}

          {activeCategory === 'task' && !selectedDate && !compactMode && (
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPastTasks((v) => !v)}
                className="text-[11px] font-semibold underline"
                style={{ color: 'var(--text-muted)' }}
              >
                {showPastTasks ? 'Geçmiş ödevleri gizle' : 'Geçmiş ödevleri de göster'}
              </button>
            </div>
          )}

          {/* Liste */}
          <div className="mt-3 space-y-2.5">
            {filteredItems.length === 0 ? (
              <div
                className="surface-subtle rounded-2xl px-4 py-8 text-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                {selectedDate
                  ? 'Seçili tarihte bu kategoride kayıt bulunmuyor.'
                  : activeCategory === 'task'
                    ? 'Yaklaşan aktif ödev bulunmuyor.'
                    : 'Bu kategoride henüz kayıt eklenmemiş.'}
              </div>
            ) : (
              filteredItems.map((item) => {
                const isTask = activeCategory === 'task'
                const isDone = isTask && completedTaskIds.has(item.id)
                const relBadge = getRelativeDayBadge(item.start_date, item.end_date)
                const borderAccent =
                  activeCategory === 'task'
                    ? '#38bdf8'
                    : activeCategory === 'event'
                      ? '#10b981'
                      : '#f43f5e'

                return (
                  <article
                    key={item.id}
                    className={`surface-subtle flex items-start justify-between gap-3 rounded-2xl p-3.5 transition ${
                      isDone ? 'opacity-60' : ''
                    }`}
                    style={{ borderLeft: `4px solid ${borderAccent}` }}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      {isTask && (
                        <button
                          type="button"
                          disabled={isRestricted}
                          onClick={() => void toggleTaskCompletion(item.id)}
                          aria-pressed={isDone}
                          aria-label={`${item.title} ödevini tamamlandı olarak işaretle`}
                          className={`touch-target -m-1.5 inline-flex shrink-0 items-center justify-center rounded-xl transition ${
                            isRestricted ? 'cursor-not-allowed opacity-40' : ''
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-lg border-2 transition ${
                              isDone
                                ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                : ''
                            }`}
                            style={
                              isDone
                                ? undefined
                                : { borderColor: 'var(--text-muted)' }
                            }
                          >
                            {isDone && <Check className="h-4 w-4 stroke-[3]" />}
                          </span>
                        </button>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {'subject' in item && (
                            <span
                              className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent)',
                              }}
                            >
                              {SUBJECT_LABELS[item.subject]}
                            </span>
                          )}
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${badgeToneStyle(
                              relBadge.tone
                            )}`}
                          >
                            {relBadge.label}
                          </span>
                          <span
                            className="text-[11px] font-semibold tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatDateRangeTR(item.start_date, item.end_date)}
                          </span>
                        </div>

                        <h3
                          className={`mt-1 text-sm font-bold ${
                            isDone ? 'line-through' : ''
                          }`}
                        >
                          {item.title}
                        </h3>

                        {item.description && (
                          <p
                            className="mt-0.5 text-xs leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(activeCategory, item)}
                          className="touch-target inline-flex items-center justify-center rounded-xl opacity-80 transition hover:opacity-100"
                          aria-label={`${item.title} kaydını düzenle`}
                        >
                          <Pencil className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(activeCategory, item.id, item.title)
                          }
                          className="touch-target inline-flex items-center justify-center rounded-xl text-red-400 opacity-80 transition hover:bg-red-500/10 hover:opacity-100"
                          aria-label={`${item.title} kaydını sil`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Admin Ekle / Düzenle Bottom Sheet */}
      <BottomSheetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Takvim Kaydını Düzenle' : 'Yeni Takvim İçeriği Ekle'}
        subtitle="Ödev, sınav/etkinlik veya resmi tatil ekleyin."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editingId && (
            <div>
              <label
                htmlFor="select-cal-category"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Kategori Türü
              </label>
              <select
                id="select-cal-category"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as CalendarCategory)}
                className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
                style={{ color: 'var(--text-primary)' }}
              >
                <option value="task">Ödev</option>
                <option value="event">Etkinlik / Sınav</option>
                <option value="holiday">Tatil / Resmi Gün (Net Günden Düşer)</option>
              </select>
            </div>
          )}

          {formCategory === 'task' && (
            <div>
              <label
                htmlFor="select-cal-subject"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Ders
              </label>
              <select
                id="select-cal-subject"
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
          )}

          <div>
            <label
              htmlFor="input-cal-title"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Başlık
            </label>
            <input
              id="input-cal-title"
              type="text"
              required
              maxLength={120}
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Örn: Unit 4 Workbook Teslimi"
              className="surface-subtle touch-target w-full rounded-xl px-3.5 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div>
            <label
              htmlFor="input-cal-desc"
              className="mb-1.5 block text-xs font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Açıklama / Detay (İsteğe Bağlı)
            </label>
            <textarea
              id="input-cal-desc"
              rows={2}
              maxLength={500}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Örn: Sayfa 34-39 arası alıştırmalar tamamlanacak."
              className="surface-subtle w-full rounded-xl p-3 text-base outline-none"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="input-cal-start"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Başlangıç Tarihi
              </label>
              <input
                id="input-cal-start"
                type="date"
                required
                value={formStartDate}
                onChange={(e) => {
                  setFormStartDate(e.target.value)
                  if (formEndDate < e.target.value) {
                    setFormEndDate(e.target.value)
                  }
                }}
                className="surface-subtle touch-target w-full rounded-xl px-3 text-sm outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <div>
              <label
                htmlFor="input-cal-end"
                className="mb-1.5 block text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Bitiş Tarihi
              </label>
              <input
                id="input-cal-end"
                type="date"
                required
                min={formStartDate}
                value={formEndDate}
                onChange={(e) => setFormEndDate(e.target.value)}
                className="surface-subtle touch-target w-full rounded-xl px-3 text-sm outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          </div>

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
              ? 'Kaydediliyor...'
              : editingId
                ? 'Değişiklikleri Kaydet'
                : 'Kaydet ve Senkronize Et'}
          </button>
        </form>
      </BottomSheetModal>
    </section>
  )
}
