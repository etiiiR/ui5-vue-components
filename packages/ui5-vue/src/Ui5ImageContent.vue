<script setup lang="ts">
import type { ComponentInternalInstance, VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ImageContentAssociationValue, Ui5ImageContentPressEvent, Ui5ImageContentPressHandler, Ui5ImageContentProps, Ui5ImageContentPublicApi } from './ui5ImageContent'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { computed, getCurrentInstance, onBeforeMount, onBeforeUpdate, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5ImageContentMetadata } from './ui5ImageContentMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ImageContentProps>(), {
  id: undefined,
  visible: true,
  src: null,
  description: null,
  tooltip: null,
})
const emit = defineEmits<{ 'press': [event: Ui5ImageContentPressEvent], 'update:visible': [value: boolean], 'update:src': [value: string | null], 'update:description': [value: string | null], 'update:tooltip': [value: Ui5ElementTooltip], 'update:ariaLabelledBy': [value: Ui5ImageContentAssociationValue[]], 'update:ariaDescribedBy': [value: Ui5ImageContentAssociationValue[]], 'update:layoutData': [value: unknown] }>()
const instance = getCurrentInstance()
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const visible = ref(props.visible)
const source = ref(props.src)
const description = ref(props.description)
const tooltip = shallowRef<Ui5ElementTooltip>(props.description ? props.description.trim() : null)
const labelledBy = ref([...(props.ariaLabelledBy ?? [])])
const describedBy = ref([...(props.ariaDescribedBy ?? [])])
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const imageFailed = ref(false)
const hasVuePressListener = ref(Boolean(instance?.vnode.props?.onPress))
const pressListeners: Array<{ handler: Ui5ImageContentPressHandler, listener?: unknown, data?: unknown }> = []
const pressListenerCount = ref(0)
const controlId = computed(() => props.id || `ui5-image-content-${generatedId}`)
const icon = computed(() => source.value?.startsWith('sap-icon://') ? sapIconRegistry[source.value.slice('sap-icon://'.length)] : undefined)
const imageUrl = computed(() => source.value && !source.value.startsWith('sap-icon://') ? source.value : undefined)
const hasPressHandler = computed(() => hasVuePressListener.value || pressListenerCount.value > 0)
const altText = computed(() => description.value || (source.value?.startsWith('sap-icon://') ? source.value.slice('sap-icon://'.length).replaceAll('-', ' ') : ''))
const tooltipText = computed(() => getTooltipText(tooltip.value) || '')

function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}

watch(() => props.src, value => source.value = value)
watch(source, () => imageFailed.value = false)
watch(() => props.visible, value => visible.value = value)
watch(() => props.ariaLabelledBy, value => labelledBy.value = [...(value ?? [])])
watch(() => props.ariaDescribedBy, value => describedBy.value = [...(value ?? [])])
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
watch(() => props.description, (value) => {
  description.value = value
  tooltip.value = value ? value.trim() : null
})
function syncTooltipFromDescription() {
  tooltip.value = description.value ? description.value.trim() : null
}
onBeforeMount(syncTooltipFromDescription)
onBeforeUpdate(() => {
  syncTooltipFromDescription()
  const pendingInstance = instance as (ComponentInternalInstance & { next?: VNode }) | null
  const nextProps = pendingInstance?.next?.props ?? instance?.vnode.props
  hasVuePressListener.value = Boolean(nextProps?.onPress)
})

let publicApi!: Ui5ImageContentPublicApi

function setSrc(value: string | null) {
  source.value = value
  emit('update:src', value)
  return publicApi
}
function setDescription(value: string | null) {
  description.value = value
  tooltip.value = value ? value.trim() : null
  emit('update:description', value)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltip.value = toRawTooltip(value)
  emit('update:tooltip', value)
  return publicApi
}
function setVisible(value: boolean) {
  visible.value = value
  emit('update:visible', value)
  return publicApi
}
function associationId(value: Ui5ImageContentAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}
function addAssociation(target: typeof labelledBy, value: Ui5ImageContentAssociationValue, eventName: 'update:ariaLabelledBy' | 'update:ariaDescribedBy') {
  const id = associationId(value)
  if (!target.value.some(item => associationId(item) === id)) {
    target.value.push(value)
    if (eventName === 'update:ariaLabelledBy')
      emit('update:ariaLabelledBy', [...target.value])
    else
      emit('update:ariaDescribedBy', [...target.value])
  }
  return publicApi
}
function removeAssociation(target: typeof labelledBy, value: number | Ui5ImageContentAssociationValue, eventName: 'update:ariaLabelledBy' | 'update:ariaDescribedBy') {
  const index = typeof value === 'number' ? value : target.value.findIndex(item => associationId(item) === associationId(value))
  if (index < 0 || index >= target.value.length)
    return null
  const [removed] = target.value.splice(index, 1)
  if (eventName === 'update:ariaLabelledBy')
    emit('update:ariaLabelledBy', [...target.value])
  else
    emit('update:ariaDescribedBy', [...target.value])
  return associationId(removed)
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return publicApi
}
function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'tooltip')
    return tooltip.value
  if (name === 'layoutData')
    return layoutData.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ImageContent`)
}
function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip' && name !== 'layoutData')
    return null
  const current = name === 'tooltip' ? tooltip.value : layoutData.value
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip')
    setTooltip(null)
  else
    setLayoutData(null)
  return current
}
function destroyAggregation(name: string) {
  if (name === 'tooltip') {
    setTooltip(null)
  }
  else if (name === 'layoutData') {
    const removed = removeAggregation(name) as { destroy?: () => unknown } | null
    removed?.destroy?.()
  }
  return publicApi
}
function makePressEvent(): Ui5ImageContentPressEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return {
    type: 'press',
    target: publicApi,
    parameters,
    getId: () => 'press',
    getSource: () => publicApi,
    getParameter: () => undefined,
    getParameters: () => parameters,
  }
}
function firePress() {
  const event = makePressEvent()
  for (const item of [...pressListeners])
    item.handler.call(item.listener ?? publicApi, event, item.data)
  emit('press', event)
  return publicApi
}
function attachPress(...args: [Ui5ImageContentPressHandler, unknown?] | [unknown, Ui5ImageContentPressHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5ImageContentPressHandler : handlerOrListener as Ui5ImageContentPressHandler
  pressListeners.push({ handler, listener: typeof dataOrHandler === 'function' ? handlerOrListener : listener, data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler })
  pressListenerCount.value = pressListeners.length
  return publicApi
}
function detachPress(handler: Ui5ImageContentPressHandler, listener?: unknown) {
  const index = pressListeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0) {
    pressListeners.splice(index, 1)
    pressListenerCount.value = pressListeners.length
  }
  return publicApi
}
function getProperty(name: 'visible' | 'src' | 'description' | 'tooltip'): boolean | string | null {
  if (name === 'visible')
    return visible.value
  if (name === 'src')
    return source.value
  if (name === 'description')
    return description.value
  return getTooltipAsString(tooltip.value) ?? null
}
function setProperty(name: 'visible' | 'src' | 'description' | 'tooltip', value: boolean | string | null) {
  if (name === 'visible')
    return setVisible(value == null ? true : Boolean(value))
  if (name === 'src')
    return setSrc(value as string | null)
  if (name === 'description')
    return setDescription(value as string | null)
  return setTooltip(value as string | null)
}
function onKeydown(event: KeyboardEvent) {
  if (hasPressHandler.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    firePress()
  }
}
function onImageError() {
  imageFailed.value = true
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => visible.value ? root.value : null,
  getVisible: () => visible.value,
  setVisible,
  getMetadata: () => ui5ImageContentMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5ImageContentMetadata.isA(name),
  toString: () => `Element sap.m.ImageContent#${controlId.value}`,
  getAccessibilityInfo: () => ({ role: hasPressHandler.value ? 'button' : 'img', type: 'Image Content', description: altText.value, focusable: hasPressHandler.value, enabled: true }),
  getSrc: () => source.value,
  setSrc,
  getDescription: () => description.value,
  setDescription,
  getAltText: () => altText.value,
  getTooltip: () => tooltip.value,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value) ?? (tooltip.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(tooltip.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getAriaLabelledBy: () => labelledBy.value.map(associationId),
  addAriaLabelledBy: value => addAssociation(labelledBy, value, 'update:ariaLabelledBy'),
  removeAriaLabelledBy: value => removeAssociation(labelledBy, value, 'update:ariaLabelledBy'),
  removeAllAriaLabelledBy: () => {
    const removed = labelledBy.value.map(associationId)
    labelledBy.value = []
    emit('update:ariaLabelledBy', [])
    return removed
  },
  getAriaDescribedBy: () => describedBy.value.map(associationId),
  addAriaDescribedBy: value => addAssociation(describedBy, value, 'update:ariaDescribedBy'),
  removeAriaDescribedBy: value => removeAssociation(describedBy, value, 'update:ariaDescribedBy'),
  removeAllAriaDescribedBy: () => {
    const removed = describedBy.value.map(associationId)
    describedBy.value = []
    emit('update:ariaDescribedBy', [])
    return removed
  },
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getProperty,
  setProperty,
  firePress,
  attachPress: attachPress as Ui5ImageContentPublicApi['attachPress'],
  detachPress,
} as Ui5ImageContentPublicApi

defineExpose(withUi5ControlBase(publicApi, ui5ImageContentMetadata, { instance }))
</script>

<template>
  <span
    v-if="!visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMImageContent"
    :class="{ sapMPointer: hasPressHandler }"
    :title="tooltipText || undefined"
    :tabindex="hasPressHandler ? 0 : undefined"
    :role="hasPressHandler ? 'button' : undefined"
    :aria-label="hasPressHandler && description ? description : undefined"
    :aria-labelledby="labelledBy.length ? labelledBy.map(associationId).join(' ') : undefined"
    :aria-describedby="describedBy.length ? describedBy.map(associationId).join(' ') : undefined"
    @click="firePress"
    @keydown="onKeydown"
  >
    <span
      v-if="icon"
      :id="`${controlId}-icon-image`"
      class="sapUiIcon sapMImageContentImageIcon"
      :class="{ sapMPointer: hasPressHandler, sapUiIconMirrorInRTL: !icon.suppressMirroring }"
      :style="{ fontFamily: 'SAP-icons' }"
      :data-sap-ui-icon-content="icon.content"
      :aria-label="!hasPressHandler ? altText || undefined : undefined"
      :aria-hidden="hasPressHandler ? 'true' : undefined"
    />
    <img
      v-else
      :id="`${controlId}-icon-image`"
      class="sapMImg sapMImageContentImageIcon"
      :class="{ sapMPointer: hasPressHandler, sapMNoImg: imageFailed && !(altText && !hasPressHandler) }"
      :src="imageUrl || undefined"
      :alt="hasPressHandler ? '' : altText"
      :role="hasPressHandler ? 'presentation' : undefined"
      :aria-hidden="hasPressHandler ? 'true' : undefined"
      @error="onImageError"
    >
  </div>
</template>
