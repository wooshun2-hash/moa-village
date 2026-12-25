import { defineConfig, exports } from 'cf/config'
import * as entrypoint from './worker.js' with { type: 'cf-worker' }
export default defineConfig({
  worker: {
    name: 'moa-village',
    compatibilityDate: '2026-06-01',
    entrypoint,
    domains: ['village.chubbyedu.com'],
    // Classes that began at the first address keep their houses and seats there.
    workersDev: true,
    exports: { Village: exports.durableObject({ storage: 'sqlite' }) },
  },
})
