import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { supabase, supabaseProjectUrl } from '../lib/supabase'
import {
  loadUserPortalCache,
  saveUserPortalCache,
} from '../lib/offlineCache'
import {
  announcementSchema,
  calendarItemSchema,
  httpsUrlSchema,
  pdfRecordSchema,
  sanitizeStorageFileName,
  validatePdfFile,
} from '../lib/validation'
import {
  isProfileOnboarded,
  type AccountStatus,
  type Announcement,
  type CalendarCategory,
  type EventItem,
  type HolidayItem,
  type PdfItem,
  type Profile,
  type SyncState,
  type TaskItem,
  type ToastMessage,
  type UserRole,
} from '../types/portal'
import { useAuth } from './authContextDef'
import {
  PortalContext,
  type CalendarFormValues,
  type PdfFormValues,
  type PortalContextValue,
} from './portalContextDef'

const DEFAULT_ANNOUNCEMENT_TEXT =
  'Hoş geldiniz! Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi Hazırlık C Portalı üzerinden canlı ders programını, ödevleri ve ders PDF arşivini takip edebilirsiniz.'

export function PortalProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()

  const canReadBasicPortal = Boolean(
    user &&
      profile &&
      isProfileOnboarded(profile) &&
      (profile.status === 'active' || profile.status === 'restricted')
  )
  const isActiveAccount = Boolean(canReadBasicPortal && profile?.status === 'active')
  const isAdminAccount = Boolean(isActiveAccount && profile?.role === 'admin')

  const initialCache = useMemo(
    () => (user && canReadBasicPortal ? loadUserPortalCache(user.id) : null),
    [user, canReadBasicPortal]
  )

  const [announcement, setAnnouncement] = useState<Announcement | null>(
    () => initialCache?.announcement ?? null
  )
  const [tasks, setTasks] = useState<TaskItem[]>(() => initialCache?.tasks ?? [])
  const [events, setEvents] = useState<EventItem[]>(() => initialCache?.events ?? [])
  const [holidays, setHolidays] = useState<HolidayItem[]>(
    () => initialCache?.holidays ?? []
  )
  const [pdfs, setPdfs] = useState<PdfItem[]>(() =>
    isActiveAccount ? (initialCache?.pdfs ?? []) : []
  )
  const [completedIdsArr, setCompletedIdsArr] = useState<string[]>(() =>
    isActiveAccount ? (initialCache?.completedTaskIds ?? []) : []
  )
  const [syncState, setSyncState] = useState<SyncState>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  )
  const [initialLoading, setInitialLoading] = useState<boolean>(
    () => Boolean(canReadBasicPortal && !initialCache)
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const snapshotRef = useRef({
    announcement,
    tasks,
    events,
    holidays,
    pdfs,
    completedIdsArr,
  })

  useEffect(() => {
    snapshotRef.current = {
      announcement,
      tasks,
      events,
      holidays,
      pdfs,
      completedIdsArr,
    }
  }, [announcement, tasks, events, holidays, pdfs, completedIdsArr])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    (title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4800)
    },
    []
  )

  const persistSnapshot = useCallback(
    (next?: Partial<typeof snapshotRef.current>) => {
      if (!user || !canReadBasicPortal) return
      const cur = { ...snapshotRef.current, ...next }
      saveUserPortalCache(user.id, {
        announcement: cur.announcement,
        tasks: cur.tasks,
        events: cur.events,
        holidays: cur.holidays,
        pdfs: isActiveAccount ? cur.pdfs : [],
        completedTaskIds: isActiveAccount ? cur.completedIdsArr : [],
      })
    },
    [user, canReadBasicPortal, isActiveAccount]
  )

  const refreshAll = useCallback(async () => {
    if (!supabase || !user || !canReadBasicPortal) return

    if (!navigator.onLine) {
      setSyncState('offline')
      return
    }

    setSyncState('syncing')
    try {
      const basePromises = [
        supabase
          .from('announcements')
          .select('*')
          .eq('is_active', true)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from('tasks').select('*').order('start_date', { ascending: true }),
        supabase.from('events').select('*').order('start_date', { ascending: true }),
        supabase.from('holidays').select('*').order('start_date', { ascending: true }),
      ] as const

      const [annRes, tasksRes, eventsRes, holidaysRes] = await Promise.all(basePromises)

      if (annRes.error || tasksRes.error || eventsRes.error || holidaysRes.error) {
        setSyncState('offline')
        return
      }

      let nextPdfs: PdfItem[] = []
      let nextCompletedIds: string[] = []

      if (isActiveAccount) {
        const [pdfsRes, compRes] = await Promise.all([
          supabase.from('pdfs').select('*').order('created_at', { ascending: false }),
          supabase
            .from('user_task_completions')
            .select('task_id')
            .eq('user_id', user.id),
        ])

        if (!pdfsRes.error && pdfsRes.data) {
          nextPdfs = pdfsRes.data as PdfItem[]
        }
        if (!compRes.error && compRes.data) {
          nextCompletedIds = compRes.data.map((r: { task_id: string }) => r.task_id)
        }
      }

      const nextAnn = (annRes.data as Announcement | null) ?? null
      const nextTasks = (tasksRes.data as TaskItem[]) ?? []
      const nextEvents = (eventsRes.data as EventItem[]) ?? []
      const nextHolidays = (holidaysRes.data as HolidayItem[]) ?? []

      setAnnouncement(nextAnn)
      setTasks(nextTasks)
      setEvents(nextEvents)
      setHolidays(nextHolidays)
      setPdfs(nextPdfs)
      setCompletedIdsArr(nextCompletedIds)

      saveUserPortalCache(user.id, {
        announcement: nextAnn,
        tasks: nextTasks,
        events: nextEvents,
        holidays: nextHolidays,
        pdfs: nextPdfs,
        completedTaskIds: nextCompletedIds,
      })

      setSyncState('synced')
    } catch {
      setSyncState('offline')
    }
  }, [user, canReadBasicPortal, isActiveAccount])

  // İlk yükleme ve hesap durumu yenilemesi
  useEffect(() => {
    if (!user || !canReadBasicPortal) return
    let active = true
    Promise.resolve()
      .then(() => refreshAll())
      .finally(() => {
        if (active) setInitialLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, canReadBasicPortal, refreshAll])

  // Çevrimiçi / Çevrimdışı ve sekme görünürlük dinleyicileri
  useEffect(() => {
    if (!canReadBasicPortal) return

    const onOnline = () => {
      void refreshAll()
    }
    const onOffline = () => {
      setSyncState('offline')
    }
    const onVisibility = () => {
      if (!document.hidden && navigator.onLine) {
        void refreshAll()
      }
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [canReadBasicPortal, refreshAll])

  // Supabase Realtime aboneliği (Yeni duyuru / ödev / etkinlik / tatil / PDF bildirimleri)
  useEffect(() => {
    const client = supabase
    if (!client || !user || !canReadBasicPortal) return

    const channel = client
      .channel(`portal-realtime-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'announcements' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as Announcement
            if (row.is_active) {
              setAnnouncement(row)
              if (row.updated_by !== user.id) {
                pushToast('Yeni Sınıf Duyurusu', row.content, 'info')
              }
            }
          } else {
            void refreshAll()
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as TaskItem
            if (row.created_by !== user.id) {
              pushToast('Yeni Ödev Eklendi', row.title, 'info')
            }
          }
          void refreshAll()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as EventItem
            if (row.created_by !== user.id) {
              pushToast('Yeni Etkinlik / Sınav', row.title, 'info')
            }
          }
          void refreshAll()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'holidays' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as HolidayItem
            if (row.created_by !== user.id) {
              pushToast('Tatil Takvimi Güncellendi', row.title, 'info')
            }
          }
          void refreshAll()
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pdfs' },
        (payload) => {
          if (!isActiveAccount) return
          if (payload.eventType === 'INSERT') {
            const row = payload.new as PdfItem
            if (row.created_by !== user.id) {
              pushToast('Yeni Ders PDF Eklendi', row.title, 'success')
            }
          }
          void refreshAll()
        }
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [user, canReadBasicPortal, isActiveAccount, pushToast, refreshAll])

  // Kişisel Ödev Tamamlama (Bulut Senkronlu)
  const toggleTaskCompletion = useCallback(
    async (taskId: string) => {
      if (!supabase || !user || !isActiveAccount) {
        pushToast(
          'İşlem Kısıtlı',
          'Kısıtlı hesaplarda ödev işaretleme özelliği kapalıdır.',
          'warning'
        )
        return
      }

      const prev = snapshotRef.current.completedIdsArr
      const alreadyCompleted = prev.includes(taskId)
      const optimistic = alreadyCompleted
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]

      setCompletedIdsArr(optimistic)
      persistSnapshot({ completedIdsArr: optimistic })

      if (alreadyCompleted) {
        const { error } = await supabase
          .from('user_task_completions')
          .delete()
          .eq('user_id', user.id)
          .eq('task_id', taskId)

        if (error) {
          setCompletedIdsArr(prev)
          persistSnapshot({ completedIdsArr: prev })
          pushToast('Senkronizasyon Hatası', 'Ödev durumu güncellenemedi.', 'error')
        }
      } else {
        const { error } = await supabase.from('user_task_completions').upsert(
          {
            user_id: user.id,
            task_id: taskId,
          },
          { onConflict: 'user_id,task_id' }
        )

        if (error) {
          setCompletedIdsArr(prev)
          persistSnapshot({ completedIdsArr: prev })
          pushToast('Senkronizasyon Hatası', 'Ödev durumu buluta kaydedilemedi.', 'error')
        }
      }
    },
    [user, isActiveAccount, persistSnapshot, pushToast]
  )

  // Güvenli PDF İndirme / Önizleme URL Çözümleyici (Private Storage Signed URL + HTTPS doğrulama)
  const resolvePdfAccessUrl = useCallback(
    async (pdf: PdfItem): Promise<{ url?: string; error?: string }> => {
      if (!supabase || !isActiveAccount) {
        return { error: 'Bu kaynağa erişim yetkiniz bulunmuyor.' }
      }

      if (pdf.storage_path) {
        const { data, error } = await supabase.storage
          .from('pdfs')
          .createSignedUrl(pdf.storage_path, 3600)

        if (error || !data?.signedUrl) {
          return { error: 'PDF için güvenli bağlantı oluşturulamadı.' }
        }
        const check = httpsUrlSchema.safeParse(data.signedUrl)
        if (!check.success) {
          return { error: 'Geçersiz dosya bağlantısı.' }
        }
        return { url: check.data }
      }

      const check = httpsUrlSchema.safeParse(pdf.file_url)
      if (!check.success) {
        return { error: 'Bu PDF bağlantısı güvenlik politikasını karşılamıyor.' }
      }
      return { url: check.data }
    },
    [isActiveAccount]
  )

  // Admin: Duyuru Güncelleme
  const saveAnnouncement = useCallback(
    async (content: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !user || !isAdminAccount) {
        return { ok: false, error: 'Yalnızca aktif yöneticiler duyuru düzenleyebilir.' }
      }

      const parsed = announcementSchema.safeParse({ content })
      if (!parsed.success) {
        return { ok: false, error: parsed.error.issues[0]?.message }
      }

      if (announcement?.id) {
        const { data, error } = await supabase
          .from('announcements')
          .update({
            content: parsed.data.content,
            is_active: true,
            updated_by: user.id,
          })
          .eq('id', announcement.id)
          .select('*')
          .single()

        if (error) return { ok: false, error: error.message }
        setAnnouncement(data as Announcement)
      } else {
        const { data, error } = await supabase
          .from('announcements')
          .insert({
            content: parsed.data.content,
            is_active: true,
            updated_by: user.id,
          })
          .select('*')
          .single()

        if (error) return { ok: false, error: error.message }
        setAnnouncement(data as Announcement)
      }

      pushToast('Duyuru Yayınlandı', 'Tüm sınıf ekranlarında güncellendi.', 'success')
      await refreshAll()
      return { ok: true }
    },
    [user, isAdminAccount, announcement, pushToast, refreshAll]
  )

  // Admin: Ödev / Etkinlik / Tatil Ekleme & Düzenleme
  const saveCalendarItem = useCallback(
    async (
      values: CalendarFormValues,
      editingId?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !user || !isAdminAccount) {
        return { ok: false, error: 'Bu işlem için yönetici yetkisi gereklidir.' }
      }

      const parsed = calendarItemSchema.safeParse(values)
      if (!parsed.success) {
        return { ok: false, error: parsed.error.issues[0]?.message }
      }

      const tableName =
        parsed.data.category === 'task'
          ? 'tasks'
          : parsed.data.category === 'event'
            ? 'events'
            : 'holidays'

      const basePayload =
        parsed.data.category === 'task'
          ? {
              title: parsed.data.title,
              description: parsed.data.description,
              subject: parsed.data.subject,
              start_date: parsed.data.start_date,
              end_date: parsed.data.end_date,
            }
          : {
              title: parsed.data.title,
              description: parsed.data.description,
              start_date: parsed.data.start_date,
              end_date: parsed.data.end_date,
            }

      if (editingId) {
        const { error } = await supabase
          .from(tableName)
          .update(basePayload)
          .eq('id', editingId)

        if (error) return { ok: false, error: error.message }
        pushToast('Kayıt Güncellendi', parsed.data.title, 'success')
      } else {
        const { error } = await supabase.from(tableName).insert({
          ...basePayload,
          created_by: user.id,
        })

        if (error) return { ok: false, error: error.message }
        pushToast('Yeni İçerik Eklendi', parsed.data.title, 'success')
      }

      await refreshAll()
      return { ok: true }
    },
    [user, isAdminAccount, pushToast, refreshAll]
  )

  // Admin: Ödev / Etkinlik / Tatil Silme
  const deleteCalendarItem = useCallback(
    async (
      category: CalendarCategory,
      id: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !isAdminAccount) {
        return { ok: false, error: 'Bu işlem için yönetici yetkisi gereklidir.' }
      }

      const tableName =
        category === 'task' ? 'tasks' : category === 'event' ? 'events' : 'holidays'

      const { error } = await supabase.from(tableName).delete().eq('id', id)
      if (error) return { ok: false, error: error.message }

      pushToast('İçerik Silindi', 'Takvim ve sayaçlar güncellendi.', 'info')
      await refreshAll()
      return { ok: true }
    },
    [isAdminAccount, pushToast, refreshAll]
  )

  // Admin: PDF Ekleme / Düzenleme (Supabase Storage Yükleme + Harici HTTPS URL)
  const savePdfItem = useCallback(
    async (
      values: PdfFormValues,
      editingPdf?: PdfItem | null
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !user || !isAdminAccount) {
        return { ok: false, error: 'Yalnızca yöneticiler PDF arşivi yönetebilir.' }
      }

      const hasFile = Boolean(values.file)
      const trimmedExternal = values.external_url?.trim() || undefined

      const metaCheck = pdfRecordSchema.safeParse({
        title: values.title,
        description: values.description,
        subject: values.subject,
        external_url: hasFile ? undefined : trimmedExternal,
      })

      if (!metaCheck.success) {
        return { ok: false, error: metaCheck.error.issues[0]?.message }
      }

      let finalFileUrl = editingPdf?.file_url ?? ''
      let finalStoragePath: string | null = editingPdf?.storage_path ?? null
      let finalFileSize: number | null = editingPdf?.file_size_bytes ?? null

      if (values.file) {
        const fileCheck = await validatePdfFile(values.file)
        if (!fileCheck.valid) {
          return { ok: false, error: fileCheck.error }
        }

        const safeName = sanitizeStorageFileName(values.file.name)
        const storagePath = `${metaCheck.data.subject}/${Date.now()}-${safeName}`

        const { error: uploadErr } = await supabase.storage
          .from('pdfs')
          .upload(storagePath, values.file, {
            contentType: 'application/pdf',
            upsert: false,
          })

        if (uploadErr) {
          return { ok: false, error: `Dosya yüklenemedi: ${uploadErr.message}` }
        }

        // Düzenleme sırasında yeni dosya yüklendiyse eski Storage dosyasını temizle
        if (editingPdf?.storage_path && editingPdf.storage_path !== storagePath) {
          await supabase.storage.from('pdfs').remove([editingPdf.storage_path])
        }

        finalStoragePath = storagePath
        finalFileSize = values.file.size
        finalFileUrl = `${supabaseProjectUrl}/storage/v1/object/authenticated/pdfs/${storagePath}`
      } else if (metaCheck.data.external_url) {
        // Harici bağlantıya geçildiyse varsa eski Storage nesnesini temizle
        if (editingPdf?.storage_path) {
          await supabase.storage.from('pdfs').remove([editingPdf.storage_path])
        }
        finalFileUrl = metaCheck.data.external_url
        finalStoragePath = null
        finalFileSize = null
      } else if (!editingPdf) {
        return {
          ok: false,
          error: 'Lütfen bir PDF dosyası yükleyin veya geçerli bir https:// bağlantısı girin.',
        }
      }

      if (editingPdf) {
        const { error } = await supabase
          .from('pdfs')
          .update({
            title: metaCheck.data.title,
            description: metaCheck.data.description,
            subject: metaCheck.data.subject,
            file_url: finalFileUrl,
            storage_path: finalStoragePath,
            file_size_bytes: finalFileSize,
          })
          .eq('id', editingPdf.id)

        if (error) return { ok: false, error: error.message }
        pushToast('PDF Güncellendi', metaCheck.data.title, 'success')
      } else {
        const { error } = await supabase.from('pdfs').insert({
          title: metaCheck.data.title,
          description: metaCheck.data.description,
          subject: metaCheck.data.subject,
          file_url: finalFileUrl,
          storage_path: finalStoragePath,
          file_size_bytes: finalFileSize,
          created_by: user.id,
        })

        if (error) return { ok: false, error: error.message }
        pushToast('PDF Arşive Eklendi', metaCheck.data.title, 'success')
      }

      await refreshAll()
      return { ok: true }
    },
    [user, isAdminAccount, pushToast, refreshAll]
  )

  // Admin: PDF Silme
  const deletePdfItem = useCallback(
    async (pdf: PdfItem): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !isAdminAccount) {
        return { ok: false, error: 'Yalnızca yöneticiler PDF silebilir.' }
      }

      if (pdf.storage_path) {
        await supabase.storage.from('pdfs').remove([pdf.storage_path])
      }

      const { error } = await supabase.from('pdfs').delete().eq('id', pdf.id)
      if (error) return { ok: false, error: error.message }

      pushToast('PDF Silindi', pdf.title, 'info')
      await refreshAll()
      return { ok: true }
    },
    [isAdminAccount, pushToast, refreshAll]
  )

  // Admin: Tüm Kullanıcı Profillerini Listeleme
  const fetchAllProfiles = useCallback(async (): Promise<{
    data: Profile[]
    error?: string
  }> => {
    if (!supabase || !isAdminAccount) {
      return { data: [], error: 'Yetkisiz erişim.' }
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return { data: [], error: error.message }
    }
    return { data: (data as Profile[]) ?? [] }
  }, [isAdminAccount])

  // Admin: Kullanıcı Moderasyonu (Aktifleştir / Kısıtla / Devre Dışı Bırak / Rol Değiştir)
  const moderateUserProfile = useCallback(
    async (
      targetUserId: string,
      updates: { status?: AccountStatus; role?: UserRole }
    ): Promise<{ ok: boolean; data?: Profile; error?: string }> => {
      if (!supabase || !user || !isAdminAccount) {
        return { ok: false, error: 'Bu işlem için yönetici yetkisi gereklidir.' }
      }

      if (
        targetUserId === user.id &&
        ((updates.status && updates.status !== 'active') ||
          (updates.role && updates.role !== 'admin'))
      ) {
        return {
          ok: false,
          error:
            'Güvenlik kuralı: Kendi yönetici hesabınızı kısıtlayamaz, devre dışı bırakamaz veya yetkinizi kaldıramazsınız.',
        }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', targetUserId)
        .select('*')
        .single()

      if (error) {
        return { ok: false, error: error.message }
      }

      pushToast('Kullanıcı Güncellendi', 'Yetki ve durum değişikliği uygulandı.', 'success')
      return { ok: true, data: data as Profile }
    },
    [user, isAdminAccount, pushToast]
  )

  const resolvedAnnouncement = useMemo<Announcement>(
    () =>
      announcement ?? {
        id: 'default-announcement',
        content: DEFAULT_ANNOUNCEMENT_TEXT,
        is_active: true,
        updated_by: null,
        created_at: '2026-09-07T08:30:00.000Z',
        updated_at: '2026-09-07T08:30:00.000Z',
      },
    [announcement]
  )

  const completedTaskIds = useMemo(() => new Set(completedIdsArr), [completedIdsArr])

  const value = useMemo<PortalContextValue>(
    () => ({
      announcement: resolvedAnnouncement,
      tasks,
      events,
      holidays,
      pdfs,
      completedTaskIds,
      syncState,
      initialLoading,
      toasts,
      pushToast,
      dismissToast,
      refreshAll,
      toggleTaskCompletion,
      resolvePdfAccessUrl,
      saveAnnouncement,
      saveCalendarItem,
      deleteCalendarItem,
      savePdfItem,
      deletePdfItem,
      fetchAllProfiles,
      moderateUserProfile,
    }),
    [
      resolvedAnnouncement,
      tasks,
      events,
      holidays,
      pdfs,
      completedTaskIds,
      syncState,
      initialLoading,
      toasts,
      pushToast,
      dismissToast,
      refreshAll,
      toggleTaskCompletion,
      resolvePdfAccessUrl,
      saveAnnouncement,
      saveCalendarItem,
      deleteCalendarItem,
      savePdfItem,
      deletePdfItem,
      fetchAllProfiles,
      moderateUserProfile,
    ]
  )

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
}

