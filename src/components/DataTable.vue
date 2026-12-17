<script setup>
defineProps({
  head: { type: Array, required: true },
  rows: { type: Array, required: true },
  mono: { type: Number, default: -1 },
  caption: { type: String, default: '' },
})
</script>

<template>
  <div class="table-wrap">
    <table>
      <caption v-if="caption" class="sr-only">{{ caption }}</caption>
      <thead>
        <tr><th v-for="h in head" :key="h" scope="col">{{ h }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="(r, i) in rows" :key="i">
          <td v-for="(c, j) in r" :key="j" :class="{ mono: j === mono }">{{ c }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
