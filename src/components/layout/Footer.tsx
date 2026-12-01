import { SCHOOL_FULL_NAME } from '../../data/schedule'
import type { Profile } from '../../types/portal'

interface FooterProps {
  profile: Profile
}

export function Footer({ profile }: FooterProps) {
  return (
    <footer
      className="mt-8 border-t px-4 py-6 text-center text-xs"
      style={{
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
    >
      <div className="mx-auto max-w-7xl space-y-1">
        <p className="font-bold" style={{ color: 'var(--text-secondary)' }}>
          {SCHOOL_FULL_NAME} — Hazırlık C Sınıf Portalı
        </p>
        <p>
          Aktif Oturum: {profile.first_name} {profile.last_name} (#{profile.school_number}) •
          MIT Açık Kaynak Lisansı • Supabase RLS Korumalı
        </p>
      </div>
    </footer>
  )
}
