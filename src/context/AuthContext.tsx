import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseUnreachableError } from '../data/fallbackData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  clearUserPortalCache,
  loadUserPortalCache,
} from '../lib/offlineCache'
import { onboardingSchema } from '../lib/validation'
import type { Profile } from '../types/portal'
import {
  AuthContext,
  type AuthContextValue,
  type OnboardingPayload,
} from './authContextDef'

function withNetworkTimeout<T>(promise: PromiseLike<T>, ms: number = 5000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => {
      const err = new Error('Supabase connection timed out')
      err.name = 'TimeoutError'
      reject(err)
    }, ms)

    Promise.resolve(promise).then(
      (val) => {
        globalThis.clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        globalThis.clearTimeout(timer)
        reject(err)
      }
    )
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isFallbackMode, setIsFallbackMode] = useState<boolean>(
    () => !isSupabaseConfigured || !supabase
  )
  const [loading, setLoading] = useState<boolean>(() => Boolean(supabase))
  const [authError, setAuthError] = useState<string | null>(null)

  const activateFallbackMode = useCallback(() => {
    setIsFallbackMode(true)
  }, [])

  const fetchOrCreateProfile = useCallback(async (authUser: User) => {
    const client = supabase
    if (!client) return
    try {
      const { data, error } = await withNetworkTimeout(
        client.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
        5000
      )

      if (error) {
        if (isSupabaseUnreachableError(error)) {
          const cached = loadUserPortalCache(authUser.id)
          if (cached?.profile) {
            setProfile(cached.profile)
            setIsFallbackMode(false)
          } else {
            setIsFallbackMode(true)
          }
          return
        }
        setAuthError('Profil bilgileri alınırken bir hata oluştu.')
        setIsFallbackMode(false)
        return
      }

      if (data) {
        const prof = data as Profile
        if (prof.status === 'disabled') {
          clearUserPortalCache(authUser.id)
        }
        setProfile(prof)
        setIsFallbackMode(false)
        setAuthError(null)
        return
      }

      // Trigger henüz çalışmadıysa güvenli başlangıç iskeleti oluştur
      const { data: inserted, error: insertError } = await withNetworkTimeout(
        client
          .from('profiles')
          .insert({
            id: authUser.id,
            email: authUser.email ?? 'ogrenci@ytumackamtal.local',
            role: 'student',
            status: 'active',
          })
          .select('*')
          .single(),
        5000
      )

      if (insertError) {
        if (isSupabaseUnreachableError(insertError)) {
          setIsFallbackMode(true)
          return
        }
        setAuthError('İlk kullanıcı kaydı hazırlanamadı.')
        setIsFallbackMode(false)
        return
      }

      setProfile(inserted as Profile)
      setIsFallbackMode(false)
      setAuthError(null)
    } catch (err) {
      if (isSupabaseUnreachableError(err)) {
        const cached = loadUserPortalCache(authUser.id)
        if (cached?.profile) {
          setProfile(cached.profile)
          setIsFallbackMode(false)
        } else {
          setIsFallbackMode(true)
        }
        return
      }
      setAuthError('Bağlantı hatası: Profil doğrulanamadı.')
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true

    withNetworkTimeout(client.auth.getSession(), 5000)
      .then(async ({ data: { session: initialSession }, error: sessionErr }) => {
        if (!active) return
        if (sessionErr && isSupabaseUnreachableError(sessionErr)) {
          setIsFallbackMode(true)
          setLoading(false)
          return
        }

        setSession(initialSession)
        const currentUser = initialSession?.user ?? null
        setUser(currentUser)

        if (currentUser) {
          await fetchOrCreateProfile(currentUser)
        } else {
          setProfile(null)
          // Oturum yokken Supabase sunucusunun erişilebilir olup olmadığını hafif bir sorgu ile doğrula:
          // Sunucu yanıt veriyorsa (RLS boş dizi/null dönse bile) normal Google Giriş ekranı gösterilir;
          // yalnızca sunucuya hiç ulaşılamıyorsa (ağ hatası / zaman aşımı / bağlantı reddi) Önizleme Modu açılır.
          try {
            const ping = await withNetworkTimeout(
              client
                .from('announcements')
                .select('id')
                .eq('is_active', true)
                .limit(1)
                .maybeSingle(),
              4500
            )
            if (!active) return
            if (ping.error && isSupabaseUnreachableError(ping.error)) {
              setIsFallbackMode(true)
            } else {
              setIsFallbackMode(false)
            }
          } catch (pingErr) {
            if (!active) return
            if (isSupabaseUnreachableError(pingErr)) {
              setIsFallbackMode(true)
            }
          }
        }
        if (active) setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        if (isSupabaseUnreachableError(err)) {
          setIsFallbackMode(true)
        } else {
          setAuthError('Oturum durumu kontrol edilemedi.')
        }
        setLoading(false)
      })

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      const nextUser = nextSession?.user ?? null
      setUser(nextUser)
      if (!nextUser) {
        setProfile(null)
        setLoading(false)
        return
      }
      setIsFallbackMode(false)
      void fetchOrCreateProfile(nextUser).finally(() => {
        if (active) setLoading(false)
      })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [fetchOrCreateProfile])

  // Kullanıcının kendi profil durumu ('active' / 'restricted' / 'disabled' / 'admin') değiştiğinde anında uygula
  useEffect(() => {
    const client = supabase
    if (!client || !user || isFallbackMode) return

    const channel = client
      .channel(`self-profile-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as Profile
          if (updated.status === 'disabled') {
            clearUserPortalCache(user.id)
          }
          setProfile(updated)
        }
      )
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [user, isFallbackMode])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return
    setAuthError(null)
    const redirectTo = new URL(
      import.meta.env.BASE_URL,
      window.location.origin
    ).toString()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })
    if (error) {
      setAuthError('Google ile giriş başlatılamadı. Lütfen tekrar deneyin.')
    }
  }, [])

  const completeOnboarding = useCallback(
    async (payload: OnboardingPayload): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !user) {
        return { ok: false, error: 'Oturum bulunamadı. Lütfen yeniden giriş yapın.' }
      }

      const parsed = onboardingSchema.safeParse(payload)
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0]?.message ?? 'Lütfen bilgileri kontrol edin.'
        return { ok: false, error: firstIssue }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          first_name: parsed.data.first_name,
          last_name: parsed.data.last_name,
          school_number: parsed.data.school_number,
        })
        .eq('id', user.id)
        .select('*')
        .single()

      if (error) {
        if (error.code === '23505' || error.message.toLowerCase().includes('school_number')) {
          return {
            ok: false,
            error:
              'Bu okul numarası başka bir öğrenci hesabı tarafından zaten kaydedilmiş. Numaranızı kontrol edin veya sınıf yöneticisine başvurun.',
          }
        }
        return {
          ok: false,
          error: error.message || 'Profil kaydedilirken bir hata oluştu.',
        }
      }

      setProfile(data as Profile)
      return { ok: true }
    },
    [user]
  )

  const refreshProfile = useCallback(async () => {
    if (user && !isFallbackMode) {
      await fetchOrCreateProfile(user)
    }
  }, [user, isFallbackMode, fetchOrCreateProfile])

  const signOut = useCallback(async () => {
    clearUserPortalCache(user?.id)
    setProfile(null)
    setSession(null)
    setUser(null)
    if (supabase && !isFallbackMode) {
      await supabase.auth.signOut()
    }
  }, [user, isFallbackMode])

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      isFallbackMode,
      session,
      user,
      profile,
      loading,
      authError,
      activateFallbackMode,
      signInWithGoogle,
      completeOnboarding,
      refreshProfile,
      signOut,
    }),
    [
      isFallbackMode,
      session,
      user,
      profile,
      loading,
      authError,
      activateFallbackMode,
      signInWithGoogle,
      completeOnboarding,
      refreshProfile,
      signOut,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
