import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
import { dialkit } from 'dialkit/vite'

export default defineConfig({
  plugins: [preact(), dialkit()],
  build: { rollupOptions: { input: ['index.html', 'lab.html', 'sidebar.html', 'search.html', 'signals.html', 'chips.html', 'week.html'] } },
})
