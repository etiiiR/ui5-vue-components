<script setup lang="ts">
import type { Ui5FacetFilterItemProperty, Ui5FacetFilterItemProps, Ui5FacetFilterItemPublicApi } from './ui5FacetFilterItem'
import type { Ui5ListItemBaseActionNode } from './ui5ListItemBaseApi'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, inject, reactive, ref, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FacetFilterListWordWrapKey } from './ui5FacetFilterItem'
import { ui5FacetFilterItemMetadata } from './ui5FacetFilterItemMetadata'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5FacetFilterItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  itemKey: null,
  text: null,
  count: null,
})
const emit = defineEmits<{
  'update:itemKey': [value: string | null]
  'update:text': [value: string | null]
  'update:count': [value: number | null]
  'update:counter': [value: number | null]
  'update:ariaLabelledBy': [value: string[]]
  'update:actions': [actions: Ui5ListItemBaseActionNode[]]
  'press': [event: MouseEvent]
}>()
const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const localeLanguage = useUi5LocaleLanguage()
// FacetFilterItemRenderer#renderLIContent: the parent FacetFilterList's wordWrap selects the title class.
const parentWordWrap = inject(ui5FacetFilterListWordWrapKey, null)
const wordWrap = computed(() => parentWordWrap?.value ?? false)
watch(() => ({ ...props }), (next, previous) => {
  applyUi5PropChanges(next, previous, values)
  const countChanged = next.count !== previous.count
  const counterChanged = next.counter !== previous.counter
  if (countChanged && !counterChanged)
    values.counter = next.count
  else if (counterChanged)
    values.count = next.counter
})
const id = computed(() => values.id || `ui5-facet-filter-item-${generatedId}`)
const active = computed(() => values.type === 'Active' || values.type === 'Navigation' || values.type === 'DetailAndActive')
let api!: Ui5FacetFilterItemPublicApi
function setProperty(name: Ui5FacetFilterItemProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  if (name === 'count' || name === 'counter') {
    const count = value as number | null
    values.count = count
    values.counter = count
    emit('update:count', count)
    emit('update:counter', count)
  }
  else {
    emit(`update:${name}` as never, value as never)
  }
  return api
}
function setCount(value: number | null) {
  setProperty('count', value)
  return api
}
const listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty as never,
  () => api,
  () => 'None',
  value => emit('update:ariaLabelledBy', value),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => {
    if (eventName === 'press')
      emit('press', event as never)
  },
  actions => emit('update:actions', actions),
)
// ListItemBase#ontap: tap always, press when the item is actionable (included into the list selection or of an active type).
function handleClick() {
  listItemBaseApi.fireTap()
  if (listItemBaseApi.isActionable())
    listItemBaseApi.firePress()
}
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5FacetFilterItemMetadata,
  isA: name => ui5FacetFilterItemMetadata.isA(name),
  ...listItemBaseApi,
  getKey: () => values.itemKey ?? null,
  setKey: value => setProperty('itemKey', value),
  getText: () => values.text ?? null,
  setText: value => setProperty('text', value),
  getCount: () => values.count ?? null,
  setCount,
  setCounter: setCount,
  getContentAnnouncement: () => values.text ? `${values.text} . ` : '',
  getProperty: (name: Ui5FacetFilterItemProperty) => values[name as keyof typeof values],
  setProperty: (name: string, value: string | number | boolean | null) => setProperty(name as Ui5FacetFilterItemProperty, value),
}
defineExpose(withUi5ControlBase(api, ui5FacetFilterItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <li
    v-else
    :id="id"
    ref="root"
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBFocusable sapMFFLI"
    :class="[`sapMLIBType${listItemBaseApi.getEffectiveType()}`, { sapMLIBSelected: values.selected, sapMLIBUnread: values.unread, sapMLIBActionable: listItemBaseApi.isActionable(true), sapMLIBHoverable: listItemBaseApi.isActionable(true) }]"
    :aria-selected="values.selected"
    :aria-labelledby="values.ariaLabelledBy.length ? values.ariaLabelledBy.join(' ') : undefined"
    :tabindex="active ? 0 : -1"
    role="listitem"
    v-bind="$attrs"
    @click="handleClick"
    @keydown.enter.prevent="active && emit('press', $event as unknown as MouseEvent)"
    @keydown.space.prevent="active && emit('press', $event as unknown as MouseEvent)"
  >
    <div v-if="values.highlight && values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <!-- ListItemBaseRenderer#renderMode: the list's selection control (FacetFilterList is MultiSelect). -->
    <Ui5ListItemSelectionControl :item-id="id" position="leading" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <div :class="wordWrap ? 'sapMFFLITitleWrap' : 'sapMFFLITitle'">
        {{ values.text }}
      </div>
      <slot />
    </div>
    <div v-if="values.counter" :id="`${id}-counter`" class="sapMLIBCounter" :aria-label="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_COUNTER').replace('{0}', String(values.counter))">
      {{ values.counter }}
    </div>
    <div v-if="values.navigated" class="sapMLIBNavigated" />
    <Ui5ListItemSelectionControl :item-id="id" position="trailing" :selected="Boolean(values.selected)" :selectable="listItemBaseApi.isSelectable()" @select="listItemBaseApi.setSelected($event)" />
  </li>
</template>

<style>
/* sap.m theme: FacetFilterItem rows are 3rem flex rows without vertical padding or gaps, restated over the generic ListBase item rules (which load later). */
.sapMLIB.sapMFFLI,
.sapUiSizeCompact .sapMLIB.sapMFFLI {
  padding-block: 0;
  gap: normal;
}
</style>
