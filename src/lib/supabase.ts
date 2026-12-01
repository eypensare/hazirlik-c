import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

function isValidSupabaseConfig(url: string, key: string): boolean {
  if (!url || !key) return false
  if (
    url.includes('PROJE_KIMLIGINIZ') ||
    key.includes('SUPABASE_PUBLIC_ANON_KEY')
  ) {
    return false
  }
  try {
    const parsed = new URL(url)
    const isLocal =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    return parsed.protocol === 'https:' || (isLocal && parsed.protocol === 'http:')
  } catch {
    return false
  }
}

export const isSupabaseConfigured = isValidSupabaseConfig(rawUrl, rawAnonKey)
export const supabaseProjectUrl = isSupabaseConfigured ? rawUrl.replace(/\/+$/, '') : ''

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseProjectUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'ytu_macka_hazirlik_c_auth',
      },
    })
  : null
