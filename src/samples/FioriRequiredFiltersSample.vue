<script setup lang="ts">
import type { ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ liveMode?: boolean, term?: ODataControlMetadataRequest['term'], qualifier?: string }>(), { term: 'LineItem', qualifier: '' })

const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})
const metadata = computed(() => ({ version: 4, model, path: '/CategoriesByLevel', term: props.term, qualifier: props.qualifier }) as const)
</script>

<template>
  <div class="ui5-fiori-required-filters-sample">
    <Ui5FioriListReport
      title="Categories by level"
      :model="model"
      :metadata="metadata"
      :live-mode="liveMode"
      :table="{ renderer: 'responsive', rowKey: 'KategorieId' }"
    />
  </div>
</template>

<style scoped>
.ui5-fiori-required-filters-sample {
  height: 36rem;
}
</style>
