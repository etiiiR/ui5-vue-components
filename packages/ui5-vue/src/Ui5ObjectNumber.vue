<script setup lang="ts">
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ObjectNumberDisplayMode, Ui5ObjectNumberEvent, Ui5ObjectNumberPressEvent, Ui5ObjectNumberProps, Ui5ObjectNumberPublicApi } from './ui5ObjectNumber'
import { getUi5EmptyIndicatorText, useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5ObjectNumberMetadata } from './ui5ObjectNumberMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ObjectNumberProps>(), {
  id: undefined,
  number: null,
  numberUnit: null,
  unit: null,
  displayMode: 'Default',
  maxPrecision: null,
  useSymbol: true,
  emphasized: true,
  state: 'None',
  textDirection: 'Inherit',
  textAlign: 'Begin',
  active: false,
  reactiveAreaMode: 'Inline',
  inverted: false,
  emptyIndicatorMode: 'Off',
  visible: true,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
})

const emit = defineEmits<{
  'update:number': [value: string | null]
  'update:numberUnit': [value: string | null]
  'update:unit': [value: string | null]
  'update:displayMode': [value: Ui5ObjectNumberDisplayMode]
  'update:maxPrecision': [value: number | null]
  'update:useSymbol': [value: boolean]
  'update:emphasized': [value: boolean]
  'update:state': [value: Ui5ObjectNumberProps['state']]
  'update:active': [value: boolean]
  'update:reactiveAreaMode': [value: NonNullable<Ui5ObjectNumberProps['reactiveAreaMode']>]
  'update:textDirection': [value: NonNullable<Ui5ObjectNumberProps['textDirection']>]
  'update:textAlign': [value: NonNullable<Ui5ObjectNumberProps['textAlign']>]
  'update:inverted': [value: boolean]
  'update:emptyIndicatorMode': [value: NonNullable<Ui5ObjectNumberProps['emptyIndicatorMode']>]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:ariaLabelledBy': [value: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>]
  'update:ariaDescribedBy': [value: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>]
  'update:layoutData': [value: unknown]
  'update:visible': [value: boolean]
  'press': [event: Ui5ObjectNumberPressEvent]
}>()

const localeLanguage = useUi5LocaleLanguage()
const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const currentNumber = ref(props.number)
const currentNumberUnit = ref(props.numberUnit)
const currentUnit = ref(props.unit)
const currentDisplayMode = ref(props.displayMode)
const currentMaxPrecision = ref(props.maxPrecision)
const currentUseSymbol = ref(props.useSymbol)
const currentEmphasized = ref(props.emphasized)
const currentState = ref<NonNullable<Ui5ObjectNumberProps['state']>>(props.state ?? 'None')
const currentActive = ref(props.active)
const currentReactiveAreaMode = ref<NonNullable<Ui5ObjectNumberProps['reactiveAreaMode']>>(props.reactiveAreaMode ?? 'Inline')
const currentTextDirection = ref<NonNullable<Ui5ObjectNumberProps['textDirection']>>(props.textDirection ?? 'Inherit')
const currentTextAlign = ref<NonNullable<Ui5ObjectNumberProps['textAlign']>>(props.textAlign ?? 'Begin')
const currentInverted = ref(props.inverted)
const currentEmptyIndicatorMode = ref<NonNullable<Ui5ObjectNumberProps['emptyIndicatorMode']>>(props.emptyIndicatorMode ?? 'Off')
const currentTooltip = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
const tooltipText = computed(() => getTooltipText(currentTooltip.value) || '')
const currentAriaLabelledBy = ref([...(props.ariaLabelledBy ?? [])])
const currentAriaDescribedBy = ref([...(props.ariaDescribedBy ?? [])])
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const currentVisible = ref(props.visible)
const styleClasses = ref<string[]>([])
watch(() => props.number, (value) => {
  const oldValue = currentNumber.value
  currentNumber.value = value
  if (oldValue !== value)
    fireObjectNumberPropertyChange('number', oldValue, value)
})
watch(() => props.numberUnit, (value) => {
  const oldValue = currentNumberUnit.value
  currentNumberUnit.value = value
  if (oldValue !== value)
    fireObjectNumberPropertyChange('numberUnit', oldValue, value)
})
watch(() => props.unit, (value) => {
  const oldValue = currentUnit.value
  currentUnit.value = value
  if (oldValue !== value)
    fireObjectNumberPropertyChange('unit', oldValue, value)
})
watch(() => props.displayMode, value => currentDisplayMode.value = value)
watch(() => props.maxPrecision, value => currentMaxPrecision.value = value)
watch(() => props.useSymbol, value => currentUseSymbol.value = value)
watch(() => props.emphasized, value => currentEmphasized.value = value)
watch(() => props.state, value => currentState.value = value ?? 'None')
watch(() => props.active, value => currentActive.value = value)
watch(() => props.reactiveAreaMode, value => currentReactiveAreaMode.value = value ?? 'Inline')
watch(() => props.textDirection, value => currentTextDirection.value = value ?? 'Inherit')
watch(() => props.textAlign, value => currentTextAlign.value = value ?? 'Begin')
watch(() => props.inverted, value => currentInverted.value = value)
watch(() => props.emptyIndicatorMode, value => currentEmptyIndicatorMode.value = value ?? 'Off')
watch(() => props.tooltip, value => currentTooltip.value = toRawTooltip(value ?? null))
watch(() => props.ariaLabelledBy, value => currentAriaLabelledBy.value = [...(value ?? [])])
watch(() => props.ariaDescribedBy, value => currentAriaDescribedBy.value = [...(value ?? [])])
watch(() => props.layoutData, value => layoutDataValue.value = toRaw(value ?? null))
watch(() => props.visible, value => currentVisible.value = value ?? true)

const controlId = computed(() => props.id || `ui5-object-number-${generatedId}`)
const sourceNumber = computed(() => currentNumber.value ?? '')
const sourceUnit = computed(() => currentUnit.value || currentNumberUnit.value || '')
const figureSpace = '\u2007'
const isCurrency = computed(() => currentDisplayMode.value === 'Currency')
const isFormatted = computed(() => currentDisplayMode.value !== 'Default')
const currencyCode = computed(() => /^[a-z]{3}$/i.test(sourceUnit.value) ? sourceUnit.value.toUpperCase() : undefined)
const currencyFormat = computed(() => {
  if (!currencyCode.value)
    return null
  return new Intl.NumberFormat(localeLanguage.value, { style: 'currency', currency: currencyCode.value })
})
const numberText = computed(() => {
  if (!isFormatted.value)
    return sourceNumber.value
  if (!sourceNumber.value.trim() || (isCurrency.value && sourceUnit.value === '*'))
    return ''

  const precision = currentMaxPrecision.value
  const currencyDigits = currencyFormat.value?.resolvedOptions().maximumFractionDigits ?? 2
  const digits = isCurrency.value ? currencyDigits : Math.min(100, Math.max(0, precision ?? 0))
  const formatter = new Intl.NumberFormat(localeLanguage.value, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  // Intl accepts decimal strings directly, avoiding a lossy conversion for long numbers.
  const formatted = formatter.format(sourceNumber.value as unknown as number)
  if (!isCurrency.value || precision == null)
    return formatted

  const adjustedPrecision = precision <= 0 && currencyDigits > 0 ? precision - 1 : precision
  const padding = adjustedPrecision - currencyDigits
  if (padding < 0)
    return formatted.slice(0, Math.max(0, formatted.length + padding))
  const decimalSpace = currencyDigits === 0 && padding > 0 ? '\u2008' : ''
  return formatted + decimalSpace + figureSpace.repeat(Math.min(padding, 100))
})
const unitText = computed(() => isCurrency.value && currentUseSymbol.value
  ? currencyFormat.value?.formatToParts(0).find(part => part.type === 'currency')?.value ?? sourceUnit.value
  : sourceUnit.value)
const numberSeparator = computed(() => {
  if (isCurrency.value || !sourceUnit.value)
    return ''
  return isFormatted.value ? figureSpace : ' '
})
const stateClass = computed(() => `sapMObjectNumberStatus${currentState.value}`)
const isClickable = computed(() => currentActive.value && Boolean(numberText.value.trim() || unitText.value.trim()))
const ariaLabelledBy = computed(() => [...new Set(currentAriaLabelledBy.value.map(associationId).filter(Boolean))].join(' ') || undefined)
const ariaDescribedBy = computed(() => [...new Set(currentAriaDescribedBy.value.map(associationId).filter(Boolean))].join(' ') || undefined)
const stateText = computed(() => {
  const german = typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de')
  const labels = german
    ? { None: '', Error: 'Wertzustand Fehler', Warning: 'Wertzustand Warnung', Success: 'Wertzustand Erfolg', Information: 'Wertzustand Information' }
    : { None: '', Error: 'Value State Error', Warning: 'Value State Warning', Success: 'Value State Success', Information: 'Value State Information' }
  return labels[currentState.value]
})
const emphasizedText = computed(() => typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de') ? 'Hervorgehoben' : 'Emphasized')
const textAlignStyle = computed(() => {
  switch (currentTextAlign.value) {
    case 'Begin': return currentTextDirection.value === 'RTL' ? 'right' : 'left'
    case 'End': return currentTextDirection.value === 'RTL' ? 'left' : 'right'
    case 'Center': return 'center'
    case 'Right': return 'right'
    default: return 'left'
  }
})
const selfLabelIds = computed(() => {
  const ids: string[] = []
  if (numberText.value)
    ids.push(`${controlId.value}-number`)
  if (unitText.value && currentEmptyIndicatorMode.value === 'Off')
    ids.push(`${controlId.value}-unit`)
  if (numberText.value && currentEmphasized.value)
    ids.push(`${controlId.value}-emphasized`)
  if (numberText.value && currentState.value !== 'None')
    ids.push(`${controlId.value}-state`)
  return ids.join(' ')
})
let publicApi!: Ui5ObjectNumberPublicApi
const eventListeners = new Map<string, Array<{ handler: (event: Ui5ObjectNumberEvent) => void, listener: unknown }>>()

function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value?.getId?.() ?? ''
}

function makePressEvent(): Ui5ObjectNumberPressEvent {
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
  if (isClickable.value)
    emit('press', makePressEvent())
  return publicApi
}

function setVisible(value: boolean) {
  currentVisible.value = value
  emit('update:visible', value)
  return publicApi
}

function setTextDirection(value: NonNullable<Ui5ObjectNumberProps['textDirection']>) {
  currentTextDirection.value = value
  emit('update:textDirection', value)
  return publicApi
}

function setTextAlign(value: NonNullable<Ui5ObjectNumberProps['textAlign']>) {
  currentTextAlign.value = value
  emit('update:textAlign', value)
  return publicApi
}

function setInverted(value: boolean) {
  currentInverted.value = value
  emit('update:inverted', value)
  return publicApi
}

function setEmptyIndicatorMode(value: NonNullable<Ui5ObjectNumberProps['emptyIndicatorMode']>) {
  currentEmptyIndicatorMode.value = value
  emit('update:emptyIndicatorMode', value)
  return publicApi
}

function setTooltip(value: Ui5ElementTooltip) {
  currentTooltip.value = toRawTooltip(value)
  emit('update:tooltip', currentTooltip.value)
  return publicApi
}

function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return publicApi
}

function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'tooltip')
    return currentTooltip.value
  if (name === 'layoutData')
    return layoutDataValue.value
  return null
}

function setAggregation(name: string, value: Ui5ElementTooltip | unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  else
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectNumber`)
}

function removeAggregation(name: string, value?: unknown) {
  if (name !== 'tooltip' && name !== 'layoutData')
    return null
  const current = name === 'tooltip' ? currentTooltip.value : layoutDataValue.value
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'tooltip')
    setTooltip(null)
  else
    setLayoutData(null)
  return current
}

function destroyAggregation(name: string) {
  if (name !== 'tooltip' && name !== 'layoutData')
    return publicApi
  const removed = removeAggregation(name) as { destroy?: () => unknown } | null
  removed?.destroy?.()
  return publicApi
}

function sameAssociation(left: string | { getId: () => string }, right: string | { getId: () => string }) {
  return associationId(left) === associationId(right)
}

function setAriaLabelledBy(values: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>) {
  currentAriaLabelledBy.value = [...values]
  emit('update:ariaLabelledBy', currentAriaLabelledBy.value)
  return publicApi
}

function addAriaLabelledBy(value: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>[number]) {
  if (!currentAriaLabelledBy.value.some(item => sameAssociation(item, value))) {
    currentAriaLabelledBy.value = [...currentAriaLabelledBy.value, value]
    emit('update:ariaLabelledBy', currentAriaLabelledBy.value)
  }
  return publicApi
}

function removeAriaLabelledBy(value: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>[number]) {
  currentAriaLabelledBy.value = currentAriaLabelledBy.value.filter(item => !sameAssociation(item, value))
  emit('update:ariaLabelledBy', currentAriaLabelledBy.value)
  return publicApi
}

function removeAllAriaLabelledBy() {
  return setAriaLabelledBy([])
}

function setAriaDescribedBy(values: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>) {
  currentAriaDescribedBy.value = [...values]
  emit('update:ariaDescribedBy', currentAriaDescribedBy.value)
  return publicApi
}

function addAriaDescribedBy(value: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>[number]) {
  if (!currentAriaDescribedBy.value.some(item => sameAssociation(item, value))) {
    currentAriaDescribedBy.value = [...currentAriaDescribedBy.value, value]
    emit('update:ariaDescribedBy', currentAriaDescribedBy.value)
  }
  return publicApi
}

function removeAriaDescribedBy(value: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>[number]) {
  currentAriaDescribedBy.value = currentAriaDescribedBy.value.filter(item => !sameAssociation(item, value))
  emit('update:ariaDescribedBy', currentAriaDescribedBy.value)
  return publicApi
}

function removeAllAriaDescribedBy() {
  return setAriaDescribedBy([])
}

function getAccessibilityInfo() {
  return { description: `${currentNumber.value ?? ''} ${currentUnit.value ?? ''} ${stateText.value}`.trim() }
}

function setValue<Key extends 'number' | 'numberUnit' | 'unit' | 'emphasized' | 'state' | 'active' | 'reactiveAreaMode'>(key: Key, value: Ui5ObjectNumberProps[Key]) {
  const oldValue = getObjectNumberProperty(key)
  switch (key) {
    case 'number':
      currentNumber.value = value as string | null
      emit('update:number', currentNumber.value)
      break
    case 'numberUnit':
      currentNumberUnit.value = value as string | null
      emit('update:numberUnit', currentNumberUnit.value)
      break
    case 'unit':
      currentUnit.value = value as string | null
      emit('update:unit', currentUnit.value)
      break
    case 'emphasized':
      currentEmphasized.value = value as boolean
      emit('update:emphasized', currentEmphasized.value)
      break
    case 'state':
      currentState.value = value as NonNullable<Ui5ObjectNumberProps['state']>
      emit('update:state', currentState.value)
      break
    case 'active':
      currentActive.value = value as boolean
      emit('update:active', currentActive.value)
      break
    case 'reactiveAreaMode':
      currentReactiveAreaMode.value = value as NonNullable<Ui5ObjectNumberProps['reactiveAreaMode']>
      emit('update:reactiveAreaMode', currentReactiveAreaMode.value)
      break
  }
  const newValue = getObjectNumberProperty(key)
  if (oldValue !== newValue)
    fireEvent('_change', { id: controlId.value, name: key, oldValue, newValue })
  return publicApi
}

function getObjectNumberProperty(key: 'number' | 'numberUnit' | 'unit' | 'emphasized' | 'state' | 'active' | 'reactiveAreaMode') {
  switch (key) {
    case 'number': return currentNumber.value
    case 'numberUnit': return currentNumberUnit.value
    case 'unit': return currentUnit.value
    case 'emphasized': return currentEmphasized.value
    case 'state': return currentState.value
    case 'active': return currentActive.value
    case 'reactiveAreaMode': return currentReactiveAreaMode.value
  }
}

function fireObjectNumberPropertyChange(name: string, oldValue: unknown, newValue: unknown) {
  fireEvent('_change', { id: controlId.value, name, oldValue, newValue })
}

function fireEvent(eventId: string, parameters: Record<string, unknown> = {}) {
  const event: Ui5ObjectNumberEvent = {
    type: eventId,
    target: publicApi,
    getId: () => eventId,
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
  for (const registration of [...(eventListeners.get(eventId) ?? [])])
    registration.handler.call(registration.listener, event)
  return publicApi
}

function attachEvent(eventId: string, handler: (event: Ui5ObjectNumberEvent) => void, listener: unknown = publicApi) {
  const registrations = eventListeners.get(eventId) ?? []
  registrations.push({ handler, listener })
  eventListeners.set(eventId, registrations)
  return publicApi
}

function detachEvent(eventId: string, handler: (event: Ui5ObjectNumberEvent) => void, listener?: unknown) {
  const registrations = eventListeners.get(eventId)
  if (registrations) {
    const index = registrations.findIndex(item => item.handler === handler && (listener === undefined || item.listener === listener))
    if (index >= 0)
      registrations.splice(index, 1)
    if (!registrations.length)
      eventListeners.delete(eventId)
  }
  return publicApi
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ObjectNumberMetadata,
  isA: (name: string | string[]) => (Array.isArray(name) ? name : [name]).some(type => ui5ObjectNumberMetadata.isA(type)),
  getVisible: () => currentVisible.value,
  setVisible,
  focus: () => root.value?.focus(),
  getNumber: () => currentNumber.value,
  setNumber: value => setValue('number', value),
  getUnit: () => currentUnit.value,
  setUnit: value => setValue('unit', value),
  getDisplayMode: () => currentDisplayMode.value,
  setDisplayMode: (value) => {
    currentDisplayMode.value = value
    emit('update:displayMode', value)
    return publicApi
  },
  getMaxPrecision: () => currentMaxPrecision.value,
  setMaxPrecision: (value) => {
    currentMaxPrecision.value = value
    emit('update:maxPrecision', value)
    return publicApi
  },
  getUseSymbol: () => currentUseSymbol.value,
  setUseSymbol: (value) => {
    currentUseSymbol.value = value
    emit('update:useSymbol', value)
    return publicApi
  },
  getNumberUnit: () => currentNumberUnit.value,
  setNumberUnit: value => setValue('numberUnit', value),
  getEmphasized: () => currentEmphasized.value,
  setEmphasized: value => setValue('emphasized', value),
  getState: () => currentState.value,
  setState: value => setValue('state', value),
  getActive: () => currentActive.value,
  setActive: value => setValue('active', value),
  getReactiveAreaMode: () => currentReactiveAreaMode.value,
  setReactiveAreaMode: value => setValue('reactiveAreaMode', value),
  getTextDirection: () => currentTextDirection.value,
  setTextDirection,
  getTextAlign: () => currentTextAlign.value,
  setTextAlign,
  getInverted: () => currentInverted.value,
  setInverted,
  getEmptyIndicatorMode: () => currentEmptyIndicatorMode.value,
  setEmptyIndicatorMode,
  getTooltip: () => currentTooltip.value,
  getTooltip_AsString: () => getTooltipAsString(currentTooltip.value) ?? (currentTooltip.value == null ? '' : undefined),
  getTooltip_Text: () => getTooltipText(currentTooltip.value),
  setTooltip,
  destroyTooltip: () => setTooltip(null),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAriaLabelledBy: () => [...currentAriaLabelledBy.value],
  setAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAriaDescribedBy: () => [...currentAriaDescribedBy.value],
  setAriaDescribedBy,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy,
  getAccessibilityInfo,
  firePress,
  attachEvent,
  detachEvent,
  fireEvent,
  ...styleClassApi,
}

let spacePressed = false
let spacePressCanceled = false
function onKeydown(event: KeyboardEvent) {
  if (!isClickable.value)
    return
  if (event.key === 'Enter') {
    root.value?.classList.add('sapMObjectNumberPressed')
    firePress()
  }
  else if (event.key === ' ') {
    if (!spacePressed)
      spacePressCanceled = false
    spacePressed = true
    event.preventDefault()
    root.value?.classList.add('sapMObjectNumberPressed')
  }
  else if ((event.key === 'Escape' || event.key === 'Shift') && spacePressed) {
    spacePressCanceled = true
    root.value?.classList.remove('sapMObjectNumberPressed')
  }
  else if (spacePressed) {
    event.preventDefault()
  }
}

function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ' && spacePressed) {
    spacePressed = false
    const shouldFire = isClickable.value && !spacePressCanceled
    spacePressCanceled = false
    if (shouldFire)
      firePress()
    root.value?.classList.remove('sapMObjectNumberPressed')
  }
  else if (event.key === 'Enter') {
    root.value?.classList.remove('sapMObjectNumberPressed')
  }
}

function onClick() {
  firePress()
}

defineExpose(withUi5ControlBase(publicApi, ui5ObjectNumberMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span v-if="!currentVisible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMObjectNumber"
    :class="[styleClasses, stateClass, { sapMObjectNumberEmph: currentEmphasized, sapMObjectNumberInverted: currentInverted, sapMObjectNumberActive: isClickable, sapMLnkLargeReactiveArea: isClickable && currentReactiveAreaMode === 'Overlay', sapMObjectNumberCurrency: isCurrency, sapMObjectNumberUnitMode: currentDisplayMode === 'Unit' }]"
    :title="tooltipText || undefined"
    :dir="currentTextDirection === 'Inherit' ? undefined : currentTextDirection.toLowerCase()"
    :style="{ textAlign: isFormatted ? undefined : textAlignStyle }"
    :tabindex="isClickable ? 0 : undefined"
    :role="isClickable ? 'button' : undefined"
    :aria-labelledby="ariaLabelledBy ? `${ariaLabelledBy} ${selfLabelIds}`.trim() : undefined"
    :aria-describedby="!ariaLabelledBy && ariaDescribedBy ? `${ariaDescribedBy} ${selfLabelIds}`.trim() : undefined"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @blur="root?.classList.remove('sapMObjectNumberPressed')"
  >
    <span :id="`${controlId}-inner`" class="sapMObjectNumberInner">
      <template v-if="currentEmptyIndicatorMode !== 'Off' && !sourceNumber">
        <span class="sapMEmptyIndicator" :class="{ sapMEmptyIndicatorAuto: currentEmptyIndicatorMode === 'Auto' }"><span aria-hidden="true">–</span><span class="sapUiPseudoInvisibleText">{{ getUi5EmptyIndicatorText(localeLanguage) }}</span></span>
      </template>
      <template v-else>
        <span :id="`${controlId}-number`" class="sapMObjectNumberText" :dir="isFormatted ? 'ltr' : undefined">{{ numberText }}{{ numberSeparator }}</span>
        <span v-if="unitText || isCurrency" :id="`${controlId}-unit`" class="sapMObjectNumberUnit">{{ unitText }}</span>
      </template>
    </span>
    <span v-if="numberText && currentEmphasized" :id="`${controlId}-emphasized`" class="sapUiPseudoInvisibleText">{{ emphasizedText }}</span>
    <span v-if="numberText && currentState !== 'None'" :id="`${controlId}-state`" class="sapUiPseudoInvisibleText">{{ stateText }}</span>
  </div>
</template>

<style>
/* Based on OpenUI5 ObjectNumber.less, Copyright 2026 SAP SE or an SAP affiliate company, Apache-2.0. */
:is(.sapMObjectNumberCurrency, .sapMObjectNumberUnitMode).sapMObjectNumber {
  display: inline-block;
  width: 100%;
  min-height: 0;
  overflow: hidden;
  line-height: normal;
}

:is(.sapMObjectNumberCurrency, .sapMObjectNumberUnitMode) .sapMObjectNumberInner {
  display: block;
  line-height: normal;
  min-height: 0;
  text-align: right;
}

:is(.sapMObjectNumberCurrency, .sapMObjectNumberUnitMode) .sapMObjectNumberText {
  font-family: var(--sapFontFamily);
  font-size: var(--sapFontSize);
  line-height: normal;
  min-height: 0;
  font-variant-numeric: tabular-nums;
}

:is(.sapMObjectNumberCurrency, .sapMObjectNumberUnitMode) .sapMObjectNumberUnit {
  font-family: var(--sapContent_MonospaceFontFamily);
  font-size: var(--sapFontSize);
  display: inline-block;
  text-align: end;
  line-height: normal;
  height: auto;
  min-height: 0;
}

.sapMObjectNumberCurrency .sapMObjectNumberUnit {
  min-width: 3rem;
}
</style>
