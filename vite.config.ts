import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://i.ibb.co https://*.googleusercontent.com https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://accounts.google.com",
  "frame-src 'self' https://*.supabase.co https://drive.google.com https://docs.google.com https://onedrive.live.com https:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self' https://*.supabase.co https://accounts.google.com",
  "object-src 'none'",
].join('; ')

const DEV_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://i.ibb.co https://*.googleusercontent.com https://*.supabase.co",
  "connect-src 'self' ws: wss: http: https://*.supabase.co wss://*.supabase.co https://accounts.google.com",
  "frame-src 'self' https://*.supabase.co https://drive.google.com https://docs.google.com https://onedrive.live.com https:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ')

function cspAndSpaPagesPlugin(): Plugin {
  let isBuild = false
  let outDir = 'dist'

  return {
    name: 'mhc-csp-and-ghpages',
    configResolved(config) {
      isBuild = config.command === 'build'
      outDir = config.build.outDir
    },
    transformIndexHtml(html) {
      const policy = isBuild ? PROD_CSP : DEV_CSP
      return html.replace('__CSP_CONTENT__', policy)
    },
    closeBundle() {
      if (!isBuild) return
      const resolvedOut = resolve(outDir)
      const indexFile = resolve(resolvedOut, 'index.html')
      if (existsSync(indexFile)) {
        // GitHub Pages SPA yönlendirmesi: satır içi script gerektirmeden CSP uyumlu 404.html kopyası
        copyFileSync(indexFile, resolve(resolvedOut, '404.html'))
        writeFileSync(resolve(resolvedOut, '.nojekyll'), '')
      }
    },
  }
}

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}

export default defineConfig(({ command }) => {
  const base =
    process.env.VITE_BASE_PATH || (command === 'build' ? '/hazirlik-c/' : '/')

  return {
    base,
    plugins: [react(), tailwindcss(), cspAndSpaPagesPlugin()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-supabase',
                test: /node_modules[\\/]@supabase/,
              },
              {
                name: 'vendor-ui',
                test: /node_modules[\\/](lucide-react|zod)/,
              },
            ],
          },
        },
      },
    },
    server: {
      headers: securityHeaders,
    },
    preview: {
      headers: securityHeaders,
    },
    test: {
      environment: 'jsdom',
      globals: true,
    },
  }
})
