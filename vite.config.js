import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { serveRooms } from './local.js'
import { speakEnglish } from './english.build.js'
export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    speakEnglish(),
    command === 'build' || isPreview
      ? cloudflare()
      : { name: 'local-rooms', configureServer: serveRooms },
  ],
  environments: {
    client: {
      build: {
        rolldownOptions: {
          input: ['index.html', 'en/index.html'],
        },
      },
    },
  },
  server: {
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/.rooms/**', '**/*.sqlite*', '**/*.{crt,pem}'] },
    allowedHosts: process.env.CODEX_PREVIEW_HOST ? [process.env.CODEX_PREVIEW_HOST] : [],
  },
}))
