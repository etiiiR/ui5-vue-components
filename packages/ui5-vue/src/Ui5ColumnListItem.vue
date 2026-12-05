<script setup lang="ts">
import type { VNodeChild } from 'vue'
import type { Ui5ColumnListItemActionNode, Ui5ColumnListItemEvent, Ui5ColumnListItemProperty, Ui5ColumnListItemProps, Ui5ColumnListItemPublicApi } from './ui5ColumnListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseEventName, Ui5ListItemBaseProperty, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'
import { computed, defineComponent, Fragment, getCurrentInstance, h, inject, reactive, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { ui5ColumnListItemMetadata } from './ui5ColumnListItemMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { ui5ListBaseItemActionPressKey } from './ui5ListBaseActionContext'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ColumnListItemProps>(), {
  id: undefined,
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  vAlign: 'Inherit',
})
const emit = defineEmits<{
  'tap': [event: Ui5ColumnListItemEvent]
  'detailTap': [event: Ui5ColumnListItemEvent]
  'press': [event: Ui5ColumnListItemEvent]
  'detailPress': [event: Ui5ColumnListItemEvent]
  'update:actions': [value: Ui5ColumnListItemActionNode[]]
  'update:cells': [value: VNodeChild[]]
  'update:vAlign': [value: Ui5ColumnListItemProps['vAlign']]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5ColumnListItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5ColumnListItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
}>()

const generatedId = useId()
const slots = useSlots()
const values = reactive({ ...props })
const root = ref<HTMLTableRowElement | null>(null)
const styleClasses = ref<string[]>([])
const pressed = ref(false)
const cellsOverride = shallowRef<VNodeChild[] | null>(null)
watch(() => ({ ...props }), next => Object.assign(values, next))
const id = computed(() => values.id || `ui5-column-list-item-${generatedId}`)
let publicApi!: Ui5ColumnListItemPublicApi
let listItemBaseApi!: Ui5ListItemBasePropertyApi<Ui5ColumnListItemPublicApi>
const effectiveType = computed(() => listItemBaseApi.getEffectiveType())
const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const maxActionCount = computed(() => Math.min(2, Math.max(-1, Math.trunc(listBaseActionContext?.getItemActionCount() ?? -1))))
const hasListBaseActionCell = computed(() => Boolean(listBaseActionContext) && maxActionCount.value > 0)
const hasTypeCell = computed(() => maxActionCount.value < 0
  ? ['Detail', 'DetailAndActive', 'Navigation'].includes(effectiveType.value)
  : maxActionCount.value === 0 && effectiveType.value === 'Navigation')
const cellAriaSelected = computed(() => listItemBaseApi.isSelectable() ? values.selected : undefined)
const highlightClass = computed(() => values.highlight && values.highlight !== 'None' ? `sapMLIBHighlight${values.highlight}` : undefined)
const cells = computed(() => cellsOverride.value ?? slots.default?.() ?? [])
const rowClasses = computed(() => [
  ...styleClasses.value,
  'sapMLIB',
  'sapMLIBShowSeparator',
  'sapMLIB-CTX',
  'sapMLIBFocusable',
  'sapMListTblRow',
  values.vAlign !== 'Inherit' && `sapMListTblRow${values.vAlign}`,
  effectiveType.value !== 'Detail' && effectiveType.value !== 'DetailAndActive' && `sapMLIBType${effectiveType.value}`,
  listItemBaseApi.isActionable(true) && ['sapMLIBActionable', 'sapMLIBHoverable'],
  listItemBaseApi.getSelected() && 'sapMLIBSelected',
  values.unread && 'sapMLIBUnread',
  pressed.value && 'sapMLIBActive',
])
const VNodeRenderer = defineComponent({
  name: 'Ui5ColumnListItemVNodeRenderer',
  props: { node: { type: null as unknown as import('vue').PropType<VNodeChild>, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node]),
})

function getCells(): VNodeChild[] {
  return cellsOverride.value ? [...cellsOverride.value] : slots.default?.() ?? []
}
function setCells(value: VNodeChild[]) {
  cellsOverride.value = [...value]
  emit('update:cells', [...cellsOverride.value])
  return publicApi
}
function updateCells(update: (items: VNodeChild[]) => VNodeChild[]) {
  return setCells(update(getCells()))
}
function getProperty(name: Ui5ColumnListItemProperty) {
  return values[name] as string | number | boolean | null
}
function setProperty(name: Ui5ColumnListItemProperty | Ui5ListItemBaseProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function handleClick(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('.sapMLIBImgNav'))
    return
  if (event.target instanceof Element && event.target.closest('.sapMLIBDetail')) {
    listItemBaseApi.fireDetailTap()
    listItemBaseApi.fireDetailPress()
    return
  }
  listItemBaseApi.fireTap()
  if (listItemBaseApi.isActionable())
    listItemBaseApi.firePress()
}
function handleNavigationPress() {
  listItemBaseApi.fireTap()
  listItemBaseApi.firePress()
}
listItemBaseApi = createUi5ListItemBasePropertyApi(
  values,
  setProperty,
  () => publicApi,
  () => 'None',
  next => emit('update:ariaLabelledBy', next),
  {},
  () => slots.actions?.() ?? [],
  (eventName: Ui5ListItemBaseEventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)
publicApi = {
  getId: () => id.value,
  getDomRef: () => values.visible ? root.value : null,
  getMetadata: () => ui5ColumnListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5ColumnListItemMetadata.isA(name),
  toString: () => `Element sap.m.ColumnListItem#${id.value}`,
  getProperty,
  setProperty,
  getVAlign: () => values.vAlign,
  setVAlign: value => setProperty('vAlign', value),
  getCells,
  setCells,
  addCell: cell => updateCells(items => [...items, cell]),
  insertCell: (cell, index) => updateCells((items) => {
    items.splice(Math.max(0, Math.min(items.length, Math.trunc(index))), 0, cell)
    return items
  }),
  removeCell: (cell) => {
    const items = getCells()
    const index = typeof cell === 'number' ? cell : items.indexOf(cell)
    if (index < 0 || index >= items.length)
      return null
    const [removed] = items.splice(index, 1)
    setCells(items)
    return removed ?? null
  },
  removeAllCells: () => {
    const items = getCells()
    setCells([])
    return items
  },
  destroyCells: () => setCells([]),
  indexOfCell: cell => getCells().indexOf(cell),
  getMode: () => 'None',
  ...listItemBaseApi,
  ...styleClassApi,
} as Ui5ColumnListItemPublicApi
defineExpose(withUi5ControlBase(publicApi, ui5ColumnListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <tr v-if="!values.visible" :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <tr
    v-else
    v-bind="$attrs"
    :id="id"
    ref="root"
    :class="rowClasses"
    role="row"
    tabindex="-1"
    :aria-labelledby="values.ariaLabelledBy.length ? values.ariaLabelledBy.join(' ') : undefined"
    :aria-current="values.navigated ? 'true' : undefined"
    @click="handleClick"
    @pointerdown="pressed = listItemBaseApi.isActionable()"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @keyup="pressed = false"
  >
    <td class="sapMListTblHighlightCell" role="none">
      <div v-if="highlightClass" class="sapMLIBHighlight" :class="highlightClass" />
    </td>
    <td
      v-for="(cell, index) in cells"
      :key="index"
      class="sapMListTblCell sapMTblCellFocusable"
      style="text-align: left"
      role="gridcell"
      :aria-colindex="index + 1"
      :aria-selected="cellAriaSelected"
      tabindex="-1"
    >
      <VNodeRenderer :node="cell" />
    </td>
    <td v-if="hasListBaseActionCell" :id="`${id}-Actions`" class="sapMListTblActionsCol sapMTblCellFocusable" role="gridcell" :aria-colindex="cells.length + 1" :aria-selected="cellAriaSelected" tabindex="-1">
      <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    </td>
    <td v-else-if="hasTypeCell" :id="`${id}-TypeCell`" class="sapMListTblNavCol sapMTblCellFocusable" role="gridcell" :aria-colindex="cells.length + 1" :aria-selected="cellAriaSelected" tabindex="-1">
      <Ui5ListItemActions :id="id" :actions="listItemBaseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    </td>
    <td class="sapMListTblNavigatedCell" role="none">
      <div v-if="values.navigated" class="sapMLIBNavigated" />
    </td>
  </tr>
</template>
