import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * The guide's server routes (/api/hello, /api/ask) on the dev and preview
 * servers. ANTHROPIC_API_KEY is read here, on the server, from .env or the
 * environment; it is never prefixed with VITE_, so it never reaches the browser.
 * Without it the assistant answers from the docs' built-in answers.
 */
function guideServer(env) {
  const options = { apiKey: env.ANTHROPIC_API_KEY || '', model: env.AI_MODEL || 'claude-haiku-5-5' }
  const attach = async (server) => {
    const { guideApi } = await import('./server/api.js')
    server.middlewares.use(guideApi(options))
  }
  return { name: 'mindogo-guide-api', configureServer: attach, configurePreviewServer: attach }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // Relative asset paths: the built site works from any folder, such as GitHub Pages' /mindogo-docs/.
    base: './',
    // Template image paths such as img/x.webp point at public/ files as they are, not at modules to bundle.
    plugins: [vue({ template: { transformAssetUrls: false } }), guideServer(env)],
    build: {
      // three.js lives in the lazily loaded 3D viewer chunk (~540 kB, ~140 kB gzip); docs pages never wait for it.
      chunkSizeWarningLimit: 600,
    },
  }
})
