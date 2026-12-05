<script setup lang="ts">
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import { createODataV4Model } from '@ui5-vue/odata/v4'

const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})
const metadata = { version: 4, model, path: '/Kategorien' } as const
const table = { renderer: 'responsive', title: 'Categories', rowKey: 'KategorieId', pageSize: 20 } as const
</script>

<template>
  <div class="planning-list-report">
    <Ui5FioriListReport title="Category planning" :metadata="metadata" :model="model" :table="table" />
  </div>
</template>

<style scoped>
.planning-list-report {
  block-size: calc(100vh - 2rem);
  min-block-size: 30rem;
}
</style>
