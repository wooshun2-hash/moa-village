import { bindings, defineConfig, exports } from 'cf/config'
import * as entrypoint from './worker.js' with { type: 'cf-worker' }
export default defineConfig({
  worker: {
    name: 'moa-village',
    compatibilityDate: '2026-06-01',
    entrypoint,
    domains: ['village.chubbyedu.com'],
    // Classes that began at the first address keep their houses and seats there.
    workersDev: true,
    // The Worker answers for the pages, to tell a student's link apart (worker.js).
    assets: { runWorkerFirst: ['/', '/en', '/en/'] },
    env: {
      ASSETS: bindings.assets(),
      // Tells who is signed in to ChubbyEdu.
      CHUBBY_AUTH: bindings.worker({ worker: 'chubbyedu-accounts', exportName: 'AuthService' }),
    },
    exports: {
      Village: exports.durableObject({ storage: 'sqlite' }),
      Teacher: exports.durableObject({ storage: 'sqlite' }),
    },
  },
})
