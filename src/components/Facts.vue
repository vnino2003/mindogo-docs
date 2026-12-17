<script setup>
defineProps({ rows: { type: Array, required: true } })
</script>

<template>
  <dl class="facts">
    <template v-for="[k, v] in rows" :key="k">
      <dt>{{ k }}</dt>
      <dd>{{ v }}</dd>
    </template>
  </dl>
</template>
