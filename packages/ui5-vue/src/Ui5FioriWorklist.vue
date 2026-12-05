<script setup lang="ts">
import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5FioriListReportProps, Ui5FioriWorklistView } from './ui5FioriFloorplans'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import { computed } from 'vue'
import Ui5FioriListReport from './Ui5FioriListReport.vue'
import Ui5IconTabBar from './Ui5IconTabBar.vue'

const props = withDefaults(defineProps<Omit<Ui5FioriListReportProps, 'showFilters'> & {
  views?: readonly Ui5FioriWorklistView[]
}>(), { showResults: true, variantManagement: undefined })
const emit = defineEmits<{ open: [context: ODataContext], error: [error: unknown] }>()
const variants = defineModel<ODataTableVariantCollection>('variants')
const selection = defineModel<string>('view', { default: '' })
const active = computed(() => props.views?.find(view => view.key === selection.value) ?? props.views?.[0])
const tabs = computed(() => props.views?.map(view => ({ key: view.key, text: view.title })) ?? [])
const report = computed<Ui5FioriListReportProps>(() => {
  const { title, subtitle, metadata, model, overrides, pageOptions, table, showResults, variantManagement, createDraft } = props
  const filter = table?.listParameters?.$filter ?? table?.listParameters?.filter
  return {
    title,
    subtitle,
    metadata,
    model,
    overrides,
    pageOptions,
    variantManagement,
    createDraft,
    showFilters: false,
    showResults,
    table: {
      ...table,
      listParameters: {
        ...table?.listParameters,
        $filter: [filter, active.value?.filter].filter(Boolean).map(item => `(${item})`).join(' and ') || undefined,
      },
    },
  }
})
</script>

<template>
  <Ui5FioriListReport v-model:variants="variants" v-bind="report" @open="emit('open', $event)" @error="emit('error', $event)">
    <template #beforeResults="scope">
      <slot name="views" :views="views" :active="active" :select="(key: string) => selection = key">
        <Ui5IconTabBar
          v-if="tabs.length"
          :items="tabs"
          :selected-key="active?.key"
          :expandable="false"
          :expanded="false"
          @update:selected-key="selection = $event"
        />
      </slot>
      <slot name="beforeResults" v-bind="scope" />
    </template>
    <template v-for="name in Object.keys($slots).filter(name => name !== 'views' && name !== 'beforeResults')" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Ui5FioriListReport>
</template>
