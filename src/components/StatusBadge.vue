<script setup>
// Small status label. `status` is a key of data/status.js; `short` shows the one-word form.
import { computed } from 'vue'
import { statuses } from '../data/status.js'
const props = defineProps({ status: { type: String, required: true }, short: Boolean })
const s = computed(() => statuses[props.status])
</script>

<template>
  <span v-if="s" class="badge" :class="'b-' + status" :title="short ? s.label : s.text"><i aria-hidden="true" />{{ short ? s.short : s.label }}</span>
</template>
