<script setup lang="ts">
import type { Ui5DraftIndicatorProperty, Ui5DraftIndicatorProps, Ui5DraftIndicatorPublicApi, Ui5DraftIndicatorState } from './ui5DraftIndicator'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5LabelPublicApi } from './ui5Label'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5DraftIndicatorText } from './ui5DraftIndicatorLocale'
import { ui5DraftIndicatorMetadata } from './ui5DraftIndicatorMetadata'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5Label from './Ui5Label.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5DraftIndicatorProps>(), {
  id: undefined,
  visible: true,
  state: 'Clear',
  minDisplayTime: 1500,
  tooltip: null,
})
const emit = defineEmits<{
  'update:state': [value: Ui5DraftIndicatorState]
  'update:minDisplayTime': [value: number]
  'update:visible': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
}>()
const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const labelControl = ref<Ui5LabelPublicApi | null>(null)
const language = useUi5LocaleLanguage()
const currentState = ref<Ui5DraftIndicatorState>(props.state)
const currentMinDisplayTime = ref(props.minDisplayTime)
const visible = ref(props.visible)
const styleClasses = ref<string[]>([])
const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const shownState = ref<Ui5DraftIndicatorState>('Clear')
const stateQueue: Ui5DraftIndicatorState[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let publicApi!: Ui5DraftIndicatorPublicApi

const controlId = computed(() => props.id || `ui5-draft-indicator-${generatedId}`)
const labelId = computed(() => `${controlId.value}-label`)
const visibleText = computed(() => getUi5DraftIndicatorText(language.value, shownState.value))
watch(() => props.state, (value) => {
  currentState.value = value
  enqueue(value)
})
watch(() => props.minDisplayTime, value => currentMinDisplayTime.value = value)
watch(() => props.visible, value => visible.value = value)
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))

function enqueue(state: Ui5DraftIndicatorState) {
  stateQueue.push(state)
  if (state === 'Saving')
    stateQueue.push('Clear')
  processQueue()
}

function processQueue() {
  if (timer || !stateQueue.length)
    return
  const next = stateQueue.shift()!
  shownState.value = next
  if (next === 'Clear') {
    processQueue()
    return
  }
  timer = setTimeout(() => {
    timer = undefined
    processQueue()
  }, Math.max(0, currentMinDisplayTime.value))
}

function setState(state: Ui5DraftIndicatorState) {
  if (!['Saving', 'Saved', 'Clear'].includes(state)) {
    console.warn(`Invalid value for DraftIndicator state: ${String(state)}`)
    return publicApi
  }
  currentState.value = state
  emit('update:state', state)
  enqueue(state)
  return publicApi
}

function setMinDisplayTime(value: number) {
  if (!Number.isInteger(value)) {
    console.warn(`Invalid value for DraftIndicator minDisplayTime: ${String(value)}`)
    return publicApi
  }
  if (Object.is(currentMinDisplayTime.value, value))
    return publicApi
  currentMinDisplayTime.value = value
  emit('update:minDisplayTime', value)
  return publicApi
}

function setVisible(value: boolean) {
  visible.value = value
  emit('update:visible', value)
  return publicApi
}

function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return publicApi
}

function setTooltip(value: Ui5ElementTooltip) {
  tooltip.value = value
  emit('update:tooltip', value)
  return publicApi
}

function addStyleClass(name: string) {
  if (!styleClasses.value.includes(name))
    styleClasses.value = [...styleClasses.value, name]
  return publicApi
}

function removeStyleClass(name: string) {
  styleClasses.value = styleClasses.value.filter(value => value !== name)
  return publicApi
}

function hasStyleClass(name: string) {
  return styleClasses.value.includes(name)
}

function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}

function getAggregation(name: '_label'): Ui5LabelPublicApi | null
function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === '_label')
    return labelControl.value
  if (name === 'tooltip')
    return tooltip.value
  if (name === 'layoutData')
    return layoutData.value
  return null
}

function removeAggregation(name: string, value?: unknown) {
  const current = getAggregation(name)
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === '_label')
    labelControl.value = null
  else if (name === 'tooltip')
    setTooltip(null)
  else if (name === 'layoutData')
    setLayoutData(null)
  else
    return null
  return current
}

function destroyAggregation(name: string) {
  if (name !== '_label' && name !== 'tooltip' && name !== 'layoutData')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.DraftIndicator`)
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return publicApi
}

function setProperty(name: Ui5DraftIndicatorProperty, value: Ui5DraftIndicatorState | number | boolean) {
  if (name === 'state')
    return setState(value as Ui5DraftIndicatorState)
  if (name === 'minDisplayTime')
    return setMinDisplayTime(value as number)
  return setVisible(value as boolean)
}

function getProperty(name: Ui5DraftIndicatorProperty) {
  if (name === 'state')
    return currentState.value
  if (name === 'minDisplayTime')
    return currentMinDisplayTime.value
  if (name === 'visible')
    return visible.value
  throw new Error(`Property "${name}" does not exist in sap.m.DraftIndicator`)
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => visible.value ? root.value : null,
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  getVisible: () => visible.value,
  setVisible,
  getMetadata: () => ui5DraftIndicatorMetadata,
  isA: (name: string | string[]) => (Array.isArray(name) ? name : [name]).some(type => ui5DraftIndicatorMetadata.isA(type)),
  getProperty,
  setProperty,
  getAggregation,
  setAggregation: (name, value) => {
    if (name === 'tooltip')
      return setTooltip(value as Ui5ElementTooltip)
    if (name === 'layoutData')
      return setLayoutData(value)
    if (name === '_label') {
      labelControl.value = value as Ui5LabelPublicApi | null
      return publicApi
    }
    throw new Error(`Aggregation "${name}" does not exist in sap.m.DraftIndicator`)
  },
  removeAggregation,
  destroyAggregation,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getTooltip: () => tooltip.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value ?? null),
  getTooltip_Text: () => getTooltipText(tooltip.value ?? null),
  destroyTooltip: () => setTooltip(null),
  getState: () => currentState.value,
  setState,
  getMinDisplayTime: () => currentMinDisplayTime.value,
  setMinDisplayTime,
  showDraftSaving: () => {
    enqueue('Saving')
  },
  showDraftSaved: () => {
    enqueue('Saved')
  },
  clearDraftState: () => {
    enqueue('Clear')
  },
}
defineExpose(withUi5ControlBase(publicApi, ui5DraftIndicatorMetadata, { instance: getCurrentInstance() }))

onMounted(() => {
  if (props.state !== 'Clear')
    enqueue(props.state)
})
onBeforeUnmount(() => {
  if (timer)
    clearTimeout(timer)
})
</script>

<template>
  <span
    v-if="!visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div v-else :id="controlId" ref="root" v-bind="$attrs" class="sapMDraftIndicator" :class="styleClasses" :title="getTooltipAsString(tooltip ?? null) || undefined">
    <Ui5Label
      :id="labelId"
      ref="labelControl"
      class="sapMDraftIndicatorLabel"
      :text="visibleText"
    />
  </div>
</template>

<style scoped>
.sapMDraftIndicator :deep(> .sapMLabel) {
  font-style: italic;
  padding-inline: 0.5rem;
}

.sapMDraftIndicator :deep(.sapMLabelTextWrapper) {
  overflow: visible;
}
</style>
