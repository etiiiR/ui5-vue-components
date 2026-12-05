<script setup lang="ts">
import type { Ui5IconTabBarExpandEvent, Ui5IconTabBarProps, Ui5IconTabBarPublicApi, Ui5IconTabBarSelectEvent } from './ui5IconTabBar'
import type { Ui5IconTabItem, Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5IconTabBarMetadata } from './ui5IconTabBarMetadata'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5IconTabBarProps>(), {
  showSelection: true,
  expandable: true,
  expanded: true,
  selectedKey: null,
  upperCase: false,
  stretchContentHeight: false,
  applyContentPadding: true,
  backgroundDesign: 'Solid',
  headerMode: 'Standard',
  showOverflowSelectList: false,
  headerBackgroundDesign: 'Solid',
  enableTabReordering: false,
  maxNestingLevel: 0,
  tabDensityMode: 'Cozy',
  ariaTexts: null,
  tabsOverflowMode: 'End',
  items: () => [],
  visible: true,
})
const emit = defineEmits<{
  'update:expanded': [value: boolean]
  'update:selectedKey': [value: string]
  'update:items': [value: Ui5IconTabItem[]]
  'select': [event: Ui5IconTabBarSelectEvent]
  'expand': [event: Ui5IconTabBarExpandEvent]
}>()
const id = props.id || `ui5-icon-tab-bar-${useId()}`
const root = ref<HTMLElement | null>(null)
const current = ref({ expanded: props.expanded, selectedKey: props.selectedKey ?? '', items: [...props.items] })
const selectedItem = computed(() => current.value.items.find(item => item.key === current.value.selectedKey) ?? null)
/** The header renders filter ids as <header id>-filter<index>. */
const selectedTabId = computed(() => `${id}--header-filter${current.value.items.findIndex(item => item.key === current.value.selectedKey)}`)
let api!: Ui5IconTabBarPublicApi
watch(() => props.expanded, value => current.value.expanded = value)
watch(() => props.selectedKey, (value) => {
  if (value !== null && current.value.items.some(item => item.key === value))
    current.value.selectedKey = value
})
watch(() => props.items, value => current.value.items = [...value])
function selectEvent(event: Ui5IconTabSelectEvent) {
  current.value.selectedKey = event.parameters.key
  // First click on a tab of a collapsed, expandable IconTabBar expands the content.
  if (props.expandable && !current.value.expanded)
    setExpanded(true)
  emit('update:selectedKey', event.parameters.key)
  const parameters = event.parameters
  emit('select', {
    ...event,
    target: api,
    getSource: () => api,
    getParameters: () => parameters,
  })
}
function setSelectedKey(key: string) {
  if (!current.value.items.some(item => item.key === key))
    return api
  current.value.selectedKey = key
  emit('update:selectedKey', key)
  return api
}
function setExpanded(expanded: boolean) {
  if (!props.expandable && !expanded)
    return api
  if (current.value.expanded !== expanded) {
    current.value.expanded = expanded
    emit('update:expanded', expanded)
    const parameters = Object.freeze({ expand: expanded, collapse: !expanded })
    emit('expand', { type: 'expand', target: api, parameters, getId: () => 'expand', getSource: () => api, getParameters: () => parameters })
  }
  return api
}
/** IconTabBar#_toggleExpandCollapse: pressing the selected tab again collapses/expands an expandable bar. */
function onSelectedItemPress() {
  if (props.expandable)
    setExpanded(!current.value.expanded)
}
function addItem(item: Ui5IconTabItem) {
  current.value.items.push(item)
  emit('update:items', [...current.value.items])
  return api
}
function insertItem(item: Ui5IconTabItem, index: number) {
  current.value.items.splice(Math.max(0, Math.min(current.value.items.length, index)), 0, item)
  emit('update:items', [...current.value.items])
  return api
}
function removeItem(item: Ui5IconTabItem | number) {
  const index = typeof item === 'number' ? item : current.value.items.indexOf(item)
  if (index < 0 || index >= current.value.items.length)
    return null
  const removed = current.value.items.splice(index, 1)[0] ?? null
  if (removed?.key === current.value.selectedKey)
    current.value.selectedKey = current.value.items[0]?.key ?? ''
  emit('update:items', [...current.value.items])
  return removed
}
function removeAllItems() {
  const removed = current.value.items.splice(0)
  if (current.value.selectedKey !== '') {
    current.value.selectedKey = ''
    emit('update:selectedKey', '')
  }
  emit('update:items', [])
  return removed
}

function getSelectedItem() {
  return selectedItem.value
}
function onItemsUpdate(value: Ui5IconTabItem[]) {
  current.value.items = value
  emit('update:items', value)
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5IconTabBarMetadata,
  isA: name => ui5IconTabBarMetadata.isA(name),
  getItems: () => [...current.value.items],
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems: () => {
    removeAllItems()
    return api
  },
  getSelectedKey: () => current.value.selectedKey,
  setSelectedKey,
  getExpanded: () => current.value.expanded,
  setExpanded,
  getSelectedItem,
  getFocusDomRef: () => root.value,
}
defineExpose(withUi5ControlBase(api, ui5IconTabBarMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="props.visible"
    :id="id"
    ref="root"
    class="sapMITB"
    :class="[{ sapMITBStretch: props.stretchContentHeight, sapMITBNoContentPadding: !props.applyContentPadding }, `sapMITBBackgroundDesign${props.backgroundDesign}`]"
    v-bind="$attrs"
  >
    <Ui5IconTabHeader
      :id="`${id}--header`"
      :class="props._headerClass"
      :items="current.items"
      :selected-key="current.selectedKey"
      :mode="props.headerMode"
      :background-design="props.headerBackgroundDesign"
      :show-selection="props.showSelection && current.expanded"
      :tab-density-mode="props.tabDensityMode"
      :enable-tab-reordering="props.enableTabReordering"
      :max-nesting-level="props.maxNestingLevel"
      :aria-texts="props.ariaTexts"
      :tabs-overflow-mode="props.tabsOverflowMode"
      :aria-controls="`${id}-content`"
      :upper-case="props.upperCase"
      @update:selected-key="setSelectedKey"
      @update:items="onItemsUpdate"
      @select="selectEvent"
      @selected-item-press="onSelectedItemPress"
    />
    <div :id="`${id}-containerContent`" class="sapMITBContainerContent" :class="{ sapMITBContentClosed: !current.expanded }">
      <div :id="`${id}-content`" class="sapMITBContent" role="tabpanel" :style="current.expanded ? undefined : { display: 'none' }" :aria-labelledby="selectedItem ? selectedTabId : undefined">
        <template v-if="current.expanded">
          <slot name="content" :item="selectedItem" :selected-key="current.selectedKey" />
          <slot />
        </template>
      </div>
    </div>
  </div>
</template>
