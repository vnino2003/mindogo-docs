<script setup>
// h2 with a stable id: picked up by the in-page table of contents and deep links (#/page/id).
import { href, route } from '../router.js'
defineProps({ id: { type: String, required: true } })
</script>

<template>
  <h2 :id="id">
    <slot />
    <a class="anchor" :href="href(route.page, id)" aria-label="Link to this section">#</a>
  </h2>
</template>
