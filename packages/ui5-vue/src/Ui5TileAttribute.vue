<script setup lang="ts">
import type { PropType } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5LinkPressEvent } from './ui5Link'
import type { Ui5ContentConfig, Ui5TileAttributePublicApi } from './ui5TileAttribute'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5Link from './Ui5Link.vue'
import Ui5Text from './Ui5Text.vue'
import { ui5TileAttributeMetadata } from './ui5TileAttributeMetadata'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  id: { type: String, default: undefined },
  visible: { type: Boolean, default: true },
  attributeKey: { type: Number, default: 0 },
  label: { type: String as PropType<string | null>, default: null },
  contentConfig: { type: Object as PropType<Ui5ContentConfig | null>, default: null },
  layoutData: { type: Object as PropType<unknown>, default: null },
  tooltip: { type: [String, Object] as PropType<Ui5ElementTooltip>, default: null },
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:attributeKey': [value: number]
  'update:label': [value: string | null]
  'update:contentConfig': [value: Ui5ContentConfig | null]
  'update:layoutData': [value: unknown]
  'update:tooltip': [value: Ui5ElementTooltip]
  'press': [event: Ui5LinkPressEvent]
}>()

const currentKey = ref(props.attributeKey)
const currentVisible = ref(props.visible)
const currentLabel = ref<string | null>(props.label)
const currentContentConfig = shallowRef(props.contentConfig)
const currentLayoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const currentTooltip = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip))
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const controlId = computed(() => props.id || `ui5-tile-attribute-${generatedId}`)
watch(() => props.attributeKey, value => currentKey.value = value)
watch(() => props.visible, value => currentVisible.value = value)
watch(() => props.label, value => currentLabel.value = value)
watch(() => props.contentConfig, value => currentContentConfig.value = value)
watch(() => props.layoutData, value => currentLayoutData.value = toRaw(value ?? null))
watch(() => props.tooltip, value => currentTooltip.value = toRawTooltip(value))

const contentType = computed(() => currentContentConfig.value?.type ?? 'Text')
const contentText = computed(() => currentContentConfig.value?.text ?? '')
const linkRole = computed(() => currentContentConfig.value?.accessibleRole ?? 'Default')
const tooltipText = computed(() => getTooltipText(currentTooltip.value) || '')
const styleClasses = ref<string[]>([])
let publicApi!: Ui5TileAttributePublicApi

function getKey() {
  return currentKey.value
}

function setKey(value: number) {
  if (!Number.isInteger(value))
    throw new TypeError('sap.m.TileAttribute key must be an integer')
  currentKey.value = value
  emit('update:attributeKey', value)
  return publicApi
}

function setVisible(value: boolean) {
  currentVisible.value = value
  emit('update:visible', value)
  return publicApi
}

function getLabel() {
  return currentLabel.value
}

function setLabel(value: string | null) {
  currentLabel.value = value
  emit('update:label', value)
  return publicApi
}

function getContentConfig() {
  return currentContentConfig.value
}

function setContentConfig(value: Ui5ContentConfig | null) {
  currentContentConfig.value = value
  emit('update:contentConfig', value)
  return publicApi
}

function setLayoutData(value: unknown) {
  currentLayoutData.value = toRaw(value ?? null)
  emit('update:layoutData', currentLayoutData.value)
  return publicApi
}

function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}

function setTooltip(value: Ui5ElementTooltip) {
  currentTooltip.value = toRawTooltip(value)
  emit('update:tooltip', currentTooltip.value)
  return publicApi
}

function getProperty(name: 'key' | 'label' | 'visible') {
  if (name === 'visible')
    return currentVisible.value
  return name === 'key' ? currentKey.value : currentLabel.value
}

function setProperty(name: 'key' | 'label' | 'visible', value: number | string | boolean | null) {
  if (name === 'visible')
    return setVisible(value as boolean)
  return name === 'key' ? setKey(value as number) : setLabel(value as string | null)
}

function getAggregation(name: 'contentConfig'): Ui5ContentConfig | null
function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'contentConfig')
    return currentContentConfig.value
  if (name === 'tooltip')
    return currentTooltip.value
  if (name === 'layoutData')
    return currentLayoutData.value
  return null
}

function setAggregation(name: string, value: unknown) {
  if (name === 'contentConfig')
    return setContentConfig(value as Ui5ContentConfig | null)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.TileAttribute`)
}

function removeAggregation(name: string, value?: unknown) {
  const current = getAggregation(name)
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'contentConfig')
    setContentConfig(null)
  else if (name === 'tooltip')
    setTooltip(null)
  else if (name === 'layoutData')
    setLayoutData(null)
  else
    return null
  return current
}

function destroyAggregation(name: string) {
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return publicApi
}

function onLinkPress(event: Ui5LinkPressEvent) {
  emit('press', event)
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => controlId.value,
  getIdForLabel: () => controlId.value,
  getDomRef: () => root.value,
  getVisible: () => currentVisible.value,
  setVisible,
  getMetadata: () => ui5TileAttributeMetadata,
  isA: name => ui5TileAttributeMetadata.isA(name),
  toString: () => `Element sap.m.TileAttribute#${controlId.value}`,
  getKey,
  setKey,
  getLabel,
  setLabel,
  getContentConfig,
  setContentConfig,
  getTooltip: () => currentTooltip.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(currentTooltip.value),
  getTooltip_Text: () => getTooltipText(currentTooltip.value),
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => currentLayoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getProperty,
  setProperty,
  ...styleClassApi,
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
}

defineExpose(withUi5ControlBase(publicApi, ui5TileAttributeMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!currentVisible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else :id="controlId" ref="root" v-bind="$attrs" class="sapMElementWrapper" :class="styleClasses" :title="tooltipText || undefined">
    <div :id="`${controlId}-label`" class="sapMATCLabel">
      {{ currentLabel }}
    </div>
    <div :id="`${controlId}-value`" class="sapMATCValue">
      <slot v-if="$slots.default" />
      <Ui5Text v-else-if="currentContentConfig && contentType === 'Text'" :text="contentText" :wrapping="false" :max-lines="1" />
      <Ui5Link v-else-if="currentContentConfig && contentType === 'Link'" :text="contentText" :href="currentContentConfig.href" :accessible-role="linkRole" @press="onLinkPress" />
    </div>
  </div>
</template>

<style>
.sapMATC .sapMContainer .sapMElementWrapper {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  overflow: hidden;
  color: var(--sapTextColor);
  font-family: var(--sapFontFamily);
  font-size: 0.875rem;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sapMATC .sapMContainer .sapMATCLabel,
.sapMATC .sapMContainer .sapMATCValue {
  overflow: hidden;
  font-size: 14px;
  font-weight: 400;
  line-height: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sapMATC .sapMContainer .sapMATCLabel {
  color: var(--sapContent_LabelColor);
}

.sapMATC .sapMContainer .sapMATCValue {
  height: 1rem;
  color: var(--sapTextColor);
}

.sapMATC .sapMContainer .sapMATCValue .sapMText {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sapMATC .sapMContainer .sapMATCValue .sapMLnk {
  cursor: pointer;
}
</style>
