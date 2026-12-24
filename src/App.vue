<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { route, href } from './router.js'
import { store } from './store.js'
import { navGroups, pages, pageById, groupById, sheetOf, sheetCount } from './data/pages.js'
import { project } from './data/project.js'
import Icon from './components/Icon.vue'
import SearchDialog from './components/SearchDialog.vue'
import StatusBadge from './components/StatusBadge.vue'
import GuideBoot from './guide/GuideBoot.vue'
import GuideTour from './guide/GuideTour.vue'
import GuideCompanion from './guide/GuideCompanion.vue'
import GuideDialog from './guide/GuideDialog.vue'

import OverviewPage from './pages/OverviewPage.vue'
import SystemPage from './pages/SystemPage.vue'
import TechStackPage from './pages/TechStackPage.vue'
import AdaptationPage from './pages/AdaptationPage.vue'
import ExplorerPage from './pages/ExplorerPage.vue'
import SimulatorPage from './pages/SimulatorPage.vue'
import ComparePage from './pages/ComparePage.vue'
import SpecsPage from './pages/SpecsPage.vue'
import ArchitecturePage from './pages/ArchitecturePage.vue'
import ComponentsPage from './pages/ComponentsPage.vue'
import PcbPage from './pages/PcbPage.vue'
import PowerPage from './pages/PowerPage.vue'
import EnclosurePage from './pages/EnclosurePage.vue'
import FirmwarePage from './pages/FirmwarePage.vue'
import WorkflowPage from './pages/WorkflowPage.vue'
import CommunicationPage from './pages/CommunicationPage.vue'
import SecurityPage from './pages/SecurityPage.vue'
import InstallationPage from './pages/InstallationPage.vue'
import TroubleshootingPage from './pages/TroubleshootingPage.vue'
import LimitationsPage from './pages/LimitationsPage.vue'

const views = {
  overview: OverviewPage, system: SystemPage, techstack: TechStackPage, adaptation: AdaptationPage, explorer: ExplorerPage, simulator: SimulatorPage, compare: ComparePage, specs: SpecsPage, architecture: ArchitecturePage,
  components: ComponentsPage, pcb: PcbPage, power: PowerPage, enclosure: EnclosurePage, firmware: FirmwarePage,
  workflow: WorkflowPage, communication: CommunicationPage, security: SecurityPage, installation: InstallationPage,
  troubleshooting: TroubleshootingPage, limitations: LimitationsPage,
}

const page = computed(() => pageById[route.page])
const index = computed(() => pages.findIndex(p => p.id === route.page))
const prev = computed(() => pages[index.value - 1])
const next = computed(() => pages[index.value + 1])
const isHome = computed(() => route.page === 'overview')
const groupPages = g => pages.filter(p => p.group === g)
const groupNo = id => String(navGroups.findIndex(g => g.id === id) + 1).padStart(2, '0')
const pageIndex = id => pages.findIndex(p => p.id === id)

// ── table of contents from the page's h2[id] ──
const pageEl = ref(null)
const toc = ref([])
const activeId = ref('')
let spy = null
function buildToc() {
  spy?.disconnect()
  const hs = [...(pageEl.value?.querySelectorAll('h2[id]') || [])]
  toc.value = hs.map(h => ({ id: h.id, text: h.textContent.replace(/#\s*$/, '').trim() }))
  activeId.value = toc.value[0]?.id || ''
  spy = new IntersectionObserver(entries => {
    const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
    if (vis[0]) activeId.value = vis[0].target.id
  }, { rootMargin: '-72px 0px -70% 0px' })
  hs.forEach(h => spy.observe(h))
}

function scrollToAnchor(smooth) {
  const el = route.anchor && document.getElementById(route.anchor)
  if (el) el.scrollIntoView({ behavior: smooth && !store.reducedMotion ? 'smooth' : 'auto', block: 'start' })
  else window.scrollTo(0, 0)
}

const pageKey = ref(0)
watch(() => route.page, async () => {
  store.navOpen = false
  pageKey.value++
  document.title = `${page.value.short} · MindoGo docs`
  await nextTick()
  buildToc()
  scrollToAnchor(false)
  // async components (3D viewer) can shift layout; re-apply the anchor once they settle
  if (route.anchor) setTimeout(() => scrollToAnchor(false), 400)
})
watch(() => route.anchor, async () => { await nextTick(); scrollToAnchor(true) })

function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); store.searchOpen = !store.searchOpen }
  else if (e.key === '/' && !store.searchOpen && !/input|textarea|select/i.test(document.activeElement?.tagName)) { e.preventDefault(); store.searchOpen = true }
  else if (e.key === 'Escape' && store.navOpen) store.navOpen = false
}
onMounted(async () => {
  document.title = `${page.value.short} · MindoGo docs`
  window.addEventListener('keydown', onKey)
  await nextTick()
  buildToc()
  if (route.anchor) setTimeout(() => scrollToAnchor(false), 300)
})
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey); spy?.disconnect() })

function scrollTop() { window.scrollTo({ top: 0, behavior: store.reducedMotion ? 'auto' : 'smooth' }); pageEl.value?.focus({ preventScroll: true }) }
const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
</script>

<template>
  <a class="skip-link" href="#content" @click.prevent="pageEl?.focus()">Skip to content</a>
  <header class="topbar">
    <button class="icon-btn menu-btn" data-tour="menu" :aria-expanded="store.navOpen" aria-controls="sidebar" aria-label="Open navigation" @click="store.navOpen = !store.navOpen">
      <Icon :name="store.navOpen ? 'close' : 'menu'" />
    </button>
    <a class="brand" :href="href('overview')" aria-label="MindoGo technical docs, home">
      <img class="brand-mark" src="mindogo-mark.svg" width="34" height="34" alt="" />
      <span class="brand-name">{{ project.name }}</span>
      <small>technical docs</small>
    </a>
    <span class="topbar-spacer" />
    <button class="search-trigger" data-tour="search" aria-label="Search documentation" @click="store.searchOpen = true">
      <Icon name="search" style="width:15px;height:15px" /><span class="label">Search the docs…</span><kbd>{{ isMac ? '⌘' : 'Ctrl' }} K</kbd>
    </button>
    <button class="icon-btn" data-tour="theme" :aria-label="store.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'" :title="store.theme === 'dark' ? 'Light theme' : 'Dark theme'" @click="store.theme = store.theme === 'dark' ? 'light' : 'dark'">
      <Icon :name="store.theme === 'dark' ? 'sun' : 'moon'" />
    </button>
  </header>

  <div class="shell">
    <nav id="sidebar" class="sidebar" data-tour="nav" :class="{ open: store.navOpen }" aria-label="Documentation">
      <div v-for="g in navGroups" :key="g.id" class="nav-group">
        <div class="nav-label">{{ g.label }}</div>
        <div class="nav-stops">
          <a
            v-for="p in groupPages(g.id)" :key="p.id" class="nav-link"
            :class="{ active: route.page === p.id, passed: pageIndex(p.id) < index }"
            :href="href(p.id)" :aria-current="route.page === p.id ? 'page' : null"
          >{{ p.short }}</a>
        </div>
      </div>
    </nav>
    <div class="scrim" :class="{ open: store.navOpen }" @click="store.navOpen = false" />

    <main class="main" :class="{ wide: page.wide, home: isHome }">
      <article id="content" ref="pageEl" :key="pageKey" class="page enter" tabindex="-1">
        <header v-if="!isHome" class="page-head">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a :href="href('overview')">Docs</a><span aria-hidden="true">/</span>
            <span>{{ groupById[page.group].label }}</span><span aria-hidden="true">/</span>
            <span aria-current="page" style="color:var(--text-2)">{{ page.short }}</span>
            <span class="sheet" :title="'Page ' + (index + 1) + ' of ' + pages.length">Sheet {{ sheetOf(page.id) }} / {{ sheetCount }}</span>
          </nav>
          <h1 class="page-title">{{ page.title }}</h1>
          <p class="page-lead">{{ page.lead }}</p>
          <div v-if="page.status" class="page-meta">
            <StatusBadge v-for="s in page.status" :key="s" :status="s" />
            <span class="basis">{{ page.basis }}</span>
          </div>
        </header>
        <component :is="views[route.page]" />
        <nav class="pager" aria-label="Previous and next page">
          <a v-if="prev" :href="href(prev.id)" class="prev"><small>← Previous · {{ sheetOf(prev.id) }}</small>{{ prev.short }}</a>
          <a v-if="next" :href="href(next.id)" class="next"><small>Next · {{ sheetOf(next.id) }} →</small>{{ next.short }}</a>
        </nav>
      </article>
      <aside v-if="!page.wide && !isHome && toc.length > 1" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="t in toc" :key="t.id" :href="href(route.page, t.id)" :class="{ active: activeId === t.id }">{{ t.text }}</a>
        <div class="toc-foot">
          <a href="#" @click.prevent="scrollTop">↑ Back to top</a>
          <a :href="href('overview', 'status')">How to read status marks</a>
          <a href="#" data-tour-start @click.prevent>Take the tour</a>
        </div>
      </aside>
    </main>
  </div>
  <SearchDialog />
  <GuideBoot />
  <GuideTour />
  <GuideCompanion />
  <GuideDialog />
</template>
