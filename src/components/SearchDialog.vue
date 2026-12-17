<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { store } from '../store.js'
import { search } from '../data/search.js'
import { pageById } from '../data/pages.js'
import { go, href } from '../router.js'
import Icon from './Icon.vue'

const q = ref('')
const active = ref(0)
const input = ref(null)
const results = computed(() => search(q.value))

watch(() => store.searchOpen, async open => {
  if (open) { q.value = ''; active.value = 0; await nextTick(); input.value?.focus() }
})
watch(q, () => { active.value = 0 })

function close() { store.searchOpen = false }
function choose(r) { close(); go(r.page, r.anchor) }
function onKey(e) {
  if (e.key === 'Escape') close()
  else if (e.key === 'ArrowDown') { e.preventDefault(); active.value = Math.min(active.value + 1, results.value.length - 1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0) }
  else if (e.key === 'Enter' && results.value[active.value]) choose(results.value[active.value])
}
</script>

<template>
  <div v-if="store.searchOpen" class="dialog-backdrop" @mousedown.self="close">
    <div class="dialog" role="dialog" aria-modal="true" aria-label="Search the documentation" @keydown="onKey">
      <div class="dialog-input">
        <Icon name="search" style="width:18px;height:18px;color:var(--text-3)" />
        <input ref="input" v-model="q" type="search" placeholder="Search components, specs, security, lights…" aria-label="Search" aria-controls="search-results" />
        <button class="icon-btn" aria-label="Close search" @click="close"><Icon name="close" /></button>
      </div>
      <ul v-if="results.length" id="search-results" class="dialog-results" role="listbox">
        <li v-for="(r, i) in results" :key="i" role="option" :aria-selected="i === active">
          <a :href="href(r.page, r.anchor)" :class="{ active: i === active }" @click.prevent="choose(r)" @mousemove="active = i">
            <span>{{ r.title }}</span>
            <span class="kind">{{ r.kind }}</span>
            <small>{{ pageById[r.page].short }} · {{ r.text }}</small>
          </a>
        </li>
      </ul>
      <div v-else class="dialog-empty">{{ q ? 'No matches.' : 'Type to search every page, component and specification.' }}</div>
      <div class="dialog-foot"><span>↑↓ to move</span><span>↵ to open</span><span>esc to close</span></div>
    </div>
  </div>
</template>
