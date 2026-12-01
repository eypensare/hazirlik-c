import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { clearUserPortalCache } from '../lib/offlineCache'
import { onboardingSchema } from '../lib/validation'
import type { Profile } from '../types/portal'
import {
  AuthContext,
  type AuthContextValue,
  type OnboardingPayload,
} from './authContextDef'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(supabase))
  const [authError, setAuthError] = useState<string | null>(null)

  const fetchOrCreateProfile = useCallback(async (authUser: User) => {
    const client = supabase
    if (!client) return
    try {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle()

      if (error) {
        setAuthError('Profil bilgileri alınırken bir hata oluştu.')
        return
      }

      if (data) {
        const prof = data as Profile
        if (prof.status === 'disabled') {
          clearUserPortalCache(authUser.id)
        }
        setProfile(prof)
        setAuthError(null)
        return
      }

      // Trigger henüz çalışmadıysa güvenli başlangıç iskeleti oluştur
      const { data: inserted, error: insertError } = await client
        .from('profiles')
        .insert({
          id: authUser.id,
          email: authUser.email ?? 'ogrenci@ytumackamtal.local',
          role: 'student',
          status: 'active',
        })
        .select('*')
        .single()

      if (insertError) {
        setAuthError('İlk kullanıcı kaydı hazırlanamadı.')
        return
      }

      setProfile(inserted as Profile)
      setAuthError(null)
    } catch {
      setAuthError('Bağlantı hatası: Profil doğrulanamadı.')
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return

    let active = true

    client.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        if (!active) return
        setSession(initialSession)
        const currentUser = initialSession?.user ?? null
        setUser(currentUser)
        if (currentUser) {
          await fetchOrCreateProfile(currentUser)
        } else {
          setProfile(null)
        }
        if (active) setLoading(false)
      })
      .catch(() => {
        if (active) {
          setAuthError('Oturum durumu kontrol edilemedi.')
          setLoading(false)
        }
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
    if (!client || !user) return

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
  }, [user])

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
    if (user) {
      await fetchOrCreateProfile(user)
    }
  }, [user, fetchOrCreateProfile])

  const signOut = useCallback(async () => {
    clearUserPortalCache(user?.id)
    setProfile(null)
    setSession(null)
    setUser(null)
    if (supabase) {
      await supabase.auth.signOut()
    }
  }, [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      user,
      profile,
      loading,
      authError,
      signInWithGoogle,
      completeOnboarding,
      refreshProfile,
      signOut,
    }),
    [
      session,
      user,
      profile,
      loading,
      authError,
      signInWithGoogle,
      completeOnboarding,
      refreshProfile,
      signOut,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

