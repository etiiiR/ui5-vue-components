<script setup lang="ts">
defineProps<{ metric: string }>()
</script>

<template>
  <table class="microchart-sample">
    <thead>
      <tr>
        <th scope="col">
          Metric
        </th>
        <th scope="col">
          Chart
        </th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">
          {{ metric }}
        </th>
        <td><slot /></td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.microchart-sample {
  inline-size: min(100%, 25rem);
  border-collapse: collapse;
  table-layout: fixed;
  text-align: start;
  font-size: 0.875rem;
}
.microchart-sample th,
.microchart-sample td {
  padding: 0.35rem 0.6rem;
  border-block-end: 1px solid var(--sapList_BorderColor, #dce3e9);
  text-align: start;
}
.microchart-sample th:first-child {
  inline-size: 30%;
  overflow-wrap: anywhere;
}
.microchart-sample thead th {
  background: var(--sapList_HeaderBackground, #f2f5f8);
}
</style>
