import { createApp } from 'vue'
import App from './App.vue'
import { store } from './store.js'
import './styles/main.css'
import './guide/guide.css'

const app = createApp(App)

// v-reveal: fade content in once it scrolls into view (skipped with reduced motion).
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
  }), { rootMargin: '0px 0px -8% 0px' })
  : null
app.directive('reveal', {
  mounted(el) {
    if (!io || store.reducedMotion) el.classList.add('in')
    else io.observe(el)
  },
  unmounted(el) { io?.unobserve(el) },
})

app.mount('#app')
