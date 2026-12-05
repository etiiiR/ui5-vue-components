<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ObjectMarkerAccessibilityInfo, Ui5ObjectMarkerPressEvent, Ui5ObjectMarkerPressHandler, Ui5ObjectMarkerProperty, Ui5ObjectMarkerProps, Ui5ObjectMarkerPublicApi, Ui5ObjectMarkerType } from './ui5ObjectMarker'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Link from './Ui5Link.vue'
import { ui5ObjectMarkerMetadata } from './ui5ObjectMarkerMetadata'
import { ui5StandaloneMessages } from './ui5StandaloneMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ObjectMarkerProps>(), {
  type: null,
  reactiveAreaMode: 'Inline',
  visibility: null,
  additionalInfo: '',
  visible: true,
  tooltip: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
})
const emit = defineEmits<{
  'update:type': [value: Ui5ObjectMarkerType | null]
  'update:reactiveAreaMode': [value: Ui5ObjectMarkerProps['reactiveAreaMode']]
  'update:visibility': [value: Ui5ObjectMarkerProps['visibility']]
  'update:additionalInfo': [value: string]
  'update:visible': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:ariaLabelledBy': [value: string[]]
  'update:ariaDescribedBy': [value: string[]]
  'press': [event: Ui5ObjectMarkerPressEvent]
}>()

const generatedId = useId()
const messages = useUi5Messages(ui5StandaloneMessages)
const values = reactive({ ...props })
const root = ref<HTMLElement | null>(null)
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const isLarge = ref(typeof window === 'undefined' ? true : window.innerWidth > 600)
const pressHandlers: Array<{ handler: Ui5ObjectMarkerPressHandler, data?: unknown, listener: unknown }> = []
const instance = getCurrentInstance()
const listenerVersion = ref(0)
watch(() => ({ ...props, ariaLabelledBy: [...props.ariaLabelledBy], ariaDescribedBy: [...props.ariaDescribedBy] }), (value) => {
  Object.assign(values, value)
  tooltipValue.value = toRawTooltip(value.tooltip ?? null)
})
watch(() => props.layoutData, value => layoutDataValue.value = toRaw(value ?? null))
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')
const id = computed(() => values.id || `ui5-object-marker-${generatedId}`)
const marker = computed(() => {
  const type = values.type
  const labels: Record<Ui5ObjectMarkerType, string> = {
    Flagged: messages.value.objectMarkerFlagged,
    Favorite: messages.value.objectMarkerFavorite,
    Draft: messages.value.objectMarkerDraft,
    Locked: messages.value.objectMarkerLocked,
    LockedBy: values.additionalInfo ? formatUi5Message(messages.value.objectMarkerLockedBy, values.additionalInfo) : messages.value.objectMarkerLockedByOther,
    Unsaved: messages.value.objectMarkerUnsaved,
    UnsavedBy: values.additionalInfo ? formatUi5Message(messages.value.objectMarkerUnsavedBy, values.additionalInfo) : messages.value.objectMarkerUnsavedByOther,
  }
  const map: Record<Ui5ObjectMarkerType, { icon: string, text: string, smallIcon: boolean, largeIcon: boolean, smallText: boolean, largeText: boolean }> = {
    Flagged: { icon: 'flag', text: labels.Flagged, smallIcon: true, largeIcon: true, smallText: false, largeText: false },
    Favorite: { icon: 'favorite', text: labels.Favorite, smallIcon: true, largeIcon: true, smallText: false, largeText: false },
    Draft: { icon: 'request', text: labels.Draft, smallIcon: false, largeIcon: false, smallText: true, largeText: true },
    Locked: { icon: 'private', text: labels.Locked, smallIcon: true, largeIcon: true, smallText: false, largeText: true },
    Unsaved: { icon: 'user-edit', text: labels.Unsaved, smallIcon: true, largeIcon: true, smallText: false, largeText: true },
    LockedBy: { icon: 'private', text: labels.LockedBy, smallIcon: true, largeIcon: true, smallText: false, largeText: true },
    UnsavedBy: { icon: 'user-edit', text: labels.UnsavedBy, smallIcon: true, largeIcon: true, smallText: false, largeText: true },
  }
  return type ? map[type] : null
})
const icon = computed(() => marker.value ? sapIconRegistry[marker.value.icon] : undefined)
const iconVisible = computed(() => Boolean(marker.value && (values.visibility === 'IconOnly' || values.visibility === 'IconAndText' || (values.visibility !== 'TextOnly' && (isLarge.value ? marker.value.largeIcon : marker.value.smallIcon)))))
const textVisible = computed(() => Boolean(marker.value && (values.visibility === 'TextOnly' || values.visibility === 'IconAndText' || (values.visibility !== 'IconOnly' && (isLarge.value ? marker.value.largeText : marker.value.smallText)))))
const iconOnly = computed(() => iconVisible.value && !textVisible.value)
const interactive = computed(() => {
  return listenerVersion.value >= 0 && (pressHandlers.length > 0 || Boolean(instance?.vnode.props?.onPress))
})
const label = computed(() => marker.value?.text ?? '')
const accessibleLabel = computed(() => tooltipText.value || label.value)
function onResize() {
  isLarge.value = window.innerWidth > 600
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
function getProperty(name: Ui5ObjectMarkerProperty) {
  return name === 'tooltip' ? tooltipValue.value : values[name] as string | boolean | Ui5ElementTooltip
}
let publicApi!: Ui5ObjectMarkerPublicApi
function setProperty(name: Ui5ObjectMarkerProperty, value: string | boolean | Ui5ElementTooltip) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  Object.assign(values, { [name]: value })
  emit(`update:${name}` as never, value as never)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = toRawTooltip(value)
  values.tooltip = getTooltipAsString(tooltipValue.value) ?? null
  emit('update:tooltip', tooltipValue.value)
  return publicApi
}
function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return publicApi
}
function updateAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string[]) {
  values[name] = value
  emit(`update:${name}` as never, [...value] as never)
}
function addAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  return (id: string) => {
    const value = values[name]
    if (!value.includes(id))
      updateAssociation(name, [...value, id])
    return publicApi
  }
}
function clearAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string[]) {
  updateAssociation(name, [])
  return value
}
function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | number) {
  const current = values[name]
  const index = typeof value === 'number' ? value : current.indexOf(value)
  if (index < 0 || index >= current.length) {
    return null
  }
  const [removed] = current.splice(index, 1)
  emit(`update:${name}` as never, [...current] as never)
  return removed
}
function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutDataValue.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectMarker`)
}
function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip' && name !== 'layoutData')
    return null
  const current = name === 'tooltip' ? tooltipValue.value : layoutDataValue.value
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip') {
    setTooltip(null)
  }
  else {
    setLayoutData(null)
  }
  return current
}
function destroyAggregation(name: string) {
  if (name === 'tooltip') {
    setTooltip(null)
  }
  else if (name === 'layoutData') {
    const value = removeAggregation(name) as { destroy?: () => unknown } | null
    value?.destroy?.()
  }
  return publicApi
}
function firePress(event?: MouseEvent | KeyboardEvent) {
  const payload = { type: values.type, originalEvent: event ?? new MouseEvent('click') }
  emit('press', payload)
  for (const entry of [...pressHandlers])
    entry.handler.call(entry.listener, payload, entry.data)
  return publicApi
}
function attachPress(...args: [Ui5ObjectMarkerPressHandler, unknown?] | [unknown, Ui5ObjectMarkerPressHandler, unknown?]) {
  const [first, second, third] = args
  const handler = (typeof first === 'function' ? first : second) as Ui5ObjectMarkerPressHandler
  const data = typeof first === 'function' ? undefined : first
  const requestedListener = typeof first === 'function' ? second : third
  const listener = requestedListener ?? publicApi
  if (!pressHandlers.some(entry => entry.handler === handler && entry.listener === listener))
    pressHandlers.push({ handler, data, listener })
  listenerVersion.value++
  return publicApi
}
function detachPress(handler: Ui5ObjectMarkerPressHandler, requestedListener?: unknown) {
  const listener = requestedListener ?? publicApi
  const index = pressHandlers.findIndex(entry => entry.handler === handler && entry.listener === listener)
  if (index >= 0)
    pressHandlers.splice(index, 1)
  listenerVersion.value++
  return publicApi
}
function onActivate(event: MouseEvent | KeyboardEvent) {
  firePress(event)
}
function onIconKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    firePress(event)
  }
}
function getAccessibilityInfo(): Ui5ObjectMarkerAccessibilityInfo {
  return { type: marker.value ? 'Object Marker' : '', description: label.value, focusable: interactive.value }
}
publicApi = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ObjectMarkerMetadata,
  isA: name => ui5ObjectMarkerMetadata.isA(name),
  toString: () => `Element sap.m.ObjectMarker#${id.value}`,
  getProperty,
  setProperty,
  getType: () => values.type,
  setType: value => setProperty('type', value),
  getReactiveAreaMode: () => values.reactiveAreaMode,
  setReactiveAreaMode: value => setProperty('reactiveAreaMode', value),
  getVisibility: () => values.visibility,
  setVisibility: value => setProperty('visibility', value),
  getAdditionalInfo: () => values.additionalInfo,
  setAdditionalInfo: value => setProperty('additionalInfo', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getTooltip: () => tooltipValue.value,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? (tooltipValue.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getAriaLabelledBy: () => [...values.ariaLabelledBy],
  addAriaLabelledBy: addAssociation('ariaLabelledBy'),
  removeAriaLabelledBy: value => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => clearAssociation('ariaLabelledBy', [...values.ariaLabelledBy]),
  getAriaDescribedBy: () => [...values.ariaDescribedBy],
  addAriaDescribedBy: addAssociation('ariaDescribedBy'),
  removeAriaDescribedBy: value => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => clearAssociation('ariaDescribedBy', [...values.ariaDescribedBy]),
  getAccessibilityInfo,
  attachPress: attachPress as Ui5ObjectMarkerPublicApi['attachPress'],
  detachPress,
  firePress,
}
defineExpose(withUi5ControlBase(publicApi, ui5ObjectMarkerMetadata, { instance }))
</script>

<template>
  <span
    v-if="values.visible && marker"
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMObjectMarker"
    :class="{ sapMObjectMarkerIcon: iconVisible, sapMObjectMarkerText: textVisible, sapMLnkLargeReactiveArea: interactive && values.reactiveAreaMode === 'Overlay' && (values.type === 'Flagged' || values.type === 'Favorite') }"
    :title="tooltipText || (iconOnly ? label : undefined) || undefined"
  >
    <Ui5Link
      v-if="interactive && !iconOnly"
      :id="`${id}-link`"
      :text="textVisible ? label : ''"
      :icon="iconVisible ? `sap-icon://${marker?.icon}` : ''"
      :tooltip="iconOnly ? accessibleLabel : null"
      :aria-labelled-by="values.ariaLabelledBy"
      :aria-describedby="values.ariaDescribedBy"
      :class="{ sapMObjectMarkerActiveIconOnly: iconOnly }"
      wrapping
      @press="onActivate"
    />
    <span
      v-else-if="interactive && iconOnly"
      :id="`${id}-link-icon`"
      class="sapUiIcon sapMObjectMarkerActiveIconOnly"
      :class="{ sapUiIconMirrorInRTL: icon && !icon.suppressMirroring }"
      :data-sap-ui-icon-content="icon?.content"
      :title="accessibleLabel || undefined"
      :aria-labelledby="values.ariaLabelledBy.join(' ') || undefined"
      :aria-describedby="values.ariaDescribedBy.join(' ') || undefined"
      role="button"
      tabindex="0"
      style="font-family:'SAP-icons'"
      @click="onActivate"
      @keydown="onIconKeydown"
    />
    <span
      v-else-if="iconOnly"
      :id="`${id}-text-icon`"
      class="sapUiIcon"
      :class="{ sapUiIconMirrorInRTL: icon && !icon.suppressMirroring }"
      :data-sap-ui-icon-content="icon?.content"
      :title="accessibleLabel || undefined"
      aria-hidden="true"
      style="font-family:'SAP-icons'"
    />
    <span
      v-else
      :id="`${id}-text`"
      class="sapMText sapUiSelectable sapMTextBreakWord sapMTextMaxWidth"
      dir="auto"
      :aria-labelledby="values.ariaLabelledBy.join(' ') || undefined"
      :aria-describedby="values.ariaDescribedBy.join(' ') || undefined"
    ><span v-if="iconVisible" class="sapUiIcon" :class="{ sapUiIconMirrorInRTL: icon && !icon.suppressMirroring }" :data-sap-ui-icon-content="icon?.content" role="presentation" aria-hidden="true" style="font-family:'SAP-icons'" />{{ textVisible ? label : '' }}</span>
  </span>
</template>

<style>
.sapMObjectMarker {
  display: inline-block;
}
.sapMObjectMarker .sapUiIcon {
  font-size: 1rem;
  color: var(--sapContent_MarkerIconColor);
}
.sapMObjectMarker .sapUiIcon::before {
  vertical-align: middle;
}
.sapMObjectMarker .sapMLnk {
  overflow: visible;
  padding-bottom: 1px;
}
.sapMObjectMarker .sapMText {
  color: var(--sapContent_LabelColor);
}
.sapMObjectMarker.sapMObjectMarkerIcon.sapMObjectMarkerText .sapUiIcon {
  margin-right: 0.25rem;
}
.sapUiTableCellInner .sapMObjectMarkerIcon .sapMText,
.sapMListTbl .sapMObjectMarkerIcon .sapMText {
  padding-top: 0;
}
.sapUiTableCellInner .sapMObjectMarkerIcon .sapUiIcon::before,
.sapMListTbl .sapMObjectMarkerIcon .sapUiIcon::before {
  vertical-align: inherit;
}
.sapUiTableCellInner .sapMObjectMarkerIcon .sapUiIcon {
  margin-top: 0.0625rem;
}
.sapMListTbl .sapMObjectMarker {
  word-break: break-all;
}
</style>
