<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5PopoverPublicApi } from './ui5Popover'
import type { Ui5ProgressIndicatorProperty, Ui5ProgressIndicatorProps, Ui5ProgressIndicatorPublicApi, Ui5ProgressIndicatorState, Ui5ProgressIndicatorTextDirection } from './ui5ProgressIndicator'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, onUpdated, reactive, ref, shallowRef, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5Popover from './Ui5Popover.vue'
import { ui5ProgressIndicatorMessages } from './ui5ProgressIndicatorMessages'
import { ui5ProgressIndicatorMetadata } from './ui5ProgressIndicatorMetadata'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ProgressIndicatorProps>(), {
  id: undefined,
  enabled: true,
  state: 'None',
  displayValue: null,
  percentValue: 0,
  showValue: true,
  width: '100%',
  height: null,
  textDirection: 'Inherit',
  displayOnly: false,
  displayAnimation: true,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
  visible: true,
})
const emit = defineEmits<{
  'update:percentValue': [value: number]
  'update:displayValue': [value: string | null]
  'update:state': [value: Ui5ProgressIndicatorState]
  'update:showValue': [value: boolean]
  'update:enabled': [value: boolean]
  'update:width': [value: string | null]
  'update:height': [value: string | null]
  'update:textDirection': [value: Ui5ProgressIndicatorTextDirection]
  'update:displayOnly': [value: boolean]
  'update:displayAnimation': [value: boolean]
  'update:visible': [value: boolean]
  'update:ariaLabelledBy': [value: Array<string | { getId: () => string }>]
  'update:ariaDescribedBy': [value: Array<string | { getId: () => string }>]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
}>()
const messages = useUi5Messages(ui5ProgressIndicatorMessages)
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void
const generatedId = useId()
const closeIconContent = '\uE03E'
const root = ref<HTMLElement | null>(null)
const popover = ref<Ui5PopoverPublicApi>()
const hoverable = ref(false)
const currentPercentValue = ref(normalizePercent(props.percentValue))
const currentDisplayValue = ref(props.displayValue)
const currentState = ref(props.state)
const currentShowValue = ref(props.showValue)
const currentAriaLabelledBy = ref([...props.ariaLabelledBy])
const currentAriaDescribedBy = ref([...props.ariaDescribedBy])
const currentTooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const currentLayoutData = shallowRef<unknown>(props.layoutData ?? null)
const settings = reactive({
  enabled: props.enabled,
  width: props.width,
  height: props.height,
  textDirection: props.textDirection,
  displayOnly: props.displayOnly,
  displayAnimation: props.displayAnimation,
  visible: props.visible,
})
const transitionDuration = ref(0)
watch(() => props.percentValue, value => updatePercent(value))
watch(() => props.displayValue, value => currentDisplayValue.value = value)
watch(() => props.state, value => currentState.value = value)
watch(() => props.showValue, value => currentShowValue.value = value)
watch(() => props.ariaLabelledBy, value => currentAriaLabelledBy.value = [...value])
watch(() => props.ariaDescribedBy, value => currentAriaDescribedBy.value = [...value])
watch(() => props.tooltip, value => currentTooltip.value = value ?? null)
watch(() => props.layoutData, value => currentLayoutData.value = value ?? null)
watch(() => props.enabled, value => settings.enabled = value)
watch(() => props.width, value => settings.width = value)
watch(() => props.height, value => settings.height = value)
watch(() => props.textDirection, value => settings.textDirection = value)
watch(() => props.displayOnly, value => settings.displayOnly = value)
watch(() => props.displayAnimation, value => settings.displayAnimation = value)
watch(() => props.visible, value => settings.visible = value)

const controlId = computed(() => props.id || `ui5-progress-indicator-${generatedId}`)
const valueClasses = computed(() => ({
  sapMPIValueMax: currentPercentValue.value === 100,
  sapMPIValueMin: currentPercentValue.value === 0,
  sapMPIValueNormal: currentPercentValue.value > 0 && currentPercentValue.value < 100,
  sapMPIValueGreaterHalf: currentPercentValue.value > 50 || currentPercentValue.value === 100,
}))
const stateClass = computed(() => {
  const classes: Record<Ui5ProgressIndicatorState, string> = {
    None: 'sapMPIBarNeutral',
    Success: 'sapMPIBarPositive',
    Error: 'sapMPIBarNegative',
    Warning: 'sapMPIBarCritical',
    Information: 'sapMPIBarInformation',
  }
  return classes[currentState.value]
})
const ariaLabelledBy = computed(() => currentAriaLabelledBy.value.map(associationId).filter(Boolean).join(' ') || undefined)
const ariaDescribedBy = computed(() => currentAriaDescribedBy.value.map(associationId).filter(Boolean).join(' ') || undefined)
const ariaValueText = computed(() => {
  const valueText = currentDisplayValue.value || `${currentPercentValue.value}%`
  const stateText = getStateText()
  return stateText ? `${valueText} ${stateText}` : valueText
})
const barTransition = computed(() => settings.displayAnimation
  ? { transitionProperty: 'flex-basis', transitionDuration: `${transitionDuration.value}ms`, transitionTimingFunction: 'linear' }
  : undefined)
const textDirection = computed(() => settings.textDirection === 'Inherit' ? undefined : settings.textDirection.toLowerCase())
let publicApi!: Ui5ProgressIndicatorPublicApi
let resizeObserver: ResizeObserver | undefined

function normalizePercent(value: number) {
  const parsedValue = Number.parseFloat(String(value))
  if (Number.isNaN(parsedValue))
    return 0
  if (parsedValue > 100)
    return 100
  if (parsedValue < 0)
    return 0
  return parsedValue
}

function updatePercent(value: number) {
  const nextValue = normalizePercent(value)
  if (Number.isNaN(Number.parseFloat(String(value))))
    return false
  transitionDuration.value = Math.abs(currentPercentValue.value - nextValue) * 20
  currentPercentValue.value = nextValue
  return true
}

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value?.getId?.() ?? ''
}

/** ProgressIndicator#_getAriaValueText: ValueStateSupport.getAdditionalText (sap.ui.core VALUE_STATE_* texts). */
function getStateText() {
  if (!settings.enabled || currentState.value === 'None')
    return ''
  return getUi5ValueStateMessage(currentState.value)
}

function setPercentValue(value: number) {
  if (!updatePercent(value))
    return publicApi
  emit('update:percentValue', currentPercentValue.value)
  return publicApi
}

function setDisplayValue(value: string | null) {
  currentDisplayValue.value = value
  emit('update:displayValue', value)
  return publicApi
}

function setState(value: Ui5ProgressIndicatorState) {
  currentState.value = value
  emit('update:state', value)
  return publicApi
}

function setShowValue(value: boolean) {
  currentShowValue.value = value
  emit('update:showValue', value)
  return publicApi
}

function getProperty(name: Ui5ProgressIndicatorProperty) {
  return ({
    enabled: settings.enabled,
    state: currentState.value,
    displayValue: currentDisplayValue.value,
    percentValue: currentPercentValue.value,
    showValue: currentShowValue.value,
    width: settings.width,
    height: settings.height,
    textDirection: settings.textDirection,
    displayOnly: settings.displayOnly,
    displayAnimation: settings.displayAnimation,
    visible: settings.visible,
  })[name]
}

function setProperty(name: Ui5ProgressIndicatorProperty, value: string | number | boolean | null) {
  switch (name) {
    case 'enabled':
      settings.enabled = Boolean(value)
      emit('update:enabled', settings.enabled)
      break
    case 'state':
      setState(value as Ui5ProgressIndicatorState)
      break
    case 'displayValue':
      setDisplayValue(value as string | null)
      break
    case 'percentValue':
      setPercentValue(Number(value))
      break
    case 'showValue':
      setShowValue(Boolean(value))
      break
    case 'width':
      settings.width = value as string | null
      emit('update:width', settings.width)
      break
    case 'height':
      settings.height = value as string | null
      emit('update:height', settings.height)
      break
    case 'textDirection':
      settings.textDirection = value as Ui5ProgressIndicatorTextDirection
      emit('update:textDirection', settings.textDirection)
      break
    case 'displayOnly':
      settings.displayOnly = Boolean(value)
      emit('update:displayOnly', settings.displayOnly)
      break
    case 'displayAnimation':
      settings.displayAnimation = Boolean(value)
      emit('update:displayAnimation', settings.displayAnimation)
      break
    case 'visible':
      settings.visible = Boolean(value)
      emit('update:visible', settings.visible)
      break
  }
  return publicApi
}

function getAccessibilityInfo() {
  return {
    role: 'progressbar' as const,
    type: messages.value.type,
    description: currentDisplayValue.value || formatUi5Message(messages.value.description, currentPercentValue.value),
  }
}

function updateHoverableScenario() {
  const text = root.value?.querySelector<HTMLElement>(currentPercentValue.value > 50 ? '.sapMPITextLeft' : '.sapMPITextRight')
  hoverable.value = Boolean(currentShowValue.value && currentDisplayValue.value && text && text.offsetWidth < text.scrollWidth)
}

function onPress() {
  if (!hoverable.value || !root.value)
    return
  if (popover.value?.isOpen())
    popover.value.close()
  else
    popover.value?.openBy(root.value)
}

function closePopover() {
  popover.value?.close()
}

function associationApi(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const values = name === 'ariaLabelledBy' ? currentAriaLabelledBy : currentAriaDescribedBy
  const emitName = name === 'ariaLabelledBy' ? 'update:ariaLabelledBy' : 'update:ariaDescribedBy'
  return {
    get: () => values.value.map(associationId),
    add: (value: string | { getId: () => string }) => {
      const id = associationId(value)
      if (id && !values.value.map(associationId).includes(id)) {
        values.value = [...values.value, value]
        emitDynamic(emitName, [...values.value])
      }
      return publicApi
    },
    remove: (value: string | { getId: () => string } | number) => {
      const ids = values.value.map(associationId)
      const index = typeof value === 'number' ? value : ids.indexOf(associationId(value))
      if (index < 0 || index >= values.value.length)
        return null
      const [removed] = values.value.splice(index, 1)
      emitDynamic(emitName, [...values.value])
      return removed ? associationId(removed) : null
    },
    removeAll: () => {
      const oldValues = values.value.map(associationId)
      values.value = []
      emitDynamic(emitName, [])
      return oldValues
    },
  }
}

function setTooltip(value: Ui5ElementTooltip) {
  currentTooltip.value = value
  emit('update:tooltip', value)
  return publicApi
}

function setLayoutData(value: unknown) {
  currentLayoutData.value = value
  emit('update:layoutData', value)
  return publicApi
}

function getAggregation(name: string) {
  if (name === 'tooltip')
    return currentTooltip.value
  if (name === 'layoutData')
    return currentLayoutData.value
  return null
}

function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ProgressIndicator`)
}

function destroyAggregation(name: string) {
  if (name === 'tooltip')
    return setTooltip(null)
  if (name === 'layoutData')
    return setLayoutData(null)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.ProgressIndicator`)
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ProgressIndicatorMetadata,
  isA: name => ui5ProgressIndicatorMetadata.isA(name),
  getProperty,
  setProperty,
  focus: () => root.value?.focus(),
  getFocusDomRef: () => settings.visible ? root.value : null,
  getAccessibilityInfo,
  getVisible: () => settings.visible,
  setVisible: value => setProperty('visible', value),
  getEnabled: () => settings.enabled,
  setEnabled: value => setProperty('enabled', value),
  getPercentValue: () => currentPercentValue.value,
  setPercentValue,
  getDisplayValue: () => currentDisplayValue.value ?? '',
  setDisplayValue,
  getState: () => currentState.value,
  setState,
  getShowValue: () => currentShowValue.value,
  setShowValue,
  getWidth: () => settings.width,
  setWidth: value => setProperty('width', value),
  getHeight: () => settings.height,
  setHeight: value => setProperty('height', value),
  getTextDirection: () => settings.textDirection,
  setTextDirection: value => setProperty('textDirection', value),
  getDisplayOnly: () => settings.displayOnly,
  setDisplayOnly: value => setProperty('displayOnly', value),
  getDisplayAnimation: () => settings.displayAnimation,
  setDisplayAnimation: value => setProperty('displayAnimation', value),
  getAriaLabelledBy: () => associationApi('ariaLabelledBy').get(),
  addAriaLabelledBy: value => associationApi('ariaLabelledBy').add(value),
  removeAriaLabelledBy: value => associationApi('ariaLabelledBy').remove(value),
  removeAllAriaLabelledBy: () => associationApi('ariaLabelledBy').removeAll(),
  getAriaDescribedBy: () => associationApi('ariaDescribedBy').get(),
  addAriaDescribedBy: value => associationApi('ariaDescribedBy').add(value),
  removeAriaDescribedBy: value => associationApi('ariaDescribedBy').remove(value),
  removeAllAriaDescribedBy: () => associationApi('ariaDescribedBy').removeAll(),
  getTooltip: () => currentTooltip.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(currentTooltip.value),
  getTooltip_Text: () => getTooltipText(currentTooltip.value),
  destroyTooltip: () => setTooltip(null),
  getLayoutData: () => currentLayoutData.value,
  setLayoutData,
  destroyLayoutData: () => setLayoutData(null),
  getAggregation,
  setAggregation,
  destroyAggregation,
}
defineExpose(withUi5ControlBase(publicApi, ui5ProgressIndicatorMetadata, { instance: getCurrentInstance() }))
onMounted(() => {
  updateHoverableScenario()
  if (root.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateHoverableScenario)
    resizeObserver.observe(root.value)
  }
})
onUpdated(updateHoverableScenario)
onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <div
    v-if="settings.visible"
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMPI"
    :class="[
      valueClasses,
      {
        sapMPIBarDisabled: !settings.enabled,
        sapMPIDisplayOnly: settings.displayOnly,
        sapMPINoValue: !currentShowValue,
        sapMPIHoverable: hoverable,
      },
    ]"
    :style="{ width: settings.width || undefined, height: settings.height || undefined }"
    :tabindex="settings.enabled ? -1 : undefined"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="currentPercentValue"
    :aria-valuetext="ariaValueText"
    :aria-labelledby="ariaLabelledBy"
    :aria-describedby="ariaDescribedBy"
    :title="getTooltipAsString(currentTooltip) || undefined"
    @click="onPress"
  >
    <div :id="`${controlId}-bar`" class="sapMPIBar" :class="settings.enabled ? stateClass : 'sapMPIBarNeutral'" :style="[barTransition, { flexBasis: `${currentPercentValue}%` }]">
      <span :id="`${controlId}-textLeft`" class="sapMPIText sapMPITextLeft" :dir="textDirection">{{ currentShowValue ? currentDisplayValue : '' }}</span>
    </div>
    <div :id="`${controlId}-remainingBar`" class="sapMPIBarRemaining">
      <span :id="`${controlId}-textRight`" class="sapMPIText sapMPITextRight" :dir="textDirection">{{ currentShowValue ? currentDisplayValue : '' }}</span>
    </div>
    <Ui5Popover :id="`${controlId}-popover`" ref="popover" class="sapMPIPopover" placement="Bottom" :show-header="false" :show-arrow="true">
      <div class="sapMPIPopoverContent">
        <span class="sapMText">{{ currentDisplayValue }}</span>
        <button type="button" class="sapMPIPopoverClose sapUiIcon" :aria-label="messages.close" :data-sap-ui-icon-content="closeIconContent" @click="closePopover" />
      </div>
    </Ui5Popover>
  </div>
  <span v-else :id="`sap-ui-invisible-${controlId}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
.sapMPIHoverable:hover {
  cursor: pointer;
}
.sapMPIPopover .sapMPopoverCont {
  min-height: 1.375rem;
  padding-left: 0.5rem;
}
.sapMPIPopoverContent {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.sapMPIPopoverContent .sapMText {
  margin: 0.25rem 0;
  overflow-wrap: anywhere;
}
.sapMPIPopoverClose {
  position: relative;
  flex: none;
  width: 1.4375rem;
  height: 1.375rem;
  margin: 0.125rem;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--sapContent_IconColor);
  font-size: var(--sapFontSmallSize);
  line-height: 1.375rem;
  cursor: pointer;
}
.sapMPIPopoverClose::after {
  content: '';
  position: absolute;
  inset: -0.125rem;
}
</style>
