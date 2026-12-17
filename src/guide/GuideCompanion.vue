<script setup>
/**
 * The floating companion. Behaviour: ./companion.js. Opening it turns it into
 * the assistant dialog (GuideDialog.vue). The tour is loaded after it starts,
 * so it never delays the first paint.
 */
import { onMounted, ref } from 'vue'
import GuideMascot from './GuideMascot.vue'
import { startCompanion } from './companion.js'

const el = ref(null)
onMounted(() => {
  const controller = startCompanion(el.value)
  if (controller) void import('./tour.js').then(({ startTour }) => startTour(controller))
})
</script>

<template>
  <button ref="el" class="guide-companion" type="button" aria-haspopup="dialog" data-guide-open data-tour="assistant" data-mood="idle" hidden>
    <GuideMascot compact />
    <span class="sr-only">MindoGo docs assistant</span>
    <span class="guide-whisper" hidden></span>
  </button>
</template>
