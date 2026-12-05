<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5HBoxPublicApi } from './ui5HBox'
import type { Ui5LinkPressEvent } from './ui5Link'
import type { Ui5LinkTileContentPressEvent, Ui5LinkTileContentPressHandler, Ui5LinkTileContentProps, Ui5LinkTileContentPublicApi } from './ui5LinkTileContent'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5HBox from './Ui5HBox.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Link from './Ui5Link.vue'
import { ui5LinkTileContentMetadata } from './ui5LinkTileContentMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5LinkTileContentProps>(), {
  iconSrc: null,
  linkText: '',
  linkHref: null,
  tooltip: null,
})
const emit = defineEmits<{
  'update:iconSrc': [value: string | null]
  'update:linkText': [value: string]
  'update:linkHref': [value: string | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'linkPress': [event: Ui5LinkTileContentPressEvent]
}>()
const generatedId = useId()
const hbox = ref<InstanceType<typeof Ui5HBox> | null>(null)
const iconSrc = ref(props.iconSrc)
const linkText = ref(props.linkText)
const linkHref = ref(props.linkHref)
const tooltip = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const listeners: Array<{ handler: Ui5LinkTileContentPressHandler, listener?: unknown, data?: unknown }> = []
const controlId = computed(() => props.id || `ui5-link-tile-content-${generatedId}`)
const containerId = computed(() => `${controlId.value}-container`)
const iconInfo = computed(() => iconSrc.value?.startsWith('sap-icon://') ? sapIconRegistry[iconSrc.value.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const imageSrc = computed(() => iconSrc.value && !iconSrc.value.startsWith('sap-icon://') ? iconSrc.value : undefined)

watch(() => props.iconSrc, value => iconSrc.value = value ?? null)
watch(() => props.linkText, value => linkText.value = value)
watch(() => props.linkHref, value => linkHref.value = value ?? null)
watch(() => props.tooltip, value => tooltip.value = toRawTooltip(value ?? null))

function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}

let publicApi!: Ui5LinkTileContentPublicApi
function setIconSrc(value: string | null) {
  iconSrc.value = value
  emit('update:iconSrc', value)
  return publicApi
}
function setLinkText(value: string) {
  linkText.value = value
  emit('update:linkText', value)
  return publicApi
}
function setLinkHref(value: string | null) {
  linkHref.value = value
  emit('update:linkHref', value)
  return publicApi
}
function setTooltip(value: Ui5ElementTooltip) {
  tooltip.value = toRawTooltip(value)
  emit('update:tooltip', tooltip.value)
  return publicApi
}
function getProperty(name: 'iconSrc' | 'linkText' | 'linkHref') {
  return name === 'iconSrc' ? iconSrc.value : name === 'linkText' ? linkText.value : linkHref.value
}
function setProperty(name: 'iconSrc' | 'linkText' | 'linkHref', value: string | null) {
  if (name === 'iconSrc')
    return setIconSrc(value)
  if (name === 'linkText')
    return setLinkText(value ?? '')
  return setLinkHref(value)
}
function makeLinkPressEvent(parameters: Partial<{ ctrlKey: boolean, metaKey: boolean }>, sourceEvent?: Ui5LinkPressEvent): Ui5LinkTileContentPressEvent {
  const eventParameters = Object.freeze({ ctrlKey: Boolean(parameters.ctrlKey), metaKey: Boolean(parameters.metaKey) })
  const event: Ui5LinkTileContentPressEvent = {
    type: 'linkPress',
    target: publicApi,
    parameters: eventParameters,
    defaultPrevented: false,
    preventDefault() {
      event.defaultPrevented = true
      sourceEvent?.preventDefault()
    },
    getId: () => 'linkPress',
    getSource: () => publicApi,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
  }
  return event
}
function fireLinkPress(parameters: Partial<{ ctrlKey: boolean, metaKey: boolean }> = {}, sourceEvent?: Ui5LinkPressEvent) {
  const event = makeLinkPressEvent(parameters, sourceEvent)
  for (const item of [...listeners])
    item.handler.call(item.listener ?? publicApi, event, item.data)
  emit('linkPress', event)
  return publicApi
}
function onLinkPress(event: Ui5LinkPressEvent) {
  fireLinkPress(event.parameters, event)
}
function attachLinkPress(...args: [Ui5LinkTileContentPressHandler, unknown?] | [unknown, Ui5LinkTileContentPressHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5LinkTileContentPressHandler : handlerOrListener as Ui5LinkTileContentPressHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listenerContext = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  if (!listeners.some(item => item.handler === handler && item.listener === listenerContext))
    listeners.push({ handler, listener: listenerContext, data })
  return publicApi
}
function detachLinkPress(handler: Ui5LinkTileContentPressHandler, listener?: unknown) {
  const index = listeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0)
    listeners.splice(index, 1)
  return publicApi
}

publicApi = {
  getId: () => controlId.value,
  getMetadata: () => ui5LinkTileContentMetadata,
  isA: name => ui5LinkTileContentMetadata.isA(name),
  toString: () => `Element sap.m.LinkTileContent#${controlId.value}`,
  getProperty,
  setProperty,
  getIconSrc: () => iconSrc.value,
  setIconSrc,
  getLinkText: () => linkText.value,
  setLinkText,
  getLinkHref: () => linkHref.value,
  setLinkHref,
  getTooltip: () => tooltip.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value),
  getTooltip_Text: () => getTooltipText(tooltip.value),
  destroyTooltip: () => setTooltip(null),
  getAggregation: name => name === 'tooltip' ? tooltip.value : null,
  setAggregation: (name, value) => {
    if (name === 'tooltip')
      return setTooltip(value as Ui5ElementTooltip)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.LinkTileContent`)
  },
  destroyAggregation: (name) => {
    if (name === 'tooltip')
      return setTooltip(null)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.LinkTileContent`)
  },
  getLinkTileContentInstance: () => hbox.value as unknown as Ui5HBoxPublicApi | null,
  fireLinkPress,
  attachLinkPress,
  detachLinkPress,
}

defineExpose(withUi5ControlBase(publicApi, ui5LinkTileContentMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5HBox :id="containerId" ref="hbox" class="sapLTC" gap="0">
    <span
      v-if="!imageSrc"
      :id="`${controlId}-icon`"
      class="sapUiIcon sapLTCIcon"
      :class="{ sapUiIconMirrorInRTL: !iconInfo?.suppressMirroring }"
      :style="{ fontFamily: 'SAP-icons', fontSize: '1rem' }"
      :data-sap-ui-icon-content="iconInfo?.content"
      aria-hidden="true"
    />
    <img v-else :id="`${controlId}-icon`" class="sapUiIcon sapLTCIcon" :src="imageSrc" alt="" aria-hidden="true">
    <Ui5Link :id="`${controlId}-link`" :text="linkText" :href="linkHref" @press="onLinkPress" />
  </Ui5HBox>
</template>

<style>
.sapLTC {
  margin-left: 3rem;
  height: 1rem;
}

.sapLTC .sapMLnk {
  margin-left: 1rem;
  max-width: 16.6rem;
}

.sapLTCIcon {
  width: 1rem;
  height: 1rem;
  font-size: 1rem;
  line-height: 1rem;
}

.sapMGT.sapMGTLinkTileContent.sapMTileSmallPhone .sapLTC .sapMLnk {
  max-width: 13.1rem;
}
</style>
