<script setup>
/**
 * The guided tour's visual layer: a spotlight and the companion's tour bubble.
 * The tour is led by the companion (no second mascot); behaviour is in
 * ./tour.js and the steps in src/data/guide.js.
 *
 * The page stays fully usable during the tour: the spotlight is visual only
 * (pointer-events: none) and the bubble is a non-modal dialog.
 */
</script>

<template>
  <div class="tour" data-tour-layer hidden>
    <div class="tour__spot" aria-hidden="true"></div>
    <div class="tour__bubble" role="dialog" aria-modal="false" aria-label="Docs tour" tabindex="-1">
      <button class="tour__close" type="button" aria-label="End tour" data-tour-close>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>
      </button>
      <p class="tour__text" data-tour-text aria-live="polite"></p>
      <div class="tour__actions">
        <span class="tour__count" data-tour-count></span>
        <button type="button" class="tour__btn tour__btn--quiet" data-tour-back>Back</button>
        <button type="button" class="tour__btn tour__btn--quiet" data-tour-alt hidden></button>
        <button type="button" class="tour__btn" data-tour-next>Next</button>
      </div>
    </div>
  </div>
</template>
