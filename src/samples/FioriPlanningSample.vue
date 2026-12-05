<script setup lang="ts">
import type { Ui5FioriColumn, Ui5FioriColumnLayout, Ui5FioriObjectSectionTransform } from '@ui5-vue/components/ui5FioriFloorplans'
import type { ODataContext } from '@ui5-vue/odata/model'
import Ui5Button from '@ui5-vue/components/Ui5Button.vue'
import Ui5FioriAnalyticalListPage from '@ui5-vue/components/Ui5FioriAnalyticalListPage.vue'
import Ui5FioriFlexibleLayout from '@ui5-vue/components/Ui5FioriFlexibleLayout.vue'
import Ui5FioriListReport from '@ui5-vue/components/Ui5FioriListReport.vue'
import Ui5FioriObjectPage from '@ui5-vue/components/Ui5FioriObjectPage.vue'
import Ui5FioriOverviewPage from '@ui5-vue/components/Ui5FioriOverviewPage.vue'
import Ui5FioriWorklist from '@ui5-vue/components/Ui5FioriWorklist.vue'
import Ui5MessageStrip from '@ui5-vue/components/Ui5MessageStrip.vue'
import Ui5Text from '@ui5-vue/components/Ui5Text.vue'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { computed, ref, shallowRef } from 'vue'

const props = withDefaults(defineProps<{ floorplan?: 'list' | 'analytical' | 'overview' | 'worklist' | 'extended-object', liveMode?: boolean }>(), { floorplan: 'list' })
const model = createODataV4Model({
  serviceUrl: '/__sap_odata/v4/planning/',
})
const metadata = { version: 4, model, path: '/Kategorien' } as const
const table = {
  renderer: 'responsive',
  rowKey: 'KategorieId',
  navigationProperty: 'Bezeichnung',
  responsiveOptions: { contextualWidth: 'Auto' },
  columnOverrides: { Bezeichnung: { responsive: { importance: 'High' } } },
  pageSize: 10,
  listParameters: { $expand: '_Parent' },
} as const
const selected = shallowRef<ODataContext>()
const layout = ref<Ui5FioriColumnLayout>('OneColumn')
const focused = ref<Ui5FioriColumn>()
const error = ref('')
const objectMetadata = computed(() => ({ ...metadata, context: selected.value }))
const views = [{ key: 'all', title: 'All' }, { key: 'roots', title: 'Top-level categories', filter: 'Tiefe eq 0' }]
const cards = [
  { key: 'categories', title: 'Kategorien', table: { ...table, navigationProperty: undefined, model, metadata, pageSize: 5 } },
  { key: 'lines', title: 'Aktionszeilen', table: { renderer: 'responsive' as const, model, metadata: { ...metadata, path: '/Aktionszeilen' }, rowKey: 'ZeileId', responsiveOptions: table.responsiveOptions, pageSize: 5 } },
]

const extendSections: Ui5FioriObjectSectionTransform = (sections, { area }) => {
  if (area === 'header')
    return sections
  return [
    ...sections.map(section => section.key === 'General'
      ? {
          ...section,
          subSections: section.subSections?.map(subSection => subSection.key === 'Identification'
            ? { ...subSection, form: { overrides: { Bezeichnung: { label: 'Category name' } } } }
            : subSection),
        }
      : section),
    { key: 'Binding', title: 'Service record' },
  ]
}

function open(context: ODataContext) {
  selected.value = context
  layout.value = 'TwoColumnsMidExpanded'
  focused.value = 'mid'
}

function back() {
  selected.value = undefined
  layout.value = 'OneColumn'
  focused.value = 'begin'
}
</script>

<template>
  <div class="ui5-fiori-planning-sample">
    <Ui5MessageStrip v-if="error" :text="error" type="Error" show-icon />
    <Ui5FioriOverviewPage v-if="props.floorplan === 'overview'" title="Planning overview" :cards="cards" />
    <Ui5FioriFlexibleLayout v-else v-model:layout="layout" v-model:column="focused">
      <template #begin>
        <Ui5FioriAnalyticalListPage
          v-if="props.floorplan === 'analytical'"
          title="Category analysis"
          :metadata="metadata"
          :model="model"
          :table="table"
          @open="open"
          @error="error = String($event)"
        />
        <Ui5FioriWorklist
          v-else-if="props.floorplan === 'worklist'"
          title="Category worklist"
          :metadata="metadata"
          :model="model"
          :table="table"
          :views="views"
          @open="open"
          @error="error = String($event)"
        />
        <Ui5FioriListReport
          v-else
          title="Kategorien"
          :live-mode="props.liveMode"
          :metadata="metadata"
          :model="model"
          :table="table"
          @open="open"
          @error="error = String($event)"
        />
      </template>
      <template #mid>
        <Ui5FioriObjectPage
          v-if="selected"
          section-navigation="anchors"
          :anchor-layout-options="{ enableLazyLoading: true }"
          :metadata="objectMetadata"
          :context="selected"
          :model="model"
          :transform-sections="props.floorplan === 'extended-object' ? extendSections : undefined"
          @error="error = String($event)"
        >
          <template #actions>
            <Ui5Button text="Close details" type="Transparent" @press="back" />
          </template>
          <template #section-Binding="{ context }">
            <Ui5Text :text="context?.getPath()" />
          </template>
        </Ui5FioriObjectPage>
      </template>
    </Ui5FioriFlexibleLayout>
  </div>
</template>

<style scoped>
.ui5-fiori-planning-sample {
  height: calc(100vh - 2rem);
  min-height: 30rem;
}
</style>
