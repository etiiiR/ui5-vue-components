<script setup lang="ts">
import type { Ui5FioriObjectSectionTransform } from '@ui5-vue/components/ui5FioriFloorplans'
import type { ODataContext } from '@ui5-vue/odata/model'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5FioriAnalyticalListPage from '@ui5-vue/components/Ui5FioriAnalyticalListPage.vue'
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import Ui5FioriObjectPage from '@ui5-vue/components/Ui5FioriObjectPage.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import { shallowRef } from 'vue'
import { createODataV2InventoryFixture } from './odataV2InventoryFixture'
import { createODataV2SalesAnalyticalFixture } from './odataV2SalesAnalyticalFixture'

defineProps<{ analytical?: boolean }>()
const inventory = createODataV2InventoryFixture()
const sales = createODataV2SalesAnalyticalFixture()
const inventoryMetadata = { version: 2, model: inventory, path: '/Products' } as const
const salesMetadata = { version: 2, model: sales, path: '/Sales' } as const
const selected = shallowRef<ODataContext>()
const tag = shallowRef<string>()

const configureSections: Ui5FioriObjectSectionTransform = sections => sections.map(section => section.key === 'Tags'
  ? { ...section, table: { ...section.table, renderer: 'responsive', navigationProperty: 'Label' } }
  : section)

function close() {
  selected.value = undefined
  tag.value = undefined
}
</script>

<template>
  <div class="fiori-v2-sample">
    <Ui5FioriAnalyticalListPage v-if="analytical" title="Sales analysis" :model="sales" :metadata="salesMetadata" basic-search live-mode />
    <template v-else>
      <Ui5FioriListReport
        v-show="!selected"
        title="Inventory"
        :model="inventory"
        :metadata="inventoryMetadata"
        :table="{ renderer: 'responsive', navigationProperty: 'Name' }"
        live-mode
        @open="selected = $event"
      />
      <Ui5FioriObjectPage
        v-if="selected"
        :context="selected"
        :metadata="inventoryMetadata"
        :transform-sections="configureSections"
        @table-open="tag = $event.getProperty('Label')"
      >
        <template #actions>
          <Ui5Button text="Back to inventory" @press="close" />
        </template>
        <template #beforeSections>
          <Ui5MessageStrip v-if="tag" :text="`Selected tag: ${tag}`" type="Information" show-close-button @close="tag = undefined" />
        </template>
      </Ui5FioriObjectPage>
    </template>
  </div>
</template>

<style scoped>
.fiori-v2-sample {
  height: calc(100vh - 2rem);
  min-height: 28rem;
}
</style>
