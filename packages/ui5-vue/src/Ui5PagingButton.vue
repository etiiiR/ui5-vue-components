<script setup lang="ts">
import type { Ui5PagingButtonPositionChangeEvent, Ui5PagingButtonPositionChangeHandler, Ui5PagingButtonProps, Ui5PagingButtonPublicApi } from './ui5PagingButton'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getUi5PagingButtonTooltip } from './ui5PagingButtonLocale'
import { ui5PagingButtonMetadata } from './ui5PagingButtonMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PagingButtonProps>(), {
  visible: true,
  count: 1,
  position: 1,
  nextButtonTooltip: '',
  previousButtonTooltip: '',
})
const emit = defineEmits<{
  'update:count': [value: number]
  'update:visible': [value: boolean]
  'update:position': [value: number]
  'update:nextButtonTooltip': [value: string]
  'update:previousButtonTooltip': [value: string]
  'update:layoutData': [value: unknown]
  'positionChange': [event: Ui5PagingButtonPositionChangeEvent]
}>()

const generatedId = useId()
const localeLanguage = useUi5LocaleLanguage()
const id = computed(() => props.id || `ui5-paging-button-${generatedId}`)
const count = ref(Math.max(1, Math.trunc(props.count)))
const position = ref(normalizePosition(props.position, count.value))
const nextTooltip = ref(props.nextButtonTooltip)
const previousTooltip = ref(props.previousButtonTooltip)
const visible = ref(props.visible)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const styleClasses = ref<string[]>([])
watch(() => props.count, (value) => {
  count.value = Math.max(1, Math.trunc(value))
  position.value = normalizePosition(position.value, count.value)
})
watch(() => props.position, value => position.value = normalizePosition(value, count.value))
watch(() => props.nextButtonTooltip, value => nextTooltip.value = value)
watch(() => props.previousButtonTooltip, value => previousTooltip.value = value)
watch(() => props.visible, value => visible.value = value ?? true)
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
const root = ref<HTMLElement | null>(null)
const previousButton = ref<InstanceType<typeof Ui5Button> | null>(null)
const nextButton = ref<InstanceType<typeof Ui5Button> | null>(null)
const previousEnabled = computed(() => position.value > 1)
const nextEnabled = computed(() => position.value < count.value)
const effectiveNextTooltip = computed(() => nextTooltip.value || getUi5PagingButtonTooltip(localeLanguage.value, 'next'))
const effectivePreviousTooltip = computed(() => previousTooltip.value || getUi5PagingButtonTooltip(localeLanguage.value, 'previous'))
let api!: Ui5PagingButtonPublicApi
const positionChangeHandlers: Array<{ handler: Ui5PagingButtonPositionChangeHandler, listener?: unknown, data?: unknown }> = []

function normalizePosition(value: number, total = count.value) {
  return Math.max(1, Math.min(Math.trunc(Number(value) || 1), total))
}
function setCount(value: number) {
  const next = Math.trunc(Number(value))
  if (!Number.isFinite(next) || next < 1) {
    console.warn('Property \'count\' must be greater or equal to 1')
    return api
  }
  count.value = next
  if (position.value > next)
    position.value = next
  emit('update:count', next)
  return api
}
function setPosition(value: number) {
  const next = Math.trunc(Number(value))
  if (!Number.isFinite(next) || next < 1) {
    console.warn('Property \'position\' must be greater or equal to 1')
    return api
  }
  position.value = normalizePosition(next)
  emit('update:position', position.value)
  return api
}
function move(increase: boolean) {
  const oldPosition = position.value
  const newPosition = oldPosition + (increase ? 1 : -1)
  if (newPosition < 1 || newPosition > count.value)
    return
  position.value = newPosition
  emit('update:position', newPosition)
  firePositionChange({ newPosition, oldPosition })
}
function firePositionChange(parameters: { newPosition: number, oldPosition: number }) {
  const eventParameters = Object.freeze({ ...parameters })
  const event: Ui5PagingButtonPositionChangeEvent = {
    type: 'positionChange',
    target: api,
    parameters: eventParameters,
    getId: () => 'positionChange',
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
  }
  for (const item of [...positionChangeHandlers])
    item.handler.call(item.listener, event, item.data)
  emit('positionChange', event)
  return api
}
function attachPositionChange(...args: [Ui5PagingButtonPositionChangeHandler, unknown?] | [unknown, Ui5PagingButtonPositionChangeHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5PagingButtonPositionChangeHandler : handlerOrListener as Ui5PagingButtonPositionChangeHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listenerValue = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  positionChangeHandlers.push({ handler, listener: listenerValue, data })
  return api
}
function detachPositionChange(handler: Ui5PagingButtonPositionChangeHandler, listener?: unknown) {
  const index = positionChangeHandlers.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0)
    positionChangeHandlers.splice(index, 1)
  return api
}
function setNextButtonTooltip(value: string) {
  nextTooltip.value = value
  emit('update:nextButtonTooltip', value)
  return api
}
function setPreviousButtonTooltip(value: string) {
  previousTooltip.value = value
  emit('update:previousButtonTooltip', value)
  return api
}
function setVisible(value: boolean) {
  visible.value = value
  emit('update:visible', value)
  return api
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return api
}
function getAggregation(name: string) {
  if (name === 'previousButton')
    return previousButton.value
  if (name === 'nextButton')
    return nextButton.value
  if (name === 'layoutData')
    return layoutData.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'previousButton' || name === 'nextButton')
    throw new Error(`Aggregation "${name}" is hidden and read-only in sap.m.PagingButton`)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.PagingButton`)
}
function removeAggregation(name: string, value?: unknown) {
  if (name !== 'layoutData')
    return null
  const current = layoutData.value
  if (current == null || (value !== undefined && value !== current))
    return null
  setLayoutData(null)
  return current
}
function destroyAggregation(name: string) {
  if (name === 'layoutData') {
    const value = removeAggregation(name) as { destroy?: () => unknown } | null
    value?.destroy?.()
  }
  return api
}
function setProperty(name: Parameters<Ui5PagingButtonPublicApi['setProperty']>[0], value: number | string | boolean | null) {
  switch (name) {
    case 'visible': return setVisible(value == null ? true : Boolean(value))
    case 'count': return setCount(value as number)
    case 'position': return setPosition(value as number)
    case 'nextButtonTooltip': return setNextButtonTooltip(String(value))
    case 'previousButtonTooltip': return setPreviousButtonTooltip(String(value))
  }
}
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getVisible: () => visible.value,
  setVisible,
  ...styleClassApi,
  getMetadata: () => ui5PagingButtonMetadata,
  isA: name => ui5PagingButtonMetadata.isA(name),
  toString: () => `${ui5PagingButtonMetadata.getName()}#${id.value}`,
  getCount: () => count.value,
  setCount,
  getPosition: () => position.value,
  setPosition,
  getNextButtonTooltip: () => nextTooltip.value,
  setNextButtonTooltip,
  getPreviousButtonTooltip: () => previousTooltip.value,
  setPreviousButtonTooltip,
  getProperty: name => name === 'visible' ? visible.value : name === 'count' ? count.value : name === 'position' ? position.value : name === 'nextButtonTooltip' ? nextTooltip.value : previousTooltip.value,
  setProperty,
  getAggregation,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  setAggregation,
  removeAggregation,
  destroyAggregation,
  firePositionChange,
  attachPositionChange,
  detachPositionChange,
  focus: () => previousButton.value?.focus(),
}
defineExpose(withUi5ControlBase(api, ui5PagingButtonMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span
    v-if="!visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else :id="id" ref="root" v-bind="$attrs" class="sapMPagingButton" :class="styleClasses">
    <Ui5Button
      :id="`${id}-previousButton`"
      ref="previousButton"
      icon="sap-icon://slim-arrow-up"
      :tooltip="effectivePreviousTooltip"
      :enabled="previousEnabled"
      @press="move(false)"
    />
    <Ui5Button
      :id="`${id}-nextButton`"
      ref="nextButton"
      icon="sap-icon://slim-arrow-down"
      :tooltip="effectiveNextTooltip"
      :enabled="nextEnabled"
      @press="move(true)"
    />
  </div>
</template>

<style>
.sapMPagingButton {
  display: inline-block;
}
</style>
