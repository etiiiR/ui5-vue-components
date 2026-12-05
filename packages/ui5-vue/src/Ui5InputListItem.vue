<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5InputListItemContentSize, Ui5InputListItemProperty, Ui5InputListItemProps, Ui5InputListItemPublicApi } from './ui5InputListItem'
import type { Ui5ListItemTextDirection } from './ui5ListItemBase'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBaseProperty } from './ui5ListItemBaseApi'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, getCurrentInstance, inject, isVNode, reactive, ref, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5ListItemSelectionControl from './internal/Ui5ListItemSelectionControl.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5InputListItemMetadata } from './ui5InputListItemMetadata'
import { ui5ListBaseItemActionPressKey } from './ui5ListBaseActionContext'
import Ui5ListItemActions from './Ui5ListItemActions.vue'
import { createUi5ListItemBasePropertyApi, getListItemBaseMessage } from './ui5ListItemBaseApi'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5InputListItemProps>(), {
  visible: true,
  type: 'Inactive',
  unread: false,
  selected: false,
  counter: null,
  highlight: 'None',
  highlightText: '',
  navigated: false,
  ariaLabelledBy: () => [],
  label: null,
  labelTextDirection: 'Inherit',
  contentSize: 'L',
  tooltip: null,
})
const emit = defineEmits<{
  'tap': [event: Ui5ListItemBaseEvent<Ui5InputListItemPublicApi>]
  'detailTap': [event: Ui5ListItemBaseEvent<Ui5InputListItemPublicApi>]
  'press': [event: Ui5ListItemBaseEvent<Ui5InputListItemPublicApi>]
  'detailPress': [event: Ui5ListItemBaseEvent<Ui5InputListItemPublicApi>]
  'update:actions': [value: Ui5ListItemBaseActionNode[]]
  'update:label': [value: string | null]
  'update:labelTextDirection': [value: Ui5ListItemTextDirection]
  'update:contentSize': [value: Ui5InputListItemContentSize]
  'update:tooltip': [value: string | null]
  'update:visible': [value: boolean]
  'update:type': [value: NonNullable<Ui5InputListItemProps['type']>]
  'update:unread': [value: boolean]
  'update:selected': [value: boolean]
  'update:counter': [value: number | null]
  'update:highlight': [value: NonNullable<Ui5InputListItemProps['highlight']>]
  'update:highlightText': [value: string]
  'update:navigated': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
}>()

const slots = useSlots()
const contentOverride = shallowRef<VNode[] | null>(null)
function getContent() {
  return [...(contentOverride.value ?? slots.default?.() ?? [])]
}
function insertContent(node: VNode, index: number) {
  const next = getContent()
  next.splice(Math.max(0, Math.min(index, next.length)), 0, node)
  contentOverride.value = next
  return publicApi
}
function removeContent(node: VNode | number | string) {
  const next = getContent()
  const index = typeof node === 'number' ? node : next.findIndex(value => value === node || value.props?.id === node)
  if (index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  contentOverride.value = next
  return removed ?? null
}
function removeAllContent() {
  const removed = getContent()
  contentOverride.value = []
  return removed
}
const generatedId = useId()
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
function id() {
  return values.id || `ui5-input-list-item-${generatedId}`
}

const listBaseActionContext = inject(ui5ListBaseItemActionPressKey, null)
const localeLanguage = useUi5LocaleLanguage()

function isVisible() {
  return values.visible !== false
}
function getContentNodes() {
  return getContent().map((node) => {
    // InputListItemRenderer#renderInput: controls with an ariaLabelledBy association get the label id.
    if (!isVNode(node) || typeof node.type === 'string')
      return node
    const labelId = `${id()}-label`
    const current = node.props?.ariaLabelledBy ?? node.props?.['aria-labelledby']
    const ids = Array.isArray(current) ? current.map(String) : typeof current === 'string' ? current.split(/\s+/).filter(Boolean) : []
    if (!ids.includes(labelId))
      ids.push(labelId)
    return cloneVNode(node, { ariaLabelledBy: ids }, true)
  })
}

watch(() => ({ ...props }), next => Object.assign(values, next))

function getProperty(name: Ui5InputListItemProperty) {
  return (values[name] ?? (name === 'label' || name === 'tooltip' ? null : '')) as string | number | boolean | null
}

let publicApi!: Ui5InputListItemPublicApi
function setProperty(name: Ui5InputListItemProperty | Ui5ListItemBaseProperty, value: string | number | boolean | null) {
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}

function setAssociation(name: 'ariaLabelledBy', next: string[]) {
  values[name] = [...next]
  emit('update:ariaLabelledBy', [...next])
}

function getContentAnnouncement() {
  const contentText = root.value?.querySelector('.sapMILIDiv')?.textContent?.trim() ?? ''
  const announcement = [values.label, contentText].filter(Boolean)
  return announcement.join(' . ').trim()
}

const baseApi = createUi5ListItemBasePropertyApi(
  values,
  (name, value) => setProperty(name, value),
  () => publicApi,
  () => '',
  next => setAssociation('ariaLabelledBy', next),
  {},
  () => slots.actions?.() ?? [],
  (eventName, event) => emit(eventName as never, event as never),
  actions => emit('update:actions', actions),
)

function handleNavigationPress() {
  baseApi.fireTap()
  baseApi.firePress()
}

publicApi = {
  ...baseApi,
  getId: id,
  getDomRef: () => root.value,
  getMetadata: () => ui5InputListItemMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5InputListItemMetadata.isA(name),
  toString: () => `Element sap.m.InputListItem#${id()}`,
  getProperty,
  setProperty,
  getLabel: () => values.label,
  setLabel: value => setProperty('label', value),
  getLabelTextDirection: () => values.labelTextDirection,
  setLabelTextDirection: value => setProperty('labelTextDirection', value),
  getContentSize: () => values.contentSize,
  setContentSize: value => setProperty('contentSize', value),
  getTooltip: () => values.tooltip,
  setTooltip: value => setProperty('tooltip', value),
  getContent,
  insertContent,
  addContent: node => insertContent(node, getContent().length),
  removeContent,
  removeAllContent,
  destroyContent: () => {
    removeAllContent()
    return publicApi
  },
  getContentAnnouncement,
} as Ui5InputListItemPublicApi

defineExpose(withUi5ControlBase(publicApi, ui5InputListItemMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <li
    v-if="isVisible()"
    :id="id()"
    ref="root"
    class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBFocusable sapMILI"
    :class="{
      [`sapMLIBType${baseApi.getEffectiveType()}`]: (listBaseActionContext?.getItemActionCount() ?? -1) === -1 || !baseApi.getEffectiveType().startsWith('Detail'),
      sapMLIBSelected: values.selected,
      sapMLIBUnread: values.unread,
    }"
    role="listitem"
    tabindex="-1"
    :aria-labelledby="values.ariaLabelledBy.join(' ') || undefined"
    :title="values.tooltip || undefined"
    v-bind="$attrs"
  >
    <div v-if="values.highlight && values.highlight !== 'None'" class="sapMLIBHighlight" :class="`sapMLIBHighlight${values.highlight}`" />
    <Ui5ListItemSelectionControl :item-id="id()" position="leading" :selected="Boolean(values.selected)" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
    <div :id="`${id()}-content`" class="sapMLIBContent">
      <div :id="`${id()}-contentWrapper`" class="sapMILIContentWrapper" :class="`sapMILIContentWrapper${values.contentSize}`">
        <span v-if="values.label" :id="`${id()}-label`" class="sapMILILabel" :dir="values.labelTextDirection === 'Inherit' ? undefined : values.labelTextDirection.toLowerCase()">{{ values.label }}</span>
        <div class="sapMILIDiv sapMILI-CTX">
          <component :is="node" v-for="(node, index) in getContentNodes()" :key="node.key ?? index" />
        </div>
      </div>
    </div>
    <div v-if="values.counter" :id="`${id()}-counter`" class="sapMLIBCounter" :aria-label="getListItemBaseMessage(localeLanguage, 'LIST_ITEM_COUNTER').replace('{0}', String(values.counter))">
      {{ values.counter }}
    </div>
    <Ui5ListItemActions :id="id()" :actions="baseApi.getActions()" :list-item="publicApi" @navigate-press="handleNavigationPress" />
    <div v-if="values.navigated" class="sapMLIBNavigated" />
    <Ui5ListItemSelectionControl :item-id="id()" position="trailing" :selected="Boolean(values.selected)" :selectable="baseApi.isSelectable()" @select="baseApi.setSelected($event)" />
  </li>
  <span v-else :id="`${id()}-invisible`" class="sapUiInvisibleText" />
</template>
