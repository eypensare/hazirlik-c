import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '../types/portal'

export interface OnboardingPayload {
  first_name: string
  last_name: string
  school_number: string
}

export interface AuthContextValue {
  isConfigured: boolean
  isFallbackMode: boolean
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  authError: string | null
  activateFallbackMode: () => void
  signInWithGoogle: () => Promise<void>
  completeOnboarding: (payload: OnboardingPayload) => Promise<{ ok: boolean; error?: string }>
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir.')
  }
  return ctx
}
