<script setup>
/**
 * The guide. One drawing used by the loader, the floating companion and the
 * assistant dialog. Parts are separated so behaviour can move them:
 *   .mascot-body   tilt, squash and bob
 *   .mascot-face   gaze (translate)
 *   .mascot-eyes   blink and sleep (scaleY)
 *   .mascot-antenna and .mascot-think   inspecting and thinking
 * Moods are set with data-mood on any ancestor (styles in guide.css).
 */
defineProps({ compact: { type: Boolean, default: false } })
</script>

<template>
  <svg class="guide-mascot" :class="{ 'guide-mascot--compact': compact }" viewBox="0 0 68 54" aria-hidden="true" focusable="false">
    <g class="mascot-body">
      <path class="mascot-shell mascot-ears" d="M14 23h-2a4 4 0 0 0-4 4v7a4 4 0 0 0 4 4h2m40-15h2a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-2" />
      <rect class="mascot-shell" x="14" y="16" width="40" height="29" rx="11" />
      <path class="mascot-detail mascot-legs" d="M25 45v4m18-4v4" />
      <path class="mascot-detail mascot-antenna" d="M29 10h10" />
      <g class="mascot-think"><circle cx="34" cy="4.5" r="1.8" /></g>
      <g class="mascot-face">
        <path class="mascot-eyes" d="M25 27v3m18-3v3" />
        <path class="mascot-eyes-happy" d="M22.5 29.5l2.5-2.5 2.5 2.5m13 0l2.5-2.5 2.5 2.5" />
        <path class="mascot-detail mascot-mouth" d="M31 34a4 4 0 0 0 6 0" />
      </g>
    </g>
  </svg>
</template>
