<script setup lang="ts">
import type { Ui5NotificationListBaseCloseEvent } from './ui5NotificationListBase'
import type { Ui5NotificationListGroupProps, Ui5NotificationListGroupPublicApi } from './ui5NotificationListGroup'
import type { Ui5NotificationListItemProps } from './ui5NotificationListItem'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { createUi5NotificationListBaseApi } from './ui5NotificationListBase'
import { ui5NotificationListGroupMetadata } from './ui5NotificationListGroupMetadata'
import Ui5NotificationListItem from './Ui5NotificationListItem.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NotificationListGroupProps>(), {
  visible: true,
  type: 'Active',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  priority: 'None',
  title: '',
  datetime: '',
  showButtons: true,
  showCloseButton: true,
  authorName: '',
  collapsed: false,
  autoPriority: true,
  showEmptyGroup: false,
  enableCollapseButtonWhenEmpty: false,
  showItemsCounter: true,
  items: () => [],
})
const emit = defineEmits<{
  'onCollapse': [event: { collapsed: boolean }]
  'close': [event: Ui5NotificationListBaseCloseEvent]
  'update:collapsed': [value: boolean]
  'update:autoPriority': [value: boolean]
  'update:showEmptyGroup': [value: boolean]
  'update:enableCollapseButtonWhenEmpty': [value: boolean]
  'update:showItemsCounter': [value: boolean]
  'update:items': [value: Ui5NotificationListItemProps[]]
  'update:priority': [value: NonNullable<Ui5NotificationListGroupProps['priority']>]
  'update:title': [value: string]
  'update:visible': [value: boolean]
  'update:unread': [value: boolean]
}>()
const slots = defineSlots<{ default?: () => unknown, buttons?: () => unknown }>()
const messages = useUi5Messages(ui5StandaloneMessages)

const generatedId = useId()
const values = reactive({ ...props, items: [...props.items] })
const root = ref<HTMLLIElement | null>(null)
let api!: Ui5NotificationListGroupPublicApi
syncUi5PropChanges(props, values)
watch(() => props.items, value => values.items = [...value])
const controlId = computed(() => props.id || `ui5-notification-list-group-${generatedId}`)
const visibleItems = computed(() => values.items.filter(item => item.visible !== false))
const rendered = computed(() => values.visible && (values.showEmptyGroup || values.items.length > 0))
const priority = computed(() => {
  if (!values.autoPriority)
    return values.priority ?? 'None'
  const rank = { None: 0, Low: 1, Medium: 2, High: 3 }
  return values.items.reduce<NonNullable<Ui5NotificationListGroupProps['priority']>>((highest, item) => rank[item.priority ?? 'None'] > rank[highest] ? item.priority ?? 'None' : highest, 'None')
})
/** NotificationListBase#_getPriorityIcon: always message-error; the priority class colors it. */
const priorityGlyph = sapIconRegistry['message-error']
/** NotificationListGroup maxNumberOfNotifications (desktop). */
const maxNumberOfNotifications = 400
/** NotificationListGroup#_getGroupTitleInvisibleText; NOTIFICATION_LIST_GROUP_PRIORITY gets the untranslated Priority value. */
const titleInvisibleText = computed(() => [
  values.unread ? messages.value.notificationUnread : messages.value.notificationRead,
  ...(priority.value !== 'None' ? [formatUi5Message(messages.value.notificationPriority, priority.value)] : []),
  ...(values.showItemsCounter ? [formatUi5Message(messages.value.notificationCounter, visibleItems.value.length)] : []),
].join(' '))
/** NotificationListGroup#onBeforeRendering: the collapse button is visible when it has items or enableCollapseButtonWhenEmpty. */
const collapseButtonVisible = computed(() => values.enableCollapseButtonWhenEmpty || visibleItems.value.length > 0)
/** NotificationListBase layout (NLIRangeSet [600px]): in S the close button moves into the overflow toolbar. */
const layoutClass = ref<'sapMNLIB-LayoutS' | 'sapMNLIB-LayoutM' | ''>('')
const isSmall = computed(() => layoutClass.value === 'sapMNLIB-LayoutS')
const hasActionButtons = computed(() => values.showButtons && !!slots.buttons)
const renderToolbar = computed(() => isSmall.value ? hasActionButtons.value || values.showCloseButton : hasActionButtons.value)
const toolbarRef = ref<{ setStyle?: (value: 'Clear') => unknown } | null>(null)
watch(toolbarRef, toolbar => toolbar?.setStyle?.('Clear'))
let resizeObserver: ResizeObserver | undefined
function measure() {
  if (root.value)
    layoutClass.value = root.value.offsetWidth < 600 ? 'sapMNLIB-LayoutS' : 'sapMNLIB-LayoutM'
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())

function setProperty(name: string, value: unknown) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return api
}
const baseApi = createUi5NotificationListBaseApi(controlId.value, values, ui5NotificationListGroupMetadata, setProperty, event => emit('close', event))
function setCollapsed(value: boolean, fireEvent = false) {
  setProperty('collapsed', value)
  if (fireEvent)
    emit('onCollapse', { collapsed: value })
  return api
}
function setItems(items: Ui5NotificationListItemProps[]) {
  values.items = [...items]
  emit('update:items', [...values.items])
  return api
}
api = {
  ...baseApi,
  getMetadata: () => ui5NotificationListGroupMetadata,
  getCollapsed: () => values.collapsed,
  setCollapsed,
  getAutoPriority: () => values.autoPriority,
  setAutoPriority: value => setProperty('autoPriority', value),
  getShowEmptyGroup: () => values.showEmptyGroup,
  setShowEmptyGroup: value => setProperty('showEmptyGroup', value),
  getEnableCollapseButtonWhenEmpty: () => values.enableCollapseButtonWhenEmpty,
  setEnableCollapseButtonWhenEmpty: value => setProperty('enableCollapseButtonWhenEmpty', value),
  getShowItemsCounter: () => values.showItemsCounter,
  setShowItemsCounter: value => setProperty('showItemsCounter', value),
  getPriority: () => priority.value,
  getItems: () => [...values.items],
  getVisibleItems: () => visibleItems.value,
  addItem(item) {
    setItems([...values.items, item])
    return api
  },
  insertItem(item, index) {
    const items = [...values.items]
    items.splice(Math.max(0, Math.min(index, items.length)), 0, item)
    setItems(items)
    return api
  },
  removeItem(item) {
    const index = typeof item === 'number' ? item : values.items.indexOf(item)
    if (index < 0 || index >= values.items.length)
      return null
    const items = [...values.items]
    const [removed] = items.splice(index, 1)
    setItems(items)
    return removed ?? null
  },
  removeAllItems() {
    const items = [...values.items]
    setItems([])
    return items
  },
  destroyItems() {
    setItems([])
    return api
  },
  indexOfItem: item => values.items.indexOf(item),
  toggleCollapsed: () => setCollapsed(!values.collapsed, true),
} as Ui5NotificationListGroupPublicApi
function focus() {
  root.value?.focus()
  return api
}
defineExpose(withUi5ControlBase({ ...api, focus, getDomRef: () => root.value }, ui5NotificationListGroupMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-bind="$attrs"
    :id="controlId"
    ref="root"
    tabindex="-1"
    class="sapMLIBFocusable sapMLIB sapMNLIB sapMNLGroup"
    :class="[{ sapMNLGroupCollapsed: values.collapsed, sapMNLGroupUnread: values.unread }, layoutClass]"
    :style="{ display: rendered ? undefined : 'none' }"
    role="listitem"
    :aria-labelledby="`${controlId}-groupTitle ${controlId}-invisibleGroupTitleText`"
  >
    <div class="sapMNLGroupHeader">
      <div class="sapMNLIItem sapMNLGroupCollapseButton">
        <Ui5Button :id="`${controlId}-collapseButton`" type="Transparent" :visible="collapseButtonVisible" :icon="values.collapsed ? 'sap-icon://slim-arrow-right' : 'sap-icon://slim-arrow-down'" :tooltip="values.collapsed ? messages.notificationExpandGroup : messages.notificationCollapseGroup" @press="api.toggleCollapsed()" />
      </div>
      <div v-if="priority !== 'None'" class="sapMNLIBPriority" :class="`sapMNLIBPriority${priority}`">
        <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="priorityGlyph?.content" role="presentation" aria-hidden="true" style="font-family: SAP-icons" />
      </div>
      <div :id="`${controlId}-groupTitle`" class="sapMNLIItem sapMNLGroupTitle">
        {{ values.title }}{{ values.showItemsCounter ? ` (${visibleItems.length})` : '' }}
      </div>
      <div class="sapMNLIItem sapMNLIActions" :class="{ sapMNLIActionsHidden: !renderToolbar || (values.collapsed && !isSmall) }">
        <Ui5OverflowToolbar v-if="renderToolbar" :id="`${controlId}-overflowToolbar`" ref="toolbarRef">
          <slot v-if="values.showButtons" name="buttons" />
          <Ui5Button v-if="isSmall && values.showCloseButton" :id="`${controlId}-closeButtonOverflow`" :text="messages.notificationCloseAll" type="Transparent" @press="baseApi.close()" />
        </Ui5OverflowToolbar>
      </div>
      <div v-if="!isSmall && values.showCloseButton" class="sapMNLIItem sapMNLICloseBtn">
        <Ui5Button :id="`${controlId}-closeButtonX`" icon="sap-icon://decline" type="Transparent" :tooltip="messages.notificationCloseAll" @press="baseApi.close()" />
      </div>
      <span :id="`${controlId}-invisibleGroupTitleText`" class="sapUiInvisibleText" aria-hidden="true">{{ titleInvisibleText }}</span>
    </div>
    <ul :id="`${controlId}-childrenList`" class="sapMNLGroupChildren" role="list">
      <slot>
        <Ui5NotificationListItem v-for="(item, index) in values.items" :key="item.id || index" v-bind="item" />
      </slot>
      <div v-if="values.items.length > maxNumberOfNotifications" class="sapMNLGroupMaxNotifications">
        <div class="sapMNLGroupMNTitle">
          {{ formatUi5Message(values.items.length - maxNumberOfNotifications === 1 ? messages.notificationMoreSingular : messages.notificationMorePlural, values.items.length - maxNumberOfNotifications) }}
        </div>
        <div class="sapMNLGroupMNDescription">
          {{ messages.notificationMaximumHint }}
        </div>
      </div>
    </ul>
  </li>
</template>
