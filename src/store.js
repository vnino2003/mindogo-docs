// Shared UI state: theme, search dialog, and the component selected in the 3D explorer / docs.
import { reactive, watch } from 'vue'

const saved = localStorage.getItem('mindogo-docs-theme')
const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches

export const store = reactive({
  theme: saved || (prefersDark ? 'dark' : 'light'),
  searchOpen: false,
  navOpen: false,
  selectedPart: null, // part id from data/parts3d.js
  reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
})

watch(() => store.theme, t => {
  document.documentElement.dataset.theme = t
  localStorage.setItem('mindogo-docs-theme', t)
}, { immediate: true })
