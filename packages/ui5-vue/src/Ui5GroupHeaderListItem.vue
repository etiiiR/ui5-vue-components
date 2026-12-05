<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5GroupHeaderListItemProperty, Ui5GroupHeaderListItemProps, Ui5GroupHeaderListItemPublicApi } from './ui5GroupHeaderListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent } from './ui5ListItemBaseApi'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, reactive, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5GroupHeaderListItemMetadata } from './ui5GroupHeaderListItemMetadata'
import { ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'
import { ui5ResponsiveTableGroupHeaderContextKey } from './ui5ResponsiveTable'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5GroupHeaderListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  title: null,
  count: null,
  upperCase: false,
  titleTextDirection: 'Inherit',
})
const emit = defineEmits<{
  'tap': [event: Ui5ListItemBaseEvent<Ui5GroupHeaderListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5GroupHeaderListItemPublicApi>]
  'press': [event: Ui5ListItemBaseEvent<Ui5GroupHeaderListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5GroupHeaderListItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:title': [value: string | null]
  'update:count': [value: string | null]
  'update:upperCase': [value: boolean]
  'update:titleTextDirection': [value: Ui5GroupHeaderListItemProps['titleTextDirection']]
  'update:ariaLabelledBy': [value: string[]]
  'update:tooltip': [value: Ui5GroupHeaderListItemProps['tooltip']]
}>()
const desktopDevice = typeof navigator === 'undefined' || getUi5DeviceSystem(navigator.userAgent) === 'desktop'
const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const tooltipValue = shallowRef(props.tooltip ?? null)
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const parent = shallowRef<unknown>(null)
const tableContext = inject(ui5ResponsiveTableGroupHeaderContextKey, null)
const listContext = inject(ui5ListBaseListItemContextKey, null)
const localeLanguage = useUi5LocaleLanguage()
const tableGroupHeaderNavigationCellCount = computed(() => Math.max((tableContext?.getGroupHeaderColSpan() ?? 0) - 1, 0))
watch(() => ({ ...props }), next => Object.assign(values, next))
watch(() => props.tooltip, value => setTooltip(value ?? null))
const id = computed(() => values.id || `ui5-group-header-list-item-${generatedId}`)
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)
const displayCount = computed(() => values.count || (values.counter ? String(values.counter) : ''))

function getProperty(name: Ui5GroupHeaderListItemProperty) {
  return values[name] as string | number | boolean | null
}

let publicApi!: Ui5GroupHeaderListItemPublicApi
function setProperty(name: Ui5GroupHeaderListItemProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function setTooltip(value: Ui5ElementTooltip) {
  const next = toRaw(value ?? null)
  if (Object.is(tooltipValue.value, next))
    return publicApi
  if (next && typeof next !== 'string') {
    const child = next as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
    const currentParent = child.getParent?.()
    if (currentParent && currentParent !== publicApi)
      throw new Error('tooltip already belongs to another parent')
    child.setParent?.(publicApi, 'tooltip', true)
  }
  const previous = tooltipValue.value
  if (previous && typeof previous !== 'string') {
    const child = previous as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
    if (child.getParent?.() === publicApi)
      child.setParent?.(null, undefined, true)
  }
  tooltipValue.value = next
  emit('update:tooltip', next)
  return publicApi
}

function destroyTooltip() {
  const tooltip = tooltipValue.value
  setTooltip(null)
  if (tooltip && typeof tooltip !== 'string' && 'destroy' in tooltip && typeof tooltip.destroy === 'function')
    tooltip.destroy()
  return publicApi
}

const listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => 'None',
  value => emit('update:ariaLabelledBy', value),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)
const itemTypeClass = computed(() => `sapMLIBType${listItemBaseApi.getEffectiveType()}`)
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}

publicApi = {
  getId: () => id.value,
  getParent: () => parent.value,
  setParent: (value) => {
    parent.value = value
    return publicApi
  },
  getList: () => {
    const candidate = parent.value as { isA?: (name: string) => boolean } | null
    return candidate?.isA?.('sap.m.ListBase') ? candidate : undefined
  },
  getTable: () => {
    const candidate = parent.value as { isA?: (name: string) => boolean } | null
    return candidate?.isA?.('sap.m.Table') ? candidate : undefined
  },
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5GroupHeaderListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5GroupHeaderListItemMetadata.isA(name),
  toString: () => `Element sap.m.GroupHeaderListItem#${id.value}`,
  ...listItemBaseApi,
  ...styleClassApi,
  getAccessibilityInfo: () => ({ ...listItemBaseApi.getAccessibilityInfo(), type: '' }),
  getProperty,
  setProperty,
  getTitle: () => values.title ?? '',
  setTitle: value => setProperty('title', value),
  getCount: () => values.count ?? '',
  setCount: value => setProperty('count', value),
  getUpperCase: () => values.upperCase,
  setUpperCase: value => setProperty('upperCase', value),
  getTitleTextDirection: () => values.titleTextDirection,
  setTitleTextDirection: value => setProperty('titleTextDirection', value),
  getMode: () => 'None',
  shouldClearLastValue: () => true,
  isGroupHeader: () => true,
  getContentAnnouncement: () => values.title ?? '',
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip,
}
if (tableContext)
  publicApi.setParent(tableContext.table)
// ListBase#onItemInserted → ListItemBase#setGroupedItem: ids of the items following this header up to the next one.
const groupedItems = ref<string[]>([])
let groupObserver: MutationObserver | undefined
function updateGroupedItems() {
  const ids: string[] = []
  for (let item = root.value?.nextElementSibling; item && !item.classList.contains('sapMGHLI'); item = item.nextElementSibling) {
    if (item.id && item.classList.contains('sapMLIB'))
      ids.push(item.id)
  }
  if (ids.join(' ') !== groupedItems.value.join(' '))
    groupedItems.value = ids
}
onMounted(() => {
  if (!listContext || tableContext || !root.value?.parentElement)
    return
  updateGroupedItems()
  groupObserver = new MutationObserver(updateGroupedItems)
  groupObserver.observe(root.value.parentElement, { childList: true })
})
onBeforeUnmount(() => {
  groupObserver?.disconnect()
  const tooltip = tooltipValue.value
  if (tooltip && typeof tooltip !== 'string') {
    const child = tooltip as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
    if (child.getParent?.() === publicApi)
      child.setParent?.(null, undefined, true)
  }
  if (tableContext && publicApi.getParent() === tableContext.table)
    publicApi.setParent(null)
})
defineExpose(withUi5ControlBase(publicApi, ui5GroupHeaderListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <tr
    v-if="!values.visible && tableContext"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <li
    v-else-if="!values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <tr
    v-else-if="tableContext"
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMLIB sapMLIBShowSeparator sapMLIBUnselectable sapMLIBFocusable sapMListTblRow sapMListTblRowMiddle sapMGHLI"
    :class="[itemTypeClass, styleClasses, { sapMGHLIUpperCase: values.upperCase }]"
    :title="getTooltipAsString(tooltipValue) || undefined"
    role="row"
    :aria-roledescription="getListItemBaseMessage(localeLanguage, 'TABLE_GROUP_ROW')"
    :aria-current="values.navigated ? 'true' : undefined"
    tabindex="-1"
  >
    <td class="sapMListTblHighlightCell" role="presentation" />
    <td :id="`${id}-cell`" class="sapMGHLICell" role="gridcell" :colspan="tableContext.getGroupHeaderColSpan()" tabindex="-1">
      <div :id="`${id}-content`" class="sapMLIBContent">
        <span
          :id="`${id}-title`"
          class="sapMGHLITitle"
          :dir="values.titleTextDirection === 'Inherit' ? undefined : values.titleTextDirection.toLowerCase()"
        >{{ values.title }}</span>
        <span v-if="displayCount" class="sapMGHLICounter"> ({{ displayCount }})</span>
      </div>
      <div v-for="navigationCell in tableGroupHeaderNavigationCellCount" :key="navigationCell" class="sapMTblItemNav" />
    </td>
    <td class="sapMListTblNavigatedCell" role="presentation">
      <div v-if="values.navigated" class="sapMLIBNavigated" />
    </td>
  </tr>
  <li
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMGHLI"
    :class="[itemTypeClass, styleClasses, { sapMGHLIUpperCase: values.upperCase, sapMLIBFocusable: desktopDevice }]"
    :title="getTooltipAsString(tooltipValue) || undefined"
    :role="listContext?.getAriaRole() === 'listbox' ? 'group' : 'listitem'"
    :aria-labelledby="values.ariaLabelledBy.join(' ') || undefined"
    :aria-current="values.navigated ? 'true' : undefined"
    :aria-label="values.title ?? undefined"
    :aria-roledescription="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_GROUP_HEADER')"
    :aria-owns="!listContext?.getNestedGrouping?.() && groupedItems.length ? groupedItems.join(' ') : undefined"
    tabindex="-1"
  >
    <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    <div :id="`${id}-content`" class="sapMLIBContent">
      <span
        :id="`${id}-title`"
        class="sapMGHLITitle"
        :dir="values.titleTextDirection === 'Inherit' ? undefined : values.titleTextDirection.toLowerCase()"
      >{{ values.title }}</span>
      <span v-if="displayCount" class="sapMGHLICounter"> ({{ displayCount }})</span>
      <ul v-if="listContext?.getNestedGrouping?.()" role="list" :aria-labelledby="`${id}-title`" :aria-owns="groupedItems.join(' ') || undefined" />
    </div>
    <Ui5Button
      v-if="listItemBaseApi.getEffectiveType() === 'Navigation'"
      :id="`${id}-imgNav`"
      class="sapMLIBType sapMLIBImgNav"
      icon="sap-icon://slim-arrow-right"
      :tooltip="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_NAVIGATION_ICON')"
      type="Transparent"
      @press="handleNavigationPress"
    />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
  </li>
</template>
