<script setup lang="ts">
import type { Ui5NotificationListItemDefinition, Ui5NotificationListProps, Ui5NotificationListPublicApi } from './ui5NotificationList'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5ListBase from './Ui5ListBase.vue'
import Ui5NotificationListGroup from './Ui5NotificationListGroup.vue'
import Ui5NotificationListItem from './Ui5NotificationListItem.vue'
import { ui5NotificationListMessages } from './ui5NotificationListMessages'
import { ui5NotificationListMetadata } from './ui5NotificationListMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NotificationListProps>(), {
  items: () => [],
  headerText: '',
  footerText: '',
  visible: true,
  noDataText: 'No notifications',
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{ 'update:items': [value: Ui5NotificationListItemDefinition[]], 'update:visible': [value: boolean] }>()
const messages = useUi5Messages(ui5NotificationListMessages)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-notification-list-${generatedId}`)
const items = ref([...props.items])
/** sap.m.NotificationList extends sap.m.ListBase: the list markup (header, -listUl, no data, dummy areas) comes from Ui5ListBase. */
const list = ref<InstanceType<typeof Ui5ListBase> | null>(null)
const root = computed(() => list.value?.getDomRef()?.querySelector<HTMLUListElement>('.sapMListUl') ?? null)
watch(() => props.items, value => items.value = [...value])
const api: Ui5NotificationListPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => list.value?.getDomRef() ?? null,
  getMetadata: () => ui5NotificationListMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5NotificationListMetadata.isA(type)) : ui5NotificationListMetadata.isA(name),
  getItems: () => [...items.value],
  addItem(item) {
    items.value.push(item)
    emit('update:items', [...items.value])
    return api
  },
  insertItem(item, index) {
    items.value.splice(Math.max(0, Math.min(index, items.value.length)), 0, item)
    emit('update:items', [...items.value])
    return api
  },
  removeItem(item) {
    const index = typeof item === 'number' ? item : items.value.indexOf(item)
    if (index < 0 || index >= items.value.length)
      return null
    const [removed] = items.value.splice(index, 1)
    emit('update:items', [...items.value])
    return removed ?? null
  },
  removeAllItems() {
    const removed = [...items.value]
    items.value = []
    emit('update:items', [])
    return removed
  },
  destroyItems() {
    items.value = []
    emit('update:items', [])
    return api
  },
  indexOfItem: item => items.value.indexOf(item),
  getAccessibilityStates: (...args) => list.value?.getAccessibilityStates(...args) ?? '',
  getAccessibilityType: (...args) => list.value?.getAccessibilityType(...args) ?? messages.value.type,
  getGrowingInfo: (...args) => list.value?.getGrowingInfo(...args) ?? null,
  getItemsContainerDomRef: (...args) => list.value?.getItemsContainerDomRef(...args) ?? null,
  getSelectedContextPaths: (...args) => list.value?.getSelectedContextPaths(...args) ?? [],
  getSelectedContexts: (...args) => list.value?.getSelectedContexts(...args) ?? [],
  getSelectedItem: (...args) => list.value?.getSelectedItem(...args) ?? null,
  getSelectedItems: (...args) => list.value?.getSelectedItems(...args) ?? [],
  getSize: (...args) => list.value?.getSize(...args) ?? 0,
  getSwipedItem: (...args) => list.value?.getSwipedItem(...args) ?? null,
  getVisibleItems: (...args) => list.value?.getVisibleItems(...args) ?? [],
  getMode: (...args) => list.value?.getMode(...args) ?? 'None',
  removeSelections: (...args) => {
    list.value?.removeSelections(...args)
    return api
  },
  selectAll: (...args) => {
    list.value?.selectAll(...args)
    return api
  },
  setSelectedItem: (...args) => {
    list.value?.setSelectedItem(...args)
    return api
  },
  setSelectedItemById: (...args) => {
    list.value?.setSelectedItemById(...args)
    return api
  },
  swipeOut: (...args) => {
    list.value?.swipeOut(...args)
    return api
  },
  setMode: (...args) => {
    list.value?.setMode(...args)
    return api
  },
  setSelectedContextPaths: paths => list.value?.setSelectedContextPaths(paths),
  requestItems: count => list.value?.requestItems(count),
  scrollToIndex: async (index) => {
    await list.value?.scrollToIndex(index)
  },
  getAccessibilityInfo: () => ({ type: messages.value.type, description: props.headerText || messages.value.notifications }),
  focus() {
    root.value?.focus()
    return api
  },
}
function isGroup(item: Ui5NotificationListItemDefinition) {
  return 'collapsed' in item || 'showItemsCounter' in item || 'enableCollapseButtonWhenEmpty' in item
}
function moveFocus(event: KeyboardEvent) {
  const candidates = [...(root.value?.querySelectorAll<HTMLElement>('.sapMLIBFocusable') ?? [])].filter(element => element.offsetParent !== null)
  const current = candidates.indexOf(event.target as HTMLElement)
  const direction = event.key === 'ArrowDown' ? 1 : -1
  const next = candidates[(current + direction + candidates.length) % candidates.length]
  if (next) {
    event.preventDefault()
    next.focus()
  }
}
function setNavigationItems(_navigation: unknown, navigationRoot: ParentNode) {
  const first = navigationRoot.querySelector<HTMLElement>('.sapMLIBFocusable')
  first?.focus()
  return api
}
defineExpose(withUi5ControlBase({ ...api, setNavigationItems, onItemFocusIn: () => {}, onItemArrowUpDown: moveFocus }, ui5NotificationListMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5ListBase
    v-if="visible"
    :id="controlId"
    ref="list"
    v-bind="$attrs"
    :header-text="headerText || undefined"
    :footer-text="footerText || undefined"
    :no-data-text="noDataText"
    :aria-labelled-by="ariaLabelledBy"
  >
    <template v-if="items.length || $slots.default" #itemControls>
      <component :is="isGroup(item) ? Ui5NotificationListGroup : Ui5NotificationListItem" v-for="(item, index) in items" :key="item.id || index" v-bind="item" />
      <slot />
    </template>
    <template v-if="$slots.header" #header>
      <slot name="header" />
    </template>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </Ui5ListBase>
</template>
