<script setup lang="ts">
import type { ODataTableVariantCollection } from '@ui5-vue/components/ui5ODataTableVariants'
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { useStorage } from '@vueuse/core'

const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})
const metadata = { version: 4, model, path: '/Kategorien', term: 'PresentationVariant', qualifier: 'Alphabetical' } as const
const variants = useStorage<ODataTableVariantCollection>('ui5-storybook-planning-views', {
  items: [{
    key: 'top-level',
    name: 'Top-level categories',
    state: {
      filters: { Tiefe: '0' },
      sorters: [{ path: 'Bezeichnung', descending: true }],
      columns: [{ key: 'Bezeichnung', visible: true }, { key: 'KategorieId', visible: false }],
    },
  }],
})
</script>

<template>
  <div style="height: calc(100vh - 2rem); min-height: 30rem;">
    <Ui5FioriListReport
      v-model:variants="variants"
      title="Kategorien"
      live-mode
      :metadata="metadata"
      :model="model"
      :table="{ renderer: 'responsive', rowKey: 'KategorieId', pageSize: 8 }"
    />
  </div>
</template>
