import { defineConfig } from 'vite'
import { staticPages } from './scripts/static-pages.js'

export default defineConfig({
  plugins: [staticPages()],
  appType: 'mpa',
  oxc: { jsx: { runtime: 'automatic' } },
  build: {
    manifest: 'assets.json',
    modulePreload: { polyfill: false },
    rolldownOptions: { input: 'src/client/main.js' },
  },
})
