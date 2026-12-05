<script setup lang="ts">
import type { PropType, VNode } from 'vue'
import type { Ui5MenuItemPressEvent, Ui5MenuItemPressEventHandler, Ui5MenuItemProps, Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import { computed, getCurrentInstance, inject, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5MenuItemSelectionModeKey } from './ui5MenuItem'
import { ui5MenuItemMetadata } from './ui5MenuItemMetadata'

defineOptions({ inheritAttrs: false })
const props = defineProps({
  id: { type: String, default: undefined },
  text: { type: String, default: '' },
  icon: { type: String as PropType<string | null>, default: null },
  enabled: { type: Boolean, default: true },
  visible: { type: Boolean, default: true },
  selected: { type: Boolean, default: false },
  shortcutText: { type: String, default: '' },
  startsSection: { type: Boolean, default: false },
  textDirection: { type: String as PropType<Ui5MenuItemProps['textDirection']>, default: 'Inherit' },
  itemKey: { type: String as PropType<string | null>, default: null },
  tabIndex: { type: Number, default: 0 },
  items: { type: Array as PropType<Ui5MenuItemSettings[]>, default: () => [] },
  endContent: { type: Array as PropType<VNode[]>, default: () => [] },
  ariaDescribedBy: { type: Array as PropType<Array<string | { getId: () => string }>>, default: () => [] },
  tooltip: { type: String as PropType<string | null>, default: null },
})
const emit = defineEmits<{ 'update:text': [value: string], 'update:icon': [value: string], 'update:enabled': [value: boolean], 'update:visible': [value: boolean], 'update:selected': [value: boolean], 'update:shortcutText': [value: string], 'update:startsSection': [value: boolean], 'update:textDirection': [value: Ui5MenuItemProps['textDirection']], 'update:key': [value: string], 'update:items': [value: Ui5MenuItemSettings[]], 'update:endContent': [value: VNode[]], 'update:ariaDescribedBy': [value: Array<string | { getId: () => string }>], 'update:tooltip': [value: string], 'press': [event: Ui5MenuItemPressEvent] }>()

const uid = useId()
const root = ref<HTMLElement | null>(null)
const currentText = ref(props.text as string)
const currentIcon = ref(props.icon as string | null)
const currentEnabled = ref(props.enabled)
const currentVisible = ref(props.visible)
const currentSelected = ref(props.selected)
const currentShortcutText = ref(props.shortcutText)
const currentStartsSection = ref(props.startsSection)
const currentTextDirection = ref<NonNullable<Ui5MenuItemProps['textDirection']>>(props.textDirection as NonNullable<Ui5MenuItemProps['textDirection']> ?? 'Inherit')
const currentKey = ref(props.itemKey as string | null)
const currentItems = shallowRef([...props.items])
const slots = useSlots()
const endContentOverride = shallowRef<VNode[] | null>(null)
watch(() => props.endContent, value => endContentOverride.value = value.length ? [...value] : null)
function getEndContent() {
  return [...(endContentOverride.value ?? (props.endContent.length ? props.endContent : slots.endContent?.() ?? []))]
}
function setEndContent(value: VNode[]) {
  endContentOverride.value = value
  emit('update:endContent', [...value])
  return api
}
function insertEndContent(node: VNode, index: number) {
  const nodes = getEndContent()
  nodes.splice(Math.max(0, Math.min(index, nodes.length)), 0, node)
  return setEndContent(nodes)
}
function removeEndContent(node: VNode | number | string) {
  const nodes = getEndContent()
  const index = typeof node === 'number' ? node : nodes.findIndex(value => value === node || value.props?.id === node)
  if (index < 0 || index >= nodes.length)
    return null
  const [removed] = nodes.splice(index, 1)
  setEndContent(nodes)
  return removed ?? null
}
function removeAllEndContent() {
  const removed = getEndContent()
  setEndContent([])
  return removed
}
const currentDescribedBy = shallowRef([...props.ariaDescribedBy])
const currentTooltip = ref(props.tooltip as string | null)
const listeners = new Set<{ handler: Ui5MenuItemPressEventHandler, listener?: unknown }>()
const selectionMode = inject(ui5MenuItemSelectionModeKey, 'None')
watch(() => props.text, value => currentText.value = value ?? '')
watch(() => props.icon, value => currentIcon.value = value ?? null)
watch(() => props.enabled, value => currentEnabled.value = value)
watch(() => props.visible, value => currentVisible.value = value)
watch(() => props.selected, value => currentSelected.value = value)
watch(() => props.shortcutText, value => currentShortcutText.value = value ?? '')
watch(() => props.startsSection, value => currentStartsSection.value = value)
watch(() => props.textDirection, value => currentTextDirection.value = value ?? 'Inherit')
watch(() => props.itemKey, value => currentKey.value = value ?? null)
watch(() => props.items, value => currentItems.value = [...value])
watch(() => props.ariaDescribedBy, value => currentDescribedBy.value = [...value])
watch(() => props.tooltip, value => currentTooltip.value = value ?? null)

const controlId = computed(() => props.id || `ui5-menu-item-${uid}`)
const hasSubmenu = computed(() => currentItems.value.some(item => item.visible !== false))
const describedBy = computed(() => currentDescribedBy.value.map(associationId).filter(Boolean).join(' ') || undefined)
const iconContent = computed(() => {
  const uri = currentIcon.value ?? ''
  const name = uri.startsWith('sap-icon://') ? uri.slice('sap-icon://'.length) : ''
  return name ? sapIconRegistry[name]?.content ?? '' : ''
})
const iconMirrorsInRtl = computed(() => {
  const uri = currentIcon.value ?? ''
  const name = uri.startsWith('sap-icon://') ? uri.slice('sap-icon://'.length) : ''
  return name ? !sapIconRegistry[name]?.suppressMirroring : false
})
const hasImageIcon = computed(() => Boolean(currentIcon.value && !currentIcon.value.startsWith('sap-icon://')))
const accessibleRole = computed(() => selectionMode === 'SingleSelect' ? 'menuitemradio' : selectionMode === 'MultiSelect' ? 'menuitemcheckbox' : 'menuitem')
const showSelectionMark = computed(() => currentSelected.value && selectionMode !== 'None')
const textDirection = computed(() => currentTextDirection.value === 'Inherit' ? undefined : currentTextDirection.value.toLowerCase())
let api!: Ui5MenuItemPublicApi

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value?.getId?.() ?? ''
}

function setValue(name: 'text' | 'icon' | 'enabled' | 'visible' | 'selected' | 'shortcutText' | 'startsSection' | 'textDirection' | 'key', value: unknown) {
  switch (name) {
    case 'text':
      currentText.value = String(value ?? '')
      emit('update:text', currentText.value)
      break
    case 'icon':
      currentIcon.value = value ? String(value) : null
      emit('update:icon', currentIcon.value ?? '')
      break
    case 'enabled':
      currentEnabled.value = Boolean(value)
      emit('update:enabled', currentEnabled.value)
      break
    case 'visible':
      currentVisible.value = Boolean(value)
      emit('update:visible', currentVisible.value)
      break
    case 'selected':
      currentSelected.value = Boolean(value)
      emit('update:selected', currentSelected.value)
      break
    case 'shortcutText':
      currentShortcutText.value = String(value ?? '')
      emit('update:shortcutText', currentShortcutText.value)
      break
    case 'startsSection':
      currentStartsSection.value = Boolean(value)
      emit('update:startsSection', currentStartsSection.value)
      break
    case 'textDirection':
      currentTextDirection.value = value === 'RTL' || value === 'LTR' ? value : 'Inherit'
      emit('update:textDirection', currentTextDirection.value)
      break
    case 'key':
      currentKey.value = value ? String(value) : null
      emit('update:key', currentKey.value ?? '')
      break
  }
  return api
}

function setItems(value: Ui5MenuItemSettings[]) {
  currentItems.value = [...value]
  emit('update:items', currentItems.value)
  return api
}

function addItem(value: Ui5MenuItemSettings) {
  return setItems([...currentItems.value, value])
}

function insertItem(value: Ui5MenuItemSettings, index: number) {
  const next = [...currentItems.value]
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index))), 0, value)
  return setItems(next)
}

function itemIndex(value: Ui5MenuItemSettings | number) {
  return typeof value === 'number' ? Math.trunc(value) : currentItems.value.indexOf(value)
}

function removeItem(value: Ui5MenuItemSettings | number) {
  const index = itemIndex(value)
  if (index < 0 || index >= currentItems.value.length)
    return null
  const next = [...currentItems.value]
  const [removed] = next.splice(index, 1)
  setItems(next)
  return removed ?? null
}

function removeAllItems() {
  const removed = [...currentItems.value]
  setItems([])
  return removed
}

function addAriaDescribedBy(value: string | { getId: () => string }) {
  if (!currentDescribedBy.value.some(item => associationId(item) === associationId(value))) {
    currentDescribedBy.value = [...currentDescribedBy.value, value]
    emit('update:ariaDescribedBy', currentDescribedBy.value)
  }
  return api
}

function removeAriaDescribedBy(value: string | { getId: () => string } | number) {
  const index = typeof value === 'number' ? value : currentDescribedBy.value.findIndex(item => associationId(item) === associationId(value))
  if (index < 0 || index >= currentDescribedBy.value.length)
    return null
  const next = [...currentDescribedBy.value]
  const [removed] = next.splice(index, 1)
  currentDescribedBy.value = next
  emit('update:ariaDescribedBy', next)
  return removed ? associationId(removed) : null
}

function makePressEvent(): Ui5MenuItemPressEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return { type: 'press', target: api, parameters, getId: () => 'press', getSource: () => api, getParameter: () => undefined, getParameters: () => parameters }
}

function firePress() {
  if (!currentEnabled.value)
    return api
  const event = makePressEvent()
  emit('press', event)
  for (const { handler, listener } of listeners)
    handler.call(listener, event)
  return api
}

function attachPress(handler: Ui5MenuItemPressEventHandler, listener?: unknown) {
  listeners.add({ handler, listener })
  return api
}

function detachPress(handler: Ui5MenuItemPressEventHandler, listener?: unknown) {
  for (const entry of listeners) {
    if (entry.handler === handler && entry.listener === listener)
      listeners.delete(entry)
  }
  return api
}

function getProperty(name: Parameters<Ui5MenuItemPublicApi['getProperty']>[0]) {
  return ({ text: currentText.value, icon: currentIcon.value, enabled: currentEnabled.value, visible: currentVisible.value, selected: currentSelected.value, shortcutText: currentShortcutText.value, startsSection: currentStartsSection.value, textDirection: currentTextDirection.value, key: currentKey.value })[name]
}

function setProperty(name: Parameters<Ui5MenuItemPublicApi['setProperty']>[0], value: unknown) {
  return setValue(name, value)
}

api = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getText: () => currentText.value,
  setText: value => setValue('text', value),
  getIcon: () => currentIcon.value ?? '',
  setIcon: value => setValue('icon', value),
  getEnabled: () => currentEnabled.value,
  setEnabled: value => setValue('enabled', value),
  getVisible: () => currentVisible.value,
  setVisible: value => setValue('visible', value),
  getSelected: () => currentSelected.value,
  setSelected: value => setValue('selected', value),
  getShortcutText: () => currentShortcutText.value,
  setShortcutText: value => setValue('shortcutText', value),
  getStartsSection: () => currentStartsSection.value,
  setStartsSection: value => setValue('startsSection', value),
  getTextDirection: () => currentTextDirection.value,
  setTextDirection: value => setValue('textDirection', value),
  getKey: () => currentKey.value ?? '',
  setKey: value => setValue('key', value),
  getItems: () => currentItems.value,
  setItems,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  indexOfItem: value => currentItems.value.indexOf(value),
  getEndContent,
  addEndContent: node => insertEndContent(node, getEndContent().length),
  insertEndContent,
  removeEndContent,
  removeAllEndContent,
  destroyEndContent: () => setEndContent([]),
  removeAllAriaDescribedBy: () => {
    const removed = currentDescribedBy.value.map(associationId)
    currentDescribedBy.value = []
    emit('update:ariaDescribedBy', [])
    return removed
  },
  getAriaDescribedBy: () => currentDescribedBy.value,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  getTooltip: () => currentTooltip.value ?? '',
  setTooltip: (value) => {
    currentTooltip.value = value
    emit('update:tooltip', value ?? '')
    return api
  },
  isInteractive: () => true,
  isFocusable: () => currentVisible.value,
  isCountable: () => currentVisible.value,
  firePress,
  attachPress,
  detachPress,
  getProperty,
  setProperty,
  getMetadata: () => ui5MenuItemMetadata,
  isA: name => ui5MenuItemMetadata.isA(name),
  toString: () => `Element sap.m.MenuItem#${controlId.value}`,
}
defineExpose(withUi5ControlBase(api, ui5MenuItemMetadata, { instance: getCurrentInstance() }))

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    firePress()
  }
}
</script>

<template>
  <span v-if="!currentVisible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
  <li
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMMenuItem"
    :class="{ sapMMenuItemDisabled: !currentEnabled }"
    :tabindex="currentVisible ? tabIndex : undefined"
    :role="accessibleRole"
    :aria-disabled="!currentEnabled ? 'true' : undefined"
    :aria-checked="selectionMode !== 'None' ? currentSelected : undefined"
    :aria-labelledby="`${controlId}-txt`"
    :aria-describedby="describedBy"
    :aria-keyshortcuts="currentShortcutText || undefined"
    :aria-haspopup="hasSubmenu ? 'menu' : undefined"
    :title="currentTooltip || undefined"
    :dir="textDirection"
    @click="firePress"
    @keydown="onKeydown"
  >
    <div class="sapMMenuItemIcon">
      <img v-if="hasImageIcon" class="sapMImg" :src="currentIcon ?? undefined" alt="" aria-hidden="true">
      <span v-else-if="iconContent" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: iconMirrorsInRtl }" style="font-family:SAP-icons" :data-sap-ui-icon-content="iconContent" aria-hidden="true" />
    </div>
    <div :id="`${controlId}-txt`" class="sapMMenuItemText">
      {{ currentText }}
    </div>
    <template v-if="hasSubmenu">
      <div class="sapMMenuItemSubMenu">
        <div class="sapUiIconMirrorInRTL" />
      </div>
    </template>
    <template v-else>
      <div v-if="currentShortcutText" :id="`${controlId}-scuttxt`" class="sapMMenuItemShortcut">
        {{ currentShortcutText }}
      </div>
      <div v-if="getEndContent().length" :id="`${controlId}-endContent`" class="sapMMenuEndContent">
        <slot v-if="endContentOverride === null && !props.endContent.length" name="endContent" />
        <component :is="node" v-for="(node, index) in endContentOverride ?? props.endContent" v-else :key="node.key ?? index" />
      </div>
      <div v-if="showSelectionMark" :id="`${controlId}-sel`" class="sapMMenuItemSelected" />
    </template>
  </li>
</template>
