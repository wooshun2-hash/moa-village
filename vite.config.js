import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { serveRooms } from './local.js'
export default defineConfig(({ command, isPreview }) => ({
  plugins:
    command === 'build' || isPreview
      ? [cloudflare()]
      : [{ name: 'local-rooms', configureServer: serveRooms }],
  server: {
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/.rooms/**', '**/*.sqlite*', '**/*.{crt,pem}'] },
    allowedHosts: process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [],
  },
}))
