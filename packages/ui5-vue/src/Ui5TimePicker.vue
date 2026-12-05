<script setup lang="ts">
import type { Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5InputBasePublicApi, Ui5ValueState } from './ui5InputBase'
import type { Ui5MaskInputRule } from './ui5MaskInput'
import type { Ui5ObjectStatusState } from './ui5ObjectStatus'
import type { Ui5TimePickerEventHandler, Ui5TimePickerManagedEvent, Ui5TimePickerMaskMode, Ui5TimePickerProps, Ui5TimePickerPublicApi } from './ui5TimePicker'
import { ui5DateFormatLocaleData } from '@ui5-vue/core/ui5DateFormatLocaleData'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import { isUi5MobileDevice, isUi5PhoneDevice } from './ui5Device'
import { getUi5FlexibleDayPeriodName } from './ui5FlexibleDayPeriod'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5InputBaseManagedParentKey, ui5InputBaseShouldOpenValueStateMessageKey } from './ui5InputBase'
import Ui5InputBase from './Ui5InputBase.vue'
import { ui5InputBaseMetadata } from './ui5InputBaseMetadata'
import { formatUi5MaskValue, normalizeUi5MaskValue } from './ui5MaskInput'
import { getUi5ObjectStatusStateText } from './ui5ObjectStatusLocale'
import Ui5TimePickerClocks from './Ui5TimePickerClocks.vue'
import Ui5TimePickerInputs from './Ui5TimePickerInputs.vue'
import { createUi5TimePickerMask, getUi5TimePickerDayPeriod, getUi5TimePickerPattern, normalizeUi5TimePickerValue, withUi5TimePickerDigitRule } from './ui5TimePickerMask'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5TimePickerMetadata } from './ui5TimePickerMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5TimePickerProps>(), {
  minutesStep: 1,
  secondsStep: 1,
  enabled: true,
  editable: true,
  required: false,
  showValueStateMessage: true,
  nativeReadonly: false,
  visible: true,
  busy: false,
  blocked: false,
  support2400: false,
  showCurrentTimeButton: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'update:dateValue': [value: Date | null]
  'update:initialFocusedDateValue': [value: Date | null]
  'update:localeId': [value: string | null]
  'update:title': [value: string | null]
  'update:displayFormat': [value: string | null]
  'update:valueFormat': [value: string | null]
  'update:placeholder': [value: string | null]
  'update:minutesStep': [value: number]
  'update:secondsStep': [value: number]
  'update:support2400': [value: boolean]
  'update:showCurrentTimeButton': [value: boolean]
  'update:mask': [value: string | null]
  'update:maskMode': [value: Ui5TimePickerMaskMode]
  'update:placeholderSymbol': [value: string]
  'update:rules': [value: Ui5MaskInputRule[]]
  'update:hideInput': [value: boolean]
  'input': [value: string, event: Event]
  'change': [value: string, valid: boolean, event?: Event]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'open': []
  'close': []
  'afterValueHelpOpen': []
  'afterValueHelpClose': []
  'liveChange': [event: { value: string, previousValue: string }]
}>()
function normalizeTimeStep(value: number, propertyName: 'minutesStep' | 'secondsStep') {
  const step = Math.max(1, value || 1)
  if (!Number.isNaN(step) && Math.floor(step) !== step)
    throw new TypeError(`"${step}" is of type number, expected int for property "${propertyName}" of sap.m.TimePicker`)
  return step
}
function requireTimePickerBoolean(value: unknown, propertyName: 'enabled' | 'editable' | 'support2400' | 'showCurrentTimeButton'): boolean {
  if (typeof value !== 'boolean')
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${propertyName}" of sap.m.TimePicker`)
  return value
}
function normalizeNullableString(value: unknown) {
  return value == null ? null : String(value)
}
const modelContext = useUi5ModelContext()
const attrs = useAttrs()
const localeLanguage = useUi5LocaleLanguage()
const baseRef = ref<Ui5InputBasePublicApi>()
const enabledProperty = ref(props.enabled)
const editableProperty = ref(props.editable)
const openState = ref(false)
const phoneDialog = ref(false)
const phoneManualMode = ref(false)
const focused = ref(false)
const initialValue = props.modelValue ?? props.value ?? ''
const valueAtFocus = ref(initialValue)
const previousLiveChangeValue = ref(initialValue)
const lastChangeValue = ref(initialValue)
const valueProperty = ref(initialValue)
const valueIsValid = ref(true)
const displayValueOverride = ref<string>()
const dateValueProperty = ref(props.dateValue ?? null)
const minutesStepProperty = ref(normalizeTimeStep(props.minutesStep, 'minutesStep'))
const secondsStepProperty = ref(normalizeTimeStep(props.secondsStep, 'secondsStep'))
const support2400Property = ref(requireTimePickerBoolean(props.support2400, 'support2400'))
const showCurrentTimeButtonProperty = ref(requireTimePickerBoolean(props.showCurrentTimeButton, 'showCurrentTimeButton'))
const maskProperty = ref(props.mask ?? null)
const maskModeProperty = ref<Ui5TimePickerMaskMode>(props.maskMode ?? 'On')
const placeholderSymbolProperty = ref(props.placeholderSymbol ?? '-')
const maskWasSetByCaller = ref(props.mask != null)
const disabledGeneratedRuleSymbols = ref(new Set<string>())
const rulesProperty = shallowRef<Ui5MaskInputRule[]>([...(props.rules ?? [])])
const hideInputProperty = ref(props.hideInput ?? false)
if (props.initialFocusedDateValue && !isDateObject(props.initialFocusedDateValue))
  throw new TypeError('TimePicker initialFocusedDateValue must be a Date or null')
const initialFocusedDateValueProperty = ref(props.initialFocusedDateValue ?? null)
const localeIdProperty = ref(props.localeId ?? undefined)
const intlLocaleId = computed(() => localeIdProperty.value?.replaceAll('_', '-') || undefined)
const titleProperty = ref(props.title ?? null)
const displayFormatWasSet = ref(props.displayFormat !== undefined)
const pendingValue = ref(initialValue)
const inputText = ref(initialValue)
const displayFormatProperty = ref(props.displayFormat)
const valueFormatProperty = ref(props.valueFormat)
const displayFormatPlaceholderOverride = ref<string | null | undefined>()
const placeholderProperty = ref(props.placeholder ?? '')
const highZoom = shallowRef(typeof window !== 'undefined' && (window.visualViewport?.width || window.innerWidth) <= 320)
const numericPhonePicker = shallowRef(false)
const popupPosition = ref({ left: 0, top: 0 })
const inputsRef = ref<{ focus: () => void } | null>(null)
const popupAnchor = ref<HTMLElement | null>(null)
const popupStyle = computed(() => ({
  left: phoneDialog.value ? '0px' : `${popupPosition.value.left}px`,
  top: phoneDialog.value ? '0px' : `${popupPosition.value.top}px`,
  width: phoneDialog.value ? '100vw' : highZoom.value ? 'calc(100vw - 2px)' : undefined,
  minWidth: phoneDialog.value || highZoom.value ? '0' : undefined,
}))
const highZoomTitle = computed(() => titleProperty.value || getUi5TimePickerMessage(localeIdProperty.value, 'TIMEPICKER_DEFAULT_TITLE'))
function getPopupValueState() {
  const valueState = baseRef.value?.getValueState()
  const inheritedValueState = props.valueState ?? attrs.valueState as Ui5ObjectStatusState | undefined
  return valueState && valueState !== 'None' ? valueState : inheritedValueState ?? valueState ?? 'None'
}
function getPopupValueStateText() {
  const state = getPopupValueState()
  const inheritedValueStateText = props.valueStateText ?? attrs.valueStateText
  return state === 'None' ? '' : baseRef.value?.getValueStateText() || inheritedValueStateText || getUi5ObjectStatusStateText(localeIdProperty.value ?? localeLanguage.value, state as Ui5ObjectStatusState, null)
}
const usesNumericPicker = computed(() => highZoom.value || numericPhonePicker.value)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-timepicker-${generatedId}`)
const pickerId = computed(() => `${controlId.value}-RP-popover`)
let api!: Ui5TimePickerPublicApi
let exposedApi!: Ui5TimePickerPublicApi
provide(ui5InputBaseManagedParentKey, () => exposedApi)
provide(ui5InputBaseShouldOpenValueStateMessageKey, () => !openState.value && !isMobileDevice())
let inputChangeSequence = 0
let valueParseSequence = 0
interface ActiveValueBinding {
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  attachedModel?: Ui5ModelInstance & { detachPropertyChange?: (handler: () => void) => unknown }
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  onChange: () => void
  applying: boolean
  sequence: number
  writeSequence: number
  hasBoundMessageValueState?: boolean
}
interface ActiveTimePickerPropertyBinding {
  propertyName: string
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  attachedModel?: Ui5ModelInstance & { detachPropertyChange?: (handler: () => void) => unknown }
  stopModelWatch?: () => void
  stopValueWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  onChange: () => void
  applying: boolean
  sequence: number
  writeSequence: number
}
let valueBinding: ActiveValueBinding | undefined
let focusSelectionTimer: ReturnType<typeof setTimeout> | undefined
const timePickerPropertyBindings = new Map<string, ActiveTimePickerPropertyBinding>()
const valueBindingRevision = ref(0)
const configuredDisplayFormat = computed(() => displayFormatProperty.value || 'medium')
const valueFormat = computed(() => valueFormatProperty.value || 'medium')
function boundValueType() {
  return valueBinding?.nativeBinding?.getType?.() ?? valueBinding?.info.type
}
function boundValueTypePattern() {
  const type = boundValueType() as ReturnType<typeof boundValueType> & {
    getOutputPattern?: () => string | undefined
    getFormat?: () => { oFormatOptions?: { pattern?: string } } | undefined
    oFormat?: { oFormatOptions?: { pattern?: string } }
  }
  const outputPattern = type?.getOutputPattern?.()
  if (outputPattern)
    return outputPattern
  const format = type?.getFormat?.() ?? type?.oFormat
  return format?.oFormatOptions?.pattern || undefined
}
type BoundDateValueType = NonNullable<ReturnType<typeof boundValueType>> & {
  oFormatOptions?: { UTC?: boolean, source?: { UTC?: boolean, pattern?: string } }
  oConstraints?: { isDateOnly?: boolean }
  oInputFormat?: { parse: (value: string) => unknown }
  oOutputFormat?: { format: (value: unknown) => unknown }
  getFormat?: () => { parse?: (value: string) => unknown }
}
function boundDateTypeOptions(type: BoundDateValueType) {
  const options = type.oFormatOptions
  return {
    utc: Boolean(options?.UTC || options?.source?.UTC || type.oConstraints?.isDateOnly),
    sourcePattern: options?.source?.pattern,
  }
}
function asLocalBoundDate(value: unknown, boundType: BoundDateValueType, sourceValue?: string): Date | null {
  const { utc, sourcePattern } = boundDateTypeOptions(boundType)
  let dateValue = Array.isArray(value) ? value[0] : value
  if (typeof dateValue === 'string' && sourceValue) {
    const formatter = boundType.getFormat?.()
    if (formatter?.parse)
      dateValue = formatter.parse(sourceValue)
  }
  if (sourcePattern === 'timestamp' && (typeof dateValue === 'number' || typeof dateValue === 'string')) {
    dateValue = new Date(dateValue)
  }
  else if (sourcePattern && sourcePattern !== 'timestamp' && sourceValue && boundType.oInputFormat) {
    dateValue = boundType.oInputFormat.parse(sourceValue)
  }
  if (!isValidDateObject(dateValue))
    return null
  if (!utc)
    return dateValue
  const local = new Date(dateValue.getUTCFullYear(), dateValue.getUTCMonth(), dateValue.getUTCDate(), dateValue.getUTCHours(), dateValue.getUTCMinutes(), dateValue.getUTCSeconds(), dateValue.getUTCMilliseconds())
  local.setFullYear(dateValue.getUTCFullYear())
  return local
}
function asBoundTypeDate(localDate: Date, boundType: BoundDateValueType): unknown | PromiseLike<unknown> {
  const { utc, sourcePattern } = boundDateTypeOptions(boundType)
  let dateValue: Date | number = localDate
  if (utc) {
    dateValue = new Date(Date.UTC(localDate.getFullYear(), localDate.getMonth(), localDate.getDate(), localDate.getHours(), localDate.getMinutes(), localDate.getSeconds(), localDate.getMilliseconds()))
    dateValue.setUTCFullYear(localDate.getFullYear())
  }
  if (sourcePattern === 'timestamp' && isValidDateObject(dateValue))
    dateValue = dateValue.getTime()
  if (boundType.oOutputFormat)
    return boundType.oOutputFormat.format(dateValue)
  return boundType.formatValue(dateValue, 'string')
}
const boundOutputPattern = ref<string>()
watch(valueBindingRevision, () => {
  boundOutputPattern.value = boundValueTypePattern()
}, { flush: 'sync' })
const displayFormat = computed(() => {
  return boundOutputPattern.value || configuredDisplayFormat.value
})
const support2400Enabled = computed(() => support2400Property.value && Boolean(displayFormatProperty.value?.includes('H')))
/** The resolved display pattern for the clocks and inputs views (style names like `medium` become the locale pattern). */
const viewDisplayFormat = computed(() => getUi5TimePickerPattern(displayFormat.value, intlLocaleId.value))
const semanticMask = computed(() => createUi5TimePickerMask(displayFormat.value, intlLocaleId.value))
const effectiveMask = computed(() => maskWasSetByCaller.value ? maskProperty.value : semanticMask.value.mask)
const generatedRules = computed(() => semanticMask.value.rules.filter(rule => !disabledGeneratedRuleSymbols.value.has(rule.maskFormatSymbol)))
const effectiveRules = computed(() => [...generatedRules.value, ...rulesProperty.value])
// The semantic mask (`h9:59`) relies on MaskInput's default `9` digit rule while its generated rules are active.
const maskFormatRules = computed(() => !maskWasSetByCaller.value && disabledGeneratedRuleSymbols.value.size === 0 ? withUi5TimePickerDigitRule(effectiveRules.value) : effectiveRules.value)
function validateTimePickerRule(rule: Ui5MaskInputRule) {
  if (!rule || typeof rule.maskFormatSymbol !== 'string' || typeof rule.regex !== 'string')
    throw new TypeError('TimePicker rules require maskFormatSymbol and regex strings')
  if (!/^.$/.test(rule.maskFormatSymbol)) {
    console.error(`The mask format symbol '${rule.maskFormatSymbol}' is not valid`)
    return false
  }
  if (!/.+/.test(rule.regex)) {
    console.error(`The regex value '${rule.regex}' is not valid`)
    return false
  }
  return true
}
const placeholder = computed(() => {
  void valueBindingRevision.value
  if (placeholderProperty.value)
    return placeholderProperty.value
  if (displayFormatPlaceholderOverride.value !== undefined)
    return displayFormatPlaceholderOverride.value
  // SAPUI5 1.153: without a display format the TimePicker uses the medium time format ("e.g. 11:59:58 PM").
  const type = boundValueType() as ReturnType<typeof boundValueType> & {
    getPlaceholderText?: () => string
    getFormat?: () => { getPlaceholderText?: () => string } | undefined
    oFormat?: { getPlaceholderText?: () => string }
  }
  const typePlaceholder = type?.getPlaceholderText?.()
    ?? type?.getFormat?.()?.getPlaceholderText?.()
    ?? type?.oFormat?.getPlaceholderText?.()
  if (typePlaceholder)
    return typePlaceholder
  const locale = (localeIdProperty.value || 'en').replaceAll('-', '_').toLowerCase()
  const localeData = ui5DateFormatLocaleData as unknown as Record<string, { datePlaceholder?: string | null }>
  const language = locale.split('_')[0] || 'en'
  const template = localeData[locale]?.datePlaceholder ?? localeData[language]?.datePlaceholder ?? 'e.g. {0}'
  const sample = formatTime({ hour: 23, minute: 59, second: 58 }, displayFormat.value || 'medium')
  return template.replace('{0}', sample)
})
function isMobileDevice() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined')
    return false
  const supportsTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
  return isUi5MobileDevice(navigator.userAgent, navigator.platform, supportsTouch)
}
function isPhoneDevice() {
  if (typeof navigator === 'undefined' || typeof window === 'undefined')
    return false
  const supportsTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
  return isUi5PhoneDevice(navigator.userAgent, navigator.platform, supportsTouch)
}
const maskEnabled = computed(() => {
  if (maskModeProperty.value === 'Off')
    return false
  if (isMobileDevice())
    return false
  if (maskModeProperty.value === 'Enforce')
    return true
  const trimmedPattern = getUi5TimePickerPattern(displayFormat.value, intlLocaleId.value).replace(/hh|mm|ss/gi, '').replace(/a/i, '')
  return !/[hmsab]/i.test(trimmedPattern)
})
const timePickerOwnProps = new Set(['dateValue', 'initialFocusedDateValue', 'localeId', 'title', 'displayFormat', 'valueFormat', 'minutesStep', 'secondsStep', 'support2400', 'showCurrentTimeButton', 'mask', 'maskMode', 'placeholderSymbol', 'rules', 'hideInput'])
const inputBaseMethodNames = new Set(ui5InputBaseMetadata.getAllPublicMethods())
const inputBaseProps = computed(() => ({
  ...Object.fromEntries(Object.entries(props).filter(([name]) => !timePickerOwnProps.has(name))),
  id: controlId.value,
  value: displayValueOverride.value ?? inputText.value,
  modelValue: displayValueOverride.value ?? inputText.value,
  updateLastValueOnModelChange: false,
  enabled: enabledProperty.value,
  editable: editableProperty.value,
  placeholder: placeholder.value,
  type: 'Text',
  autocomplete: (baseRef.value?.getShowValueStateMessage() ?? (props.showValueStateMessage !== false)) ? 'off' as const : undefined,
  maxLength: 512,
  nativeReadonly: props.nativeReadonly || isMobileDevice(),
  inputAriaHaspopup: enabledProperty.value && editableProperty.value ? 'dialog' as const : undefined,
  inputAriaRoleDescription: getUi5TimePickerMessage(localeIdProperty.value, 'ACC_CTR_TYPE_TIMEINPUT'),
  inputAriaExpanded: openState.value,
  inputAriaControls: openState.value ? pickerId.value : undefined,
  inputAriaAutocomplete: 'none' as const,
  // sap.m.TimePicker#onfocusin announces the placeholder via aria-description while a masked field is empty.
  inputAriaDescription: focused.value && maskEnabled.value && !valueProperty.value && !isMobileDevice() ? placeholder.value : undefined,
}))
function getRootElement() {
  return baseRef.value?.getDomRef() ?? null
}
function getInputElement() {
  return baseRef.value?.getFocusDomRef() ?? null
}
function dateFromTime(parts: ParsedTime) {
  return new Date(1970, 0, 1, parts.hour, parts.minute, parts.second, 0)
}
function isValidDateObject(value: unknown): value is Date {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function'))
    return false
  try {
    return Number.isFinite(Reflect.apply(Date.prototype.getTime, value, []))
  }
  catch {
    return false
  }
}
function isDateObject(value: unknown): value is Date {
  return value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Date]'
}
function dateValuesEqual(left: Date | null, right: Date | null) {
  return left === right || (
    left !== null
    && right !== null
    && left.constructor === right.constructor
    && left.valueOf() === right.valueOf()
  )
}
function fireChangeIfValueChanged(value: string, valid: boolean, event?: Event) {
  const normalizedValue = value ? value.trim() : value
  if (normalizedValue === lastChangeValue.value)
    return
  lastChangeValue.value = normalizedValue
  emit('change', value, valid, event)
}
function setValueFromUser(value: string, valid: boolean, event?: Event) {
  const previousLastChangeValue = lastChangeValue.value
  api.setValue(value)
  lastChangeValue.value = previousLastChangeValue
  fireChangeIfValueChanged(value, valid, event)
}
function timeFromDate(value: Date): ParsedTime {
  return { hour: value.getHours(), minute: value.getMinutes(), second: value.getSeconds() }
}
function isStoredEndOfDay(value: Date | null) {
  return Boolean(value && support2400Enabled.value && value.getHours() === 0 && lastChangeValue.value.includes('24'))
}
function formatBoundTimeValue(value: Date, type: BoundDateValueType, pattern: string, endOfDay: boolean) {
  const formatted = asBoundTypeDate(value, type)
  if (!endOfDay || !pattern.includes('H'))
    return formatted
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    return Promise.resolve(formatted).then(result => replaceZeroHoursWith24(String(result ?? ''), pattern))
  return replaceZeroHoursWith24(String(formatted ?? ''), pattern)
}
let dateValueFormatSequence = 0
let displayValueFormatSequence = 0
function syncFromDateValue(value: Date | null, notifyModel = false): boolean | Promise<boolean> {
  const sequence = ++dateValueFormatSequence
  const type = boundValueType()
  const endOfDay = isStoredEndOfDay(value)
  const outputPattern = boundValueTypePattern() || valueFormat.value
  let formatted: unknown | PromiseLike<unknown>
  try {
    formatted = value && type
      ? formatBoundTimeValue(value, type as BoundDateValueType, outputPattern, endOfDay)
      : value ? formatTime({ ...timeFromDate(value), endOfDay: endOfDay && outputPattern.includes('H') }, outputPattern) : ''
  }
  catch {
    return false
  }
  const apply = (formattedValue: unknown) => {
    if (sequence !== dateValueFormatSequence || dateValueProperty.value !== value)
      return false
    const nextValue = String(formattedValue ?? '')
    const valueChanged = nextValue !== valueProperty.value
    valueProperty.value = nextValue
    valueIsValid.value = true
    inputText.value = value
      ? type
        ? String(formattedValue ?? '')
        : formatTime({ ...timeFromDate(value), endOfDay: endOfDay && displayFormat.value.includes('H') }, displayFormat.value)
      : ''
    pendingValue.value = inputText.value
    if (notifyModel && valueChanged) {
      emit('update:modelValue', valueProperty.value)
      emit('update:value', valueProperty.value)
    }
    return true
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    return Promise.resolve(formatted).then(apply, () => false)
  return apply(formatted)
}
function updateDateValue(value: Date | null, notifyModel = false) {
  displayValueOverride.value = undefined
  dateValueProperty.value = value
  valueIsValid.value = true
  const formatted = syncFromDateValue(value, notifyModel)
  emit('update:dateValue', value)
  return formatted
}
function updateDisplayValueForFormatChange() {
  const dateValue = dateValueProperty.value
  if (!dateValue)
    return
  const sequence = ++displayValueFormatSequence
  const formatted = formatDateValueForDisplay(dateValue)
  const apply = (value: unknown) => {
    if (sequence !== displayValueFormatSequence || dateValueProperty.value !== dateValue)
      return
    const output = String(value ?? '')
    inputText.value = output
    pendingValue.value = inputText.value
    baseRef.value?.updateDomValue(inputText.value)
    baseRef.value?.setLastValue(inputText.value)
    valueAtFocus.value = inputText.value
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    void Promise.resolve(formatted).then(apply, () => apply(''))
  else
    apply(formatted)
}
function formatDateValueForDisplay(dateValue: Date): unknown | PromiseLike<unknown> {
  if (!isValidDateObject(dateValue))
    return ''
  const type = boundValueType() as BoundDateValueType | undefined
  const endOfDay = isEndOfDayDate(dateValue)
  try {
    return type
      ? asBoundTypeDate(dateValue, type)
      : formatTime({ ...timeFromDate(dateValue), endOfDay }, displayFormat.value)
  }
  catch {
    return ''
  }
}
function isEndOfDayDate(dateValue: Date) {
  return support2400Enabled.value && dateValue.getHours() === 0 && lastChangeValue.value.includes('24')
}
function replaceZeroHoursWith24(value: string, pattern: string) {
  const doubleHourIndex = pattern.indexOf('HH')
  const hourIndex = pattern.indexOf('H')
  if (hourIndex < 0)
    return value
  const digits = doubleHourIndex < 0 ? 1 : 2
  const start = doubleHourIndex < 0 ? hourIndex : doubleHourIndex
  const hasLeadingMaskSpace = value.charAt(hourIndex) === ' '
  const skipLeadingSpace = hasLeadingMaskSpace ? 1 : 0
  const suffixStart = start + skipLeadingSpace + digits
  const withoutHour = `${value.slice(0, start)}${value.slice(suffixStart)}`
  if (/[1-9]/.test(withoutHour))
    return value
  return `${value.slice(0, start)}24${value.slice(suffixStart)}`
}
function setDateValue(value?: Date | null) {
  placeholderSymbolProperty.value = '-'
  if (value != null && !isDateObject(value))
    throw new TypeError('TimePicker dateValue must be a Date or null')
  const normalizedValue = value ?? null
  const currentDateValue = dateValueProperty.value
  if (dateValuesEqual(normalizedValue, currentDateValue))
    return
  if (normalizedValue && !isValidDateObject(normalizedValue)) {
    const valueChanged = valueProperty.value !== ''
    dateValueProperty.value = normalizedValue
    valueProperty.value = ''
    inputText.value = ''
    pendingValue.value = ''
    emit('update:dateValue', normalizedValue)
    if (valueChanged) {
      emit('update:modelValue', '')
      emit('update:value', '')
    }
    if (valueChanged)
      baseRef.value?.setLastValue('')
    return
  }
  const previousValue = valueProperty.value
  const formatted = updateDateValue(normalizedValue, true)
  const updateLastValue = () => {
    if (valueProperty.value !== previousValue)
      baseRef.value?.setLastValue(valueProperty.value)
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    void Promise.resolve(formatted).then(updateLastValue)
  else
    updateLastValue()
  valueIsValid.value = true
}
async function increaseTime(amount: number, unit: 'hour' | 'minute' | 'second') {
  const oldDate = dateValueProperty.value
  if (!oldDate || !enabledProperty.value || !editableProperty.value)
    return

  const nextDate = new Date(oldDate.getTime())
  let milliseconds: number
  if (unit === 'hour') {
    nextDate.setHours(nextDate.getHours() + amount)
    milliseconds = 60 * 60 * 1000
  }
  else if (unit === 'minute') {
    nextDate.setMinutes(nextDate.getMinutes() + amount)
    milliseconds = 60 * 1000
  }
  else {
    nextDate.setSeconds(nextDate.getSeconds() + amount)
    milliseconds = 1000
  }

  if (amount < 0 && nextDate.getTime() - oldDate.getTime() !== amount * milliseconds)
    nextDate.setTime(oldDate.getTime() + amount * milliseconds)

  const previousValue = valueProperty.value
  if (await updateDateValue(nextDate, true) && valueProperty.value !== previousValue) {
    lastChangeValue.value = previousValue
    fireChangeIfValueChanged(valueProperty.value, true)
  }
}
function formFormattedValue() {
  const dateValue = dateValueProperty.value
  if (!dateValue || !isValidDateObject(dateValue))
    return ''
  const type = boundValueType()
  try {
    const formatted = type
      ? asBoundTypeDate(dateValue, type as BoundDateValueType)
      : formatTime(timeFromDate(dateValue), displayFormat.value)
    return formatted && typeof formatted === 'object' && 'then' in formatted ? '' : String(formatted ?? '')
  }
  catch {
    return ''
  }
}
function syncFromValue(value: string, clearInvalidDateValue = false) {
  displayValueOverride.value = undefined
  inputChangeSequence++
  const parseSequence = ++valueParseSequence
  valueProperty.value = value
  valueIsValid.value = !value.trim()
  const type = boundValueType()
  if (type?.parseValue && value.trim()) {
    inputText.value = value
    pendingValue.value = value
    try {
      const parsed = type.parseValue(value, 'string')
      const applyParsedDate = (parsedValue: unknown) => {
        if (parseSequence !== valueParseSequence || valueProperty.value !== value)
          return
        const localDate = asLocalBoundDate(parsedValue, type as BoundDateValueType, value)
        valueIsValid.value = Boolean(localDate)
        if (localDate)
          dateValueProperty.value = localDate
        else if (clearInvalidDateValue)
          dateValueProperty.value = null
      }
      if (parsed && typeof parsed === 'object' && 'then' in parsed) {
        void Promise.resolve(parsed).then(applyParsedDate, () => undefined)
      }
      else {
        const localDate = asLocalBoundDate(parsed, type as BoundDateValueType, value)
        valueIsValid.value = Boolean(localDate)
        if (localDate)
          dateValueProperty.value = localDate
        else if (clearInvalidDateValue)
          dateValueProperty.value = null
      }
    }
    catch {
      valueIsValid.value = false
      if (clearInvalidDateValue)
        dateValueProperty.value = null
      // Keep the external binding string visible when its type rejects parsing.
    }
    return
  }
  const parsed = parseTime(value, valueFormat.value)
  valueIsValid.value = !value.trim() || Boolean(parsed)
  if (parsed) {
    dateValueProperty.value = dateFromTime(parsed)
  }
  else if (value.trim() && clearInvalidDateValue) {
    dateValueProperty.value = null
  }
  else if (!value.trim()) {
    dateValueProperty.value = null
  }
  inputText.value = parsed?.endOfDay && support2400Enabled.value
    ? value
    : parsed ? formatTime(parsed, displayFormat.value) : value
  pendingValue.value = inputText.value
}
function reparseValueFormat(value: string) {
  if (!value)
    return
  inputChangeSequence++
  const parseSequence = ++valueParseSequence
  const type = boundValueType()
  const applyDateValue = (dateValue: Date | null) => {
    if (parseSequence !== valueParseSequence || valueProperty.value !== value)
      return
    valueIsValid.value = Boolean(dateValue)
    if (!dateValue)
      return
    displayValueOverride.value = undefined
    const previousDateValue = dateValueProperty.value
    dateValueProperty.value = dateValue
    if (!dateValuesEqual(previousDateValue, dateValue))
      emit('update:dateValue', dateValue)
    const endOfDay = isEndOfDayDate(dateValue)
    const formatted = formatDateValueForDisplay(dateValue)
    const applyDisplayValue = (formattedValue: unknown) => {
      if (parseSequence !== valueParseSequence || valueProperty.value !== value || dateValueProperty.value !== dateValue)
        return
      const output = String(formattedValue ?? '')
      const displayValue = type
        ? (endOfDay ? replaceZeroHoursWith24(formatTime({ ...timeFromDate(dateValue), endOfDay }, displayFormat.value), displayFormat.value) : formatTime(timeFromDate(dateValue), displayFormat.value))
        : output
      inputText.value = displayValue
      pendingValue.value = displayValue
      baseRef.value?.updateDomValue(displayValue)
      if (!getInputElement()?.isConnected) {
        const valueChanged = valueProperty.value !== output
        valueProperty.value = output
        lastChangeValue.value = output
        baseRef.value?.setLastValue(output)
        if (valueChanged) {
          emit('update:modelValue', output)
          emit('update:value', output)
        }
      }
    }
    if (formatted && typeof formatted === 'object' && 'then' in formatted)
      void Promise.resolve(formatted).then(applyDisplayValue, () => applyDisplayValue(''))
    else
      applyDisplayValue(formatted)
  }
  if (type?.parseValue) {
    try {
      const parsed = type.parseValue(value, 'string')
      if (parsed && typeof parsed === 'object' && 'then' in parsed) {
        void Promise.resolve(parsed).then(
          parsedValue => applyDateValue(asLocalBoundDate(parsedValue, type as BoundDateValueType, value)),
          () => applyDateValue(null),
        )
      }
      else {
        applyDateValue(asLocalBoundDate(parsed, type as BoundDateValueType, value))
      }
    }
    catch {
      applyDateValue(null)
    }
    return
  }
  const parsed = parseTime(value, valueFormat.value)
  applyDateValue(parsed ? dateFromTime(parsed) : null)
}
function normalizeBindingInfo(bindingInput: Ui5BindingInput) {
  const info: Ui5BindingInfo & { model?: string } = typeof bindingInput === 'string' ? { path: bindingInput } : { ...bindingInput }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  return info
}
function resolveBindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}
function readModelPath(model: unknown, path: string): unknown {
  if (!model || typeof model !== 'object')
    return undefined
  const source = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (source.getProperty)
    return source.getProperty(path)
  if (source.getObject)
    return source.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}
function writeModelPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const destination = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (destination.setProperty) {
    destination.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let target = model as Record<string, unknown>
  for (const segment of segments) {
    const child = target[segment]
    if (!child || typeof child !== 'object')
      return
    target = child as Record<string, unknown>
  }
  target[last] = value
}
function valueBindingMode(active: ActiveValueBinding): 'OneWay' | 'TwoWay' | 'OneTime' {
  return active.info.mode ?? active.nativeBinding?.getBindingMode?.() ?? (active.info.formatter ? 'OneWay' : 'TwoWay')
}
function disposeValueBinding(active: ActiveValueBinding) {
  clearBoundMessageValueState(active)
  active.sequence++
  active.writeSequence++
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.stopContextWatch?.()
  active.stopContextWatch = undefined
  active.stopModelValueWatch?.()
  active.stopModelValueWatch = undefined
  active.stopPropertyWatch?.()
  active.stopPropertyWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.attachedModel?.detachPropertyChange?.(active.onChange)
  active.attachedModel = undefined
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
}
function clearBoundMessageValueState(active: ActiveValueBinding) {
  if (!active.hasBoundMessageValueState)
    return
  active.hasBoundMessageValueState = false
  baseRef.value?.setValueState('None')
  baseRef.value?.setValueStateText('')
}
function applyBoundValue(active: ActiveValueBinding, externalValue: unknown) {
  const sequence = ++active.sequence
  const format = (value: unknown) => {
    if (active.info.formatter)
      return active.info.formatter.call(api, value)
    if (!active.nativeBinding?.getExternalValue && active.info.type?.formatValue)
      return active.info.type.formatValue(value, 'string')
    return value
  }
  let formatted: unknown | PromiseLike<unknown>
  try {
    formatted = format(externalValue)
  }
  catch {
    return
  }
  const apply = (value: unknown) => {
    if (sequence !== active.sequence)
      return
    const userText = inputText.value
    const preserveUserText = focused.value && userText !== valueProperty.value
    active.applying = true
    try {
      api.setValue(String(value ?? ''))
      const nativeValueState = active.nativeBinding?.getValueState?.()
      if (nativeValueState && (nativeValueState !== 'None' || active.hasBoundMessageValueState)) {
        baseRef.value?.setValueState(nativeValueState as Ui5ValueState)
        baseRef.value?.setValueStateText(active.nativeBinding?.getValueStateText?.() ?? '')
        active.hasBoundMessageValueState = nativeValueState !== 'None'
      }
      else {
        clearBoundMessageValueState(active)
      }
    }
    finally {
      active.applying = false
    }
    if (preserveUserText) {
      inputText.value = userText!
      pendingValue.value = userText!
      baseRef.value?.setValue(userText!)
    }
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    void Promise.resolve(formatted).then(apply, () => undefined)
  else
    apply(formatted)
}
function syncFromBinding(active: ActiveValueBinding) {
  const value = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
    ?? (active.resolvedPath ? readModelPath(modelContext.getModel(active.modelName), active.resolvedPath) : active.info.value)
  if (value && typeof value === 'object' && 'then' in value)
    void Promise.resolve(value).then(next => applyBoundValue(active, next), () => undefined)
  else
    applyBoundValue(active, value)
}
function writeBoundValue(active: ActiveValueBinding, value: string) {
  if (active.applying || valueBindingMode(active) !== 'TwoWay' || active.info.formatter)
    return
  const writeSequence = ++active.writeSequence
  const isCurrentWrite = () => writeSequence === active.writeSequence
  const binding = active.nativeBinding
  if (binding?.setExternalValue) {
    void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    return
  }
  const type = binding?.getType?.() ?? active.info.type
  let parsed: unknown | PromiseLike<unknown>
  try {
    parsed = type?.parseValue ? type.parseValue(value, 'string') : value
  }
  catch {
    return
  }
  const writeParsed = (modelValue: unknown) => {
    if (!isCurrentWrite())
      return
    if (binding?.setValue) {
      void Promise.resolve(binding.setValue(modelValue)).catch(() => undefined)
    }
    else if (active.resolvedPath) {
      writeModelPath(modelContext.getModel(active.modelName), active.resolvedPath, modelValue)
    }
  }
  const write = (modelValue: unknown) => {
    if (!isCurrentWrite())
      return
    if (type?.validateValue) {
      try {
        const validation = type.validateValue(modelValue)
        if (validation && typeof validation === 'object' && 'then' in validation) {
          void Promise.resolve(validation).then(() => isCurrentWrite() && writeParsed(modelValue), () => undefined)
          return
        }
      }
      catch {
        return
      }
    }
    writeParsed(modelValue)
  }
  if (parsed && typeof parsed === 'object' && 'then' in parsed)
    void Promise.resolve(parsed).then(write, () => undefined)
  else
    write(parsed)
}
function isBaseInputProperty(propertyName: string) {
  return Boolean(ui5InputBaseMetadata.getAllProperties()[propertyName])
}
function propertyBindingMode(active: ActiveTimePickerPropertyBinding): 'OneWay' | 'TwoWay' | 'OneTime' {
  return active.info.mode ?? active.nativeBinding?.getBindingMode?.() ?? (active.info.formatter ? 'OneWay' : 'TwoWay')
}
function disposeTimePickerPropertyBinding(active: ActiveTimePickerPropertyBinding) {
  active.sequence++
  active.writeSequence++
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.stopModelValueWatch?.()
  active.stopPropertyWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.attachedModel?.detachPropertyChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
}
function writeBoundTimePickerProperty(active: ActiveTimePickerPropertyBinding, value: unknown) {
  if (active.applying || propertyBindingMode(active) !== 'TwoWay' || active.info.formatter)
    return
  const sequence = ++active.writeSequence
  const writeParsedValue = (modelValue: unknown) => {
    if (sequence !== active.writeSequence)
      return
    if (active.nativeBinding?.setExternalValue) {
      void Promise.resolve(active.nativeBinding.setExternalValue(modelValue)).catch(() => undefined)
    }
    else if (active.nativeBinding?.setValue) {
      void Promise.resolve(active.nativeBinding.setValue(modelValue)).catch(() => undefined)
    }
    else if (active.resolvedPath) {
      writeModelPath(modelContext.getModel(active.modelName), active.resolvedPath, modelValue)
    }
  }
  const validateAndWrite = (modelValue: unknown) => {
    if (sequence !== active.writeSequence)
      return
    const type = active.nativeBinding?.getType?.() ?? active.info.type
    if (!type?.validateValue) {
      writeParsedValue(modelValue)
      return
    }
    try {
      const validation = type.validateValue(modelValue)
      if (validation && typeof validation === 'object' && 'then' in validation) {
        void Promise.resolve(validation).then(() => writeParsedValue(modelValue), () => undefined)
        return
      }
    }
    catch {
      return
    }
    writeParsedValue(modelValue)
  }
  const type = active.nativeBinding?.getType?.() ?? active.info.type
  if (!active.nativeBinding?.setExternalValue && type?.parseValue) {
    try {
      const parsed = type.parseValue(value, active.info.internalType ?? 'any')
      if (parsed && typeof parsed === 'object' && 'then' in parsed) {
        void Promise.resolve(parsed).then(validateAndWrite, () => undefined)
        return
      }
      validateAndWrite(parsed)
      return
    }
    catch {
      return
    }
  }
  validateAndWrite(value)
}
function bindTimePickerProperty(propertyName: string, bindingInput: Ui5BindingInput) {
  if (timePickerPropertyBindings.has(propertyName))
    unbindProperty(propertyName, true)
  const info = normalizeBindingInfo(bindingInput)
  const modelName = info.model ?? ''
  const active: ActiveTimePickerPropertyBinding = {
    propertyName,
    info,
    modelName,
    applying: false,
    sequence: 0,
    writeSequence: 0,
    onChange: () => {},
  }
  const apply = (externalValue: unknown) => {
    const sequence = ++active.sequence
    let nextValue: unknown
    try {
      const hasNativeExternalValue = Boolean(active.nativeBinding?.getExternalValue)
      const bindingFormatter = hasNativeExternalValue ? active.nativeBinding?.getFormatter?.() : undefined
      const formatter = bindingFormatter ? undefined : info.formatter
      const type = active.nativeBinding?.getType?.() ?? info.type
      if (formatter)
        nextValue = formatter.call(api, externalValue)
      else if (!hasNativeExternalValue && type?.formatValue)
        nextValue = type.formatValue(externalValue, info.internalType ?? 'any')
      else
        nextValue = externalValue
    }
    catch {
      return
    }
    const commit = (value: unknown) => {
      if (sequence !== active.sequence)
        return
      active.applying = true
      try {
        api.setProperty(propertyName, value)
      }
      finally {
        active.applying = false
      }
    }
    if (nextValue && typeof nextValue === 'object' && 'then' in nextValue)
      void Promise.resolve(nextValue).then(commit, () => undefined)
    else
      commit(nextValue)
  }
  active.onChange = () => {
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath ? readModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value)
    if (rawValue && typeof rawValue === 'object' && 'then' in rawValue)
      void Promise.resolve(rawValue).then(apply, () => undefined)
    else
      apply(rawValue)
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.stopModelValueWatch?.()
    active.stopModelValueWatch = undefined
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.attachedModel?.detachPropertyChange?.(active.onChange)
    active.attachedModel = undefined
    active.nativeBinding = undefined
    active.resolvedPath = undefined
    if (!model) {
      if (!info.path)
        active.onChange()
      return
    }
    if (info.path) {
      active.resolvedPath = resolveBindingPath(modelName, info.path)
      const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
      const context = modelContext.getBindingContext(modelName)
      const parameters = {
        ...info.parameters,
        ...(info.mode ? { mode: info.mode } : {}),
        ...(info.type ? { type: info.type } : {}),
        ...(info.internalType ? { internalType: info.internalType } : {}),
        ...(info.formatter ? { formatter: info.formatter.bind(api) } : {}),
      }
      active.nativeBinding = bindable.bindProperty?.(info.path, context, Object.keys(parameters).length ? parameters : undefined)
      active.nativeBinding?.attachChange?.(active.onChange)
    }
    if (propertyBindingMode(active) === 'OneTime') {
      active.onChange()
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
      return
    }
    active.stopValueWatch?.()
    active.stopModelValueWatch = watch(
      () => active.nativeBinding?.getValue?.() ?? (active.resolvedPath ? readModelPath(model, active.resolvedPath) : info.value),
      active.onChange,
      { immediate: true, flush: 'sync' },
    )
    if (!active.nativeBinding) {
      const observable = model as Ui5ModelInstance & { attachPropertyChange?: (handler: () => void) => unknown }
      if (observable.attachPropertyChange) {
        observable.attachPropertyChange(active.onChange)
        active.attachedModel = model as ActiveTimePickerPropertyBinding['attachedModel']
      }
    }
  }
  timePickerPropertyBindings.set(propertyName, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
    if (modelContext.getModel(modelName) && propertyBindingMode(active) === 'OneTime') {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
    }
  }
  else {
    apply(info.value)
  }
  active.stopPropertyWatch = watch(() => api.getProperty(propertyName), value => writeBoundTimePickerProperty(active, value), { flush: 'sync' })
}
function bindProperty(propertyName: string, bindingInput: Ui5BindingInput) {
  if (propertyName !== 'value') {
    if (isBaseInputProperty(propertyName)) {
      baseRef.value?.bindProperty(propertyName, bindingInput)
      return api
    }
    if (ui5TimePickerMetadata.getAllProperties()[propertyName]) {
      bindTimePickerProperty(propertyName, bindingInput)
      return api
    }
    throw new Error(`Property "${propertyName}" does not exist in sap.m.TimePicker.`)
  }
  if (valueBinding)
    unbindProperty(propertyName, true)
  const info = normalizeBindingInfo(bindingInput)
  const modelName = info.model ?? ''
  const active: ActiveValueBinding = { info, modelName, applying: false, sequence: 0, writeSequence: 0, onChange: () => {} }
  active.onChange = () => syncFromBinding(active)
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.stopModelValueWatch?.()
    active.stopModelValueWatch = undefined
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.attachedModel?.detachPropertyChange?.(active.onChange)
    active.attachedModel = undefined
    active.nativeBinding = undefined
    active.resolvedPath = undefined
    valueBindingRevision.value++
    if (!model) {
      if (!info.path)
        syncFromBinding(active)
      return
    }
    if (info.path) {
      active.resolvedPath = resolveBindingPath(modelName, info.path)
      const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
      const context = modelContext.getBindingContext(modelName)
      const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
      active.nativeBinding = bindable.bindProperty?.(info.path, context, Object.keys(parameters).length ? parameters : undefined)
      valueBindingRevision.value++
      active.nativeBinding?.attachChange?.(active.onChange)
    }
    if (valueBindingMode(active) === 'OneTime') {
      syncFromBinding(active)
      return
    }
    active.stopModelValueWatch = watch(
      () => active.nativeBinding?.getValue?.() ?? (active.resolvedPath ? readModelPath(model, active.resolvedPath) : info.value),
      active.onChange,
      { immediate: true, flush: 'sync' },
    )
    const observable = model as Ui5ModelInstance & { attachPropertyChange?: (handler: () => void) => unknown }
    if (!active.nativeBinding && observable.attachPropertyChange) {
      observable.attachPropertyChange(active.onChange)
      active.attachedModel = model as ActiveValueBinding['attachedModel']
    }
  }
  valueBinding = active
  valueBindingRevision.value++
  if (!info.path) {
    applyBoundValue(active, info.value)
  }
  else {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  }
  active.stopPropertyWatch = watch(() => valueProperty.value, value => writeBoundValue(active, value), { flush: 'sync' })
  return api
}
function unbindProperty(propertyName: string, suppressReset = false) {
  if (propertyName !== 'value') {
    const propertyBinding = timePickerPropertyBindings.get(propertyName)
    if (propertyBinding) {
      disposeTimePickerPropertyBinding(propertyBinding)
      timePickerPropertyBindings.delete(propertyName)
      if (!suppressReset) {
        const defaultValue = ui5TimePickerMetadata.getAllProperties()[propertyName]?.defaultValue
        api.setProperty(propertyName, defaultValue)
      }
    }
    else if (isBaseInputProperty(propertyName)) {
      baseRef.value?.unbindProperty(propertyName, suppressReset)
    }
    else if (!ui5TimePickerMetadata.getAllProperties()[propertyName]) {
      throw new Error(`Property "${propertyName}" does not exist in sap.m.TimePicker.`)
    }
    return api
  }
  if (valueBinding) {
    disposeValueBinding(valueBinding)
    valueBinding = undefined
    valueBindingRevision.value++
    if (!suppressReset)
      api.setValue('')
  }
  return api
}
watch(() => props.enabled, value => enabledProperty.value = value)
watch(() => props.editable, value => editableProperty.value = value)
watch(() => props.placeholder, (value) => {
  placeholderProperty.value = value ?? ''
  displayFormatPlaceholderOverride.value = undefined
})
watch(() => props.modelValue ?? props.value ?? '', (value) => {
  displayValueOverride.value = undefined
  if (value !== valueProperty.value) {
    lastChangeValue.value = value
    const previousDateValue = dateValueProperty.value
    syncFromValue(value, true)
    valueAtFocus.value = inputText.value
    if (!dateValuesEqual(previousDateValue, dateValueProperty.value))
      emit('update:dateValue', dateValueProperty.value)
    baseRef.value?.setLastValue(inputText.value)
    return
  }
  placeholderSymbolProperty.value = '-'
  syncFromValue(value)
})
watch(() => props.displayFormat, (value) => {
  displayFormatPlaceholderOverride.value = undefined
  displayFormatWasSet.value = true
  displayFormatProperty.value = value
  maskWasSetByCaller.value = false
  disabledGeneratedRuleSymbols.value = new Set()
  api.setPlaceholder(placeholder.value)
  if (!dateValueProperty.value) {
    displayValueOverride.value = ''
    return
  }
  displayValueOverride.value = undefined
  updateDisplayValueForFormatChange()
})
watch(() => props.valueFormat, (value) => {
  valueFormatProperty.value = value
  if (valueProperty.value)
    reparseValueFormat(valueProperty.value)
})
watch(() => props.minutesStep, value => minutesStepProperty.value = normalizeTimeStep(value, 'minutesStep'))
watch(() => props.secondsStep, value => secondsStepProperty.value = normalizeTimeStep(value, 'secondsStep'))
watch(() => props.support2400, (value) => {
  support2400Property.value = requireTimePickerBoolean(value, 'support2400')
  placeholderSymbolProperty.value = '-'
})
watch(() => props.showCurrentTimeButton, value => showCurrentTimeButtonProperty.value = requireTimePickerBoolean(value, 'showCurrentTimeButton'))
watch(() => props.mask, (value) => {
  maskWasSetByCaller.value = true
  maskProperty.value = value ?? null
})
watch(() => props.maskMode, value => maskModeProperty.value = value ?? 'On')
watch(() => props.placeholderSymbol, value => placeholderSymbolProperty.value = value ?? '-')
watch(() => props.rules, value => rulesProperty.value = [...(value ?? [])])
watch(() => props.hideInput, value => hideInputProperty.value = value ?? false)
watch(() => props.localeId, (value) => {
  localeIdProperty.value = value ?? undefined
  maskWasSetByCaller.value = false
  disabledGeneratedRuleSymbols.value = new Set()
  placeholderSymbolProperty.value = '-'
  if (valueProperty.value) {
    const previousDateValue = dateValueProperty.value
    syncFromValue(valueProperty.value)
    baseRef.value?.setLastValue(inputText.value)
    if (!dateValuesEqual(previousDateValue, dateValueProperty.value))
      emit('update:dateValue', dateValueProperty.value)
  }
})
watch(() => props.title, value => titleProperty.value = value ?? null)
watch(() => props.dateValue, (value) => {
  const previousDateValue = dateValueProperty.value
  const previousValue = valueProperty.value
  const nextDateValue = value ?? null
  if (dateValuesEqual(nextDateValue, previousDateValue))
    return
  const formatted = updateDateValue(nextDateValue, false)
  const updateLastValue = () => {
    if (valueProperty.value !== previousValue)
      baseRef.value?.setLastValue(valueProperty.value)
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    void Promise.resolve(formatted).then(updateLastValue)
  else
    updateLastValue()
  valueAtFocus.value = inputText.value
  if (!Number.isFinite(nextDateValue?.getTime() ?? 0)) {
    valueProperty.value = ''
    inputText.value = ''
    pendingValue.value = ''
  }
})
watch(() => props.initialFocusedDateValue, (value) => {
  if (value && !isDateObject(value))
    throw new TypeError('TimePicker initialFocusedDateValue must be a Date or null')
  initialFocusedDateValueProperty.value = value ?? null
})
if (props.dateValue && Number.isFinite(props.dateValue.getTime())) {
  dateValueProperty.value = props.dateValue
  syncFromDateValue(props.dateValue)
}
else {
  syncFromValue(initialValue)
}
function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
function normalizeDateFormatInput(value: string) {
  return value.replace(/[\u061c\u200e\u200f\u202a\u202b\u202c]/g, '').replace(/\s/g, ' ')
}
function normalizeDayPeriod(value: string, locale?: string) {
  return normalizeDateFormatInput(value).toLocaleLowerCase(locale).replace(/[.\s]/g, '')
}
function flexibleDayPeriodName(date: Date, token: string, locale?: string) {
  return getUi5FlexibleDayPeriodName(date.getHours(), date.getMinutes(), token, locale)
}
function escapeDateFormatLiteral(value: string) {
  const dashes = '-~\u2010\u2011\u2012\u2013\u2014\ufe58\ufe63\uff0d\uff5e'
  return Array.from(normalizeDateFormatInput(value), character => character === ' '
    ? '\\s*'
    : dashes.includes(character)
      ? '[-~\\u2010\\u2011\\u2012\\u2013\\u2014\\ufe58\\ufe63\\uff0d\\uff5e]'
      : escapeRegExp(character)).join('')
}
function getLocalizedDigitMap(locale?: string) {
  return new Map(Array.from({ length: 10 }, (_, digit) => [new Intl.NumberFormat(locale, { useGrouping: false }).format(digit), String(digit)]))
}
function normalizeLocalizedDigits(value: string, locale?: string) {
  const digitMap = getLocalizedDigitMap(locale)
  return Array.from(value, digit => digitMap.get(digit) ?? digit).join('')
}
interface ParsedTime { hour: number, minute: number, second: number, endOfDay?: boolean }
function parseTime(value: string, pattern = displayFormat.value): ParsedTime | undefined {
  const parsed = parseTimeExact(value, pattern)
  if (parsed)
    return parsed

  // Match DateFormat's pinned TimeFormat fallback order after the requested pattern fails.
  for (const fallbackPattern of ['short', 'medium', 'HH:mm:ss', 'HHmmss']) {
    const fallback = parseTimeExact(value, fallbackPattern, fallbackPattern === 'HH:mm:ss' || fallbackPattern === 'HHmmss')
    if (fallback)
      return fallback
  }
  return undefined
}

function parseTimeExact(value: string, pattern: string, strictWidths = false): ParsedTime | undefined {
  if (!value.trim())
    return undefined
  if (pattern === 'short' || pattern === 'medium')
    return parseTimeExact(value, getUi5TimePickerPattern(pattern, intlLocaleId.value), strictWidths)
  if (pattern === 'long') {
    const locale = intlLocaleId.value
    const formatter = new Intl.DateTimeFormat(locale, { timeStyle: pattern as Intl.DateTimeFormatOptions['timeStyle'] })
    const sample = new Date(1970, 0, 1, 13, 45, 30)
    const formattedParts = formatter.formatToParts(sample)
    const fields: Array<'hour' | 'minute' | 'second' | 'dayPeriod'> = []
    let expression = '^\\s*'
    for (const part of formattedParts) {
      if (part.type === 'hour' || part.type === 'minute' || part.type === 'second' || part.type === 'dayPeriod') {
        fields.push(part.type)
        expression += part.type === 'dayPeriod' ? '([\\p{L}\\p{M}.\\s]+)' : '([\\p{N}]{1,2})'
      }
      else {
        expression += escapeDateFormatLiteral(part.value)
      }
    }
    const match = new RegExp(`${expression}\\s*$`, 'iu').exec(normalizeDateFormatInput(value).trim())
    if (!match)
      return undefined
    const localDigits = getLocalizedDigitMap(locale)
    const parsed = new Map(fields.map((field, index) => [field, match[index + 1] ?? '']))
    const number = (field: 'hour' | 'minute' | 'second') => Number(Array.from(parsed.get(field) ?? '').map(char => localDigits.get(char) ?? char).join(''))
    let hour = number('hour')
    const minute = parsed.has('minute') ? number('minute') : 0
    const second = parsed.has('second') ? number('second') : 0
    const hourCycle = formatter.resolvedOptions().hourCycle
    if (hourCycle === 'h11' || hourCycle === 'h12') {
      const dayPeriod = parsed.get('dayPeriod') ? normalizeDayPeriod(parsed.get('dayPeriod')!, locale) : undefined
      const periods = [getUi5TimePickerDayPeriod(locale, 'am'), getUi5TimePickerDayPeriod(locale, 'pm')].map(value => normalizeDayPeriod(value ?? '', locale))
      if (!dayPeriod || !periods.includes(dayPeriod))
        return undefined
      hour = (hour % 12) + (dayPeriod === periods[1] ? 12 : 0)
    }
    else if (hourCycle === 'h24' && hour === 24) {
      hour = 0
    }
    return hour <= 23 && minute <= 59 && second <= 59 ? { hour, minute, second } : undefined
  }
  const tokenPattern = /'(?:''|[^'])*'|H{1,2}|k{1,2}|K{1,2}|h{1,2}|m{1,2}|s{1,2}|B{1,5}|a|./g
  const fields: string[] = []
  let expression = '^\\s*'
  for (const match of pattern.matchAll(tokenPattern)) {
    const token = match[0]
    if (token.startsWith('\'')) {
      expression += escapeDateFormatLiteral(token.slice(1, -1).replace(/''/g, '\''))
      continue
    }
    if (!/^(?:H{1,2}|k{1,2}|K{1,2}|h{1,2}|m{1,2}|s{1,2}|B{1,5}|a)$/.test(token)) {
      expression += escapeDateFormatLiteral(token)
      continue
    }
    fields.push(token)
    expression += token === 'a' || token.startsWith('B')
      ? '(.+?)'
      : `([\\p{N}]{${strictWidths && token.length === 2 ? 2 : 1},${strictWidths && token.length === 2 ? 2 : 2}})`
  }
  expression += '\\s*$'
  const match = new RegExp(expression, 'iu').exec(normalizeDateFormatInput(value).trim())
  if (!match)
    return undefined
  const parsed: Record<string, string> = {}
  fields.forEach((token, index) => parsed[token] = match[index + 1] ?? '')
  const hourToken = fields.find(token => /^[HK]+$/i.test(token))
  const flexiblePeriodToken = fields.find(token => token.startsWith('B'))
  const locale = intlLocaleId.value
  const numberForToken = (token: string | undefined) => Number(normalizeLocalizedDigits(token ? parsed[token] ?? '' : '', locale))
  const hour = numberForToken(hourToken)
  const minuteToken = fields.find(token => token.startsWith('m'))
  const secondToken = fields.find(token => token.startsWith('s'))
  const minute = minuteToken ? numberForToken(minuteToken) : 0
  const second = secondToken ? numberForToken(secondToken) : 0
  if (!hourToken || !Number.isInteger(hour) || !Number.isInteger(minute) || !Number.isInteger(second) || minute > 59 || second > 59)
    return undefined
  if (hourToken === 'h' || hourToken === 'hh' || hourToken === 'K' || hourToken === 'KK') {
    const zeroBasedHour = hourToken.startsWith('K')
    if (zeroBasedHour ? hour < 0 || hour > 11 : hour < 1 || hour > 12)
      return undefined
    const validPeriods = [getUi5TimePickerDayPeriod(locale, 'am'), getUi5TimePickerDayPeriod(locale, 'pm')].map(value => value?.toLocaleLowerCase(locale))
    let isPm = false
    if (flexiblePeriodToken) {
      const period = normalizeDayPeriod(parsed[flexiblePeriodToken]!, locale)
      const baseHour = zeroBasedHour ? hour : hour % 12
      const amPeriod = normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, baseHour, minute), flexiblePeriodToken, locale), locale)
      const pmPeriod = normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, baseHour + 12, minute), flexiblePeriodToken, locale), locale)
      if (period !== amPeriod && period !== pmPeriod)
        return undefined
      isPm = period === pmPeriod
    }
    else {
      const period = parsed.a ? normalizeDayPeriod(parsed.a, locale) : undefined
      const normalizedPeriods = validPeriods.map(value => normalizeDayPeriod(value ?? '', locale))
      if (period && !normalizedPeriods.includes(period))
        return undefined
      isPm = period === normalizedPeriods[1]
    }
    return { hour: (zeroBasedHour ? hour : hour % 12) + (isPm ? 12 : 0), minute, second }
  }
  else if (hourToken === 'k' || hourToken === 'kk') {
    if (hour < 1 || hour > 24)
      return undefined
    const convertedHour = hour % 24
    if (flexiblePeriodToken && normalizeDayPeriod(parsed[flexiblePeriodToken]!, locale) !== normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, convertedHour, minute), flexiblePeriodToken, locale), locale))
      return undefined
    return { hour: convertedHour, minute, second }
  }
  else if (hour === 24) {
    if (!support2400Enabled.value || minute !== 0 || second !== 0)
      return undefined
    const period = flexiblePeriodToken ? normalizeDayPeriod(parsed[flexiblePeriodToken]!, locale) : undefined
    if (period && period !== normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, 0, minute), flexiblePeriodToken!, locale), locale))
      return undefined
    return { hour: 0, minute, second, endOfDay: true }
  }
  else if (hour < 0 || hour > 23) {
    return undefined
  }
  if (flexiblePeriodToken) {
    const period = normalizeDayPeriod(parsed[flexiblePeriodToken]!, locale)
    const current = normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, hour, minute), flexiblePeriodToken, locale), locale)
    const shifted = hour < 12 ? normalizeDayPeriod(flexibleDayPeriodName(new Date(2000, 0, 1, hour + 12, minute), flexiblePeriodToken, locale), locale) : current
    if (period === shifted && hour < 12)
      return { hour: hour + 12, minute, second }
    if (period !== current)
      return undefined
  }
  return { hour, minute, second }
}
function isValidTime(value: string) {
  return !value.trim() || Boolean(parseTime(value))
}
function formatTime(parts: ParsedTime, pattern: string) {
  const date = new Date(1970, 0, 1, parts.hour, parts.minute, parts.second)
  if (pattern === 'short' || pattern === 'medium')
    return formatTime(parts, getUi5TimePickerPattern(pattern, intlLocaleId.value))
  if (pattern === 'long') {
    return new Intl.DateTimeFormat(intlLocaleId.value, {
      timeStyle: pattern as Intl.DateTimeFormatOptions['timeStyle'],
    }).format(date)
  }
  const tokens = /'(?:''|[^'])*'|H{1,2}|k{1,2}|K{1,2}|h{1,2}|m{1,2}|s{1,2}|B{1,5}|a|./g
  return Array.from(pattern.matchAll(tokens), (match) => {
    const token = match[0]
    if (token.startsWith('\''))
      return token.slice(1, -1).replace(/''/g, '\'')
    const hour12 = (parts.hour % 12) || 12
    const number = token === 'HH' ? (parts.endOfDay ? 24 : parts.hour) : token === 'H' ? (parts.endOfDay ? 24 : parts.hour) : token === 'kk' ? (parts.hour || 24) : token === 'k' ? (parts.hour || 24) : token === 'KK' ? parts.hour % 12 : token === 'K' ? parts.hour % 12 : token === 'hh' ? hour12 : token === 'h' ? hour12 : token === 'mm' ? parts.minute : token === 'm' ? parts.minute : token === 'ss' ? parts.second : token === 's' ? parts.second : undefined
    if (number !== undefined) {
      const formatted = new Intl.NumberFormat(intlLocaleId.value, { useGrouping: false, minimumIntegerDigits: token.length === 2 ? 2 : 1 }).format(number)
      return formatted
    }
    if (token === 'a') {
      return getUi5TimePickerDayPeriod(intlLocaleId.value, parts.hour < 12 ? 'am' : 'pm')
        ?? new Intl.DateTimeFormat(intlLocaleId.value, { hour: 'numeric', hour12: true }).formatToParts(date).find(part => part.type === 'dayPeriod')?.value
        ?? ''
    }
    if (token.startsWith('B'))
      return flexibleDayPeriodName(date, token, intlLocaleId.value)
    return token
  }).join('')
}
function updatePosition() {
  if (phoneDialog.value) {
    popupPosition.value = { left: 0, top: 0 }
    return
  }
  const rect = (popupAnchor.value ?? getRootElement())?.getBoundingClientRect()
  if (rect) {
    const viewportWidth = window.visualViewport?.width || window.innerWidth
    const popupWidth = highZoom.value ? Math.max(0, viewportWidth - 2) : 320
    const left = highZoom.value
      ? Math.max(1, Math.min(rect.left, viewportWidth - popupWidth - 1))
      : Math.max(8, rect.left)
    popupPosition.value = { left, top: rect.bottom + 1 }
  }
}
function onTimePickerViewportResize() {
  const wasHighZoom = highZoom.value
  highZoom.value = (window.visualViewport?.width || window.innerWidth) <= 320
  if (openState.value && wasHighZoom !== highZoom.value)
    updatePosition()
}
function onOutside(event: PointerEvent) {
  const target = event.target as Node
  if (!getRootElement()?.contains(target) && !document.getElementById(pickerId.value)?.contains(target))
    close()
}
function open(openNumericOnPhone = false) {
  if (!enabledProperty.value || !editableProperty.value || openState.value)
    return
  numericPhonePicker.value = isMobileDevice() && openNumericOnPhone
  // OpenUI5 ignores openBy anchors on phones and always uses the full-screen dialog.
  phoneDialog.value = isPhoneDevice()
  phoneManualMode.value = false
  const initialFocus = initialFocusedDateValueProperty.value
  const hasValue = Boolean(valueProperty.value)
  const valueIsInvalid = hasValue && !isValidTime(valueProperty.value)
  const hasInvalidInput = Boolean(inputText.value.trim()) && !parseTime(inputText.value, displayFormat.value)
  const useInitialFocus = initialFocus && (valueIsInvalid || hasInvalidInput || !hasValue)
  pendingValue.value = useInitialFocus
    ? formatTime(timeFromDate(initialFocus), displayFormat.value)
    : inputText.value
  updatePosition()
  openState.value = true
  document.addEventListener('pointerdown', onOutside, true)
  window.addEventListener('resize', updatePosition)
  nextTick(() => {
    updatePosition()
    if (openState.value) {
      if (usesNumericPicker.value) {
        // afterOpen: the first input gets the focus with its text selected (still in the user gesture for the phone keyboard)
        inputsRef.value?.focus()
      }
      else {
        activeClockButton()?.focus()
      }
      api.fireAfterValueHelpOpen()
    }
  })
  emit('open')
}
function openBy(domRef: HTMLElement) {
  if (!(domRef instanceof HTMLElement))
    throw new TypeError('TimePicker openBy requires an HTMLElement anchor')
  popupAnchor.value = domRef
  if (openState.value) {
    updatePosition()
    return
  }
  open()
  if (!openState.value)
    popupAnchor.value = null
}
function close() {
  if (!openState.value)
    return
  openState.value = false
  numericPhonePicker.value = false
  phoneDialog.value = false
  phoneManualMode.value = false
  document.removeEventListener('pointerdown', onOutside, true)
  window.removeEventListener('resize', updatePosition)
  popupAnchor.value = null
  emit('close')
  nextTick(() => api.fireAfterValueHelpClose())
}
/** The pressed hours/minutes/seconds ToggleSpinButton of the TimePickerClocks (focused on open like SAPUI5 1.153). */
function activeClockButton() {
  return document.getElementById(pickerId.value)?.querySelector('.sapMTPCButtons .sapMToggleBtnPressed')?.closest<HTMLElement>('[role="spinbutton"]') ?? null
}
function togglePhoneManualMode() {
  phoneManualMode.value = !phoneManualMode.value
  nextTick(() => {
    if (!openState.value)
      return
    const target = phoneManualMode.value ? document.getElementById(pickerId.value)?.querySelector<HTMLElement>('.sapMTPInputsContainer input') : activeClockButton()
    target?.focus()
  })
}
async function commit() {
  const parsed = parseTime(pendingValue.value, displayFormat.value)
  if (parsed) {
    const type = boundValueType()
    if (type?.parseValue) {
      const dateValue = dateFromTime(parsed)
      try {
        const boundType = type as BoundDateValueType
        const typedDate = asBoundTypeDate(dateValue, boundType)
        await type.validateValue?.(typedDate)
        const formattedValue = await typedDate
        const nextValue = String(formattedValue ?? '')
        setValueFromUser(nextValue, true)
        dateValueProperty.value = dateValue
        pendingValue.value = nextValue
        inputText.value = nextValue
        emit('update:dateValue', dateValue)
      }
      catch {
        fireChangeIfValueChanged(valueProperty.value, false)
      }
      close()
      getInputElement()?.focus()
      return
    }
    const nextValue = formatTime(parsed, valueFormat.value)
    if (nextValue !== valueProperty.value)
      setValueFromUser(nextValue, true)
    inputText.value = formatTime(parsed, displayFormat.value)
    if (nextValue === valueProperty.value)
      fireChangeIfValueChanged(valueProperty.value, true)
  }
  close()
  getInputElement()?.focus()
}
/** The clocks work on a canonical HH:mm:ss value (24:00:00 for the end of the day); the picker formats it with displayFormat. */
const clocksValue = computed(() => {
  const parsed = parseTime(pendingValue.value, displayFormat.value)
  if (!parsed)
    return '00:00:00'
  if (parsed.endOfDay)
    return '24:00:00'
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(parsed.hour)}:${two(parsed.minute)}:${two(parsed.second)}`
})
function onClocksValue(value: string) {
  const [hour = 0, minute = 0, second = 0] = value.split(':').map(Number)
  pendingValue.value = formatTime(hour === 24 ? { hour: 0, minute: 0, second: 0, endOfDay: true } : { hour, minute, second }, displayFormat.value)
}
function onInputBaseTap(event: MouseEvent) {
  if ((highZoom.value || isMobileDevice()) && enabledProperty.value && editableProperty.value)
    open(isPhoneDevice() && !(event.target instanceof Element && event.target.closest('.sapMInputBaseIconEvents')))
}
/**
 * MaskEnabler writes the masked text back into the field on every keystroke.
 * InputBase keeps focused user text untouched, so push it explicitly and move
 * the caret to the next empty mask position (or keep a mid-value caret).
 */
function syncMaskedDomValue(maskedValue: string, rawValue: string) {
  const input = getInputElement()
  if (!input)
    return
  const rawCaret = input.selectionStart ?? rawValue.length
  baseRef.value?.updateDomValue(maskedValue)
  if (typeof document === 'undefined' || document.activeElement !== input)
    return
  const nextEmpty = maskedValue.indexOf(placeholderSymbolProperty.value)
  const caret = nextEmpty !== -1
    ? nextEmpty
    : rawCaret >= rawValue.length ? maskedValue.length : Math.min(rawCaret, maskedValue.length)
  input.setSelectionRange(caret, caret)
}
function onInput(value: string, event: Event) {
  displayValueOverride.value = undefined
  const previousLiveValue = previousLiveChangeValue.value
  inputChangeSequence++
  const normalizedValue = effectiveMask.value && maskEnabled.value
    ? maskWasSetByCaller.value
      ? normalizeUi5MaskValue(value, effectiveMask.value, effectiveRules.value, placeholderSymbolProperty.value)
      : normalizeUi5TimePickerValue(value, displayFormat.value, effectiveMask.value, effectiveRules.value, placeholderSymbolProperty.value, intlLocaleId.value, support2400Enabled.value)
    : value
  pendingValue.value = normalizedValue
  inputText.value = normalizedValue
  if (normalizedValue !== value)
    syncMaskedDomValue(normalizedValue, value)
  emit('input', normalizedValue, event)
  if (Reflect.get(event, '_sapui_invalid') !== true && normalizedValue !== previousLiveChangeValue.value) {
    api.fireLiveChange({ value: normalizedValue, previousValue: previousLiveValue })
    previousLiveChangeValue.value = normalizedValue
  }
}
function onInputBasePropertyChange(property: string, value: unknown) {
  if (property === 'enabled')
    enabledProperty.value = Boolean(value)
  else if (property === 'editable')
    editableProperty.value = Boolean(value)
}
function onFocus(event: FocusEvent) {
  focused.value = true
  valueAtFocus.value = (getInputElement()?.value ?? inputText.value)
  previousLiveChangeValue.value = valueAtFocus.value
  clearTimeout(focusSelectionTimer)
  const input = getInputElement()
  if (maskEnabled.value && input && input.value) {
    focusSelectionTimer = setTimeout(() => {
      if (document.activeElement === input)
        input.select()
    }, 4)
  }
  if (maskEnabled.value && !valueProperty.value) {
    const maskValue = formatUi5MaskValue('', effectiveMask.value, maskFormatRules.value, placeholderSymbolProperty.value, true)
    inputText.value = maskValue
    baseRef.value?.updateDomValue(maskValue)
  }
  emit('focus', event)
  if (openState.value) {
    close()
    return
  }
  if (isMobileDevice() && !highZoom.value && enabledProperty.value && editableProperty.value)
    open(isPhoneDevice())
}
async function onBlur(event: FocusEvent) {
  focused.value = false
  emit('blur', event)
  if (baseRef.value?.isValueStateMessageLink(event.relatedTarget))
    return
  await commitTypedValue(event)
}
/** Parses and commits the typed text (DateTimeField#onChange), shared by focusout and Enter. */
async function commitTypedValue(event: Event) {
  const rawValue = getInputElement()?.value ?? inputText.value
  const emptyMaskValue = formatUi5MaskValue('', effectiveMask.value, maskFormatRules.value, placeholderSymbolProperty.value, true)
  if (maskEnabled.value && !valueAtFocus.value && !valueProperty.value && rawValue === emptyMaskValue) {
    inputText.value = ''
    pendingValue.value = ''
    baseRef.value?.updateDomValue('')
    baseRef.value?.setLastValue('')
    return
  }
  if (rawValue !== valueAtFocus.value) {
    const value = rawValue.trim()
    const changeSequence = inputChangeSequence
    const type = boundValueType()
    if (type?.parseValue) {
      try {
        const parseSequence = ++valueParseSequence
        const parsed = await type.parseValue(value, 'string')
        if (parseSequence !== valueParseSequence)
          return
        await type.validateValue?.(parsed)
        if (parseSequence !== valueParseSequence)
          return
        const localDate = asLocalBoundDate(parsed, type as BoundDateValueType, value)
        if (!localDate)
          throw new TypeError('TimePicker binding type did not parse a valid Date value')
        const formattedValue = await asBoundTypeDate(localDate, type as BoundDateValueType)
        if (parseSequence !== valueParseSequence)
          return
        const modelValue = String(formattedValue ?? '')
        const valueChanged = modelValue !== valueProperty.value
        valueProperty.value = modelValue
        dateValueProperty.value = localDate
        valueIsValid.value = true
        const displayValue = formatTime({ ...timeFromDate(localDate), endOfDay: isStoredEndOfDay(localDate) }, displayFormat.value)
        pendingValue.value = displayValue
        inputText.value = displayValue
        baseRef.value?.updateDomValue(displayValue)
        baseRef.value?.setLastValue(modelValue)
        if (valueChanged) {
          emit('update:modelValue', modelValue)
          emit('update:value', modelValue)
        }
        emit('update:dateValue', localDate)
        fireChangeIfValueChanged(modelValue, true, event)
      }
      catch {
        if (changeSequence !== inputChangeSequence)
          return
        valueProperty.value = value
        valueIsValid.value = false
        pendingValue.value = value
        inputText.value = value
        baseRef.value?.updateDomValue(value)
        baseRef.value?.setLastValue(value)
        emit('update:modelValue', value)
        emit('update:value', value)
        fireChangeIfValueChanged(value, false, event)
      }
      return
    }
    const parsed = parseTime(value, displayFormat.value)
    if (parsed) {
      const modelValue = formatTime(parsed, valueFormat.value)
      const valueChanged = modelValue !== valueProperty.value
      valueProperty.value = modelValue
      valueIsValid.value = true
      const parsedDate = dateFromTime(parsed)
      dateValueProperty.value = parsedDate
      pendingValue.value = formatTime(parsed, displayFormat.value)
      inputText.value = pendingValue.value
      baseRef.value?.updateDomValue(inputText.value)
      baseRef.value?.setLastValue(inputText.value)
      if (valueChanged) {
        emit('update:modelValue', modelValue)
        emit('update:value', modelValue)
      }
      emit('update:dateValue', dateValueProperty.value)
      fireChangeIfValueChanged(modelValue, true, event)
    }
    else {
      valueProperty.value = value
      valueIsValid.value = !value.trim()
      const dateValueChanged = !value.trim() && dateValueProperty.value !== null
      if (!value.trim()) {
        dateValueProperty.value = null
        valueIsValid.value = true
      }
      pendingValue.value = value
      inputText.value = value
      baseRef.value?.updateDomValue(value)
      baseRef.value?.setLastValue(value)
      emit('update:modelValue', value)
      emit('update:value', value)
      if (dateValueChanged)
        emit('update:dateValue', null)
      fireChangeIfValueChanged(value, isValidTime(value), event)
    }
  }
}
function onKeydown(event: KeyboardEvent) {
  if (isMobileDevice() && (event.key === 'Enter' || event.key === ' ')) {
    if (!openState.value) {
      event.preventDefault()
      open(isPhoneDevice())
    }
  }
  else if (event.key === 'F4' || (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))) {
    event.preventDefault()
    openState.value ? close() : open()
  }
  else if (event.key === 'Escape' && openState.value) {
    event.preventDefault()
    close()
  }
  else if (event.key === 'Escape') {
    const previousValue = getInputElement()?.value ?? inputText.value
    const parsedLastValue = parseTime(lastChangeValue.value, valueFormat.value)
    const restoredValue = parsedLastValue ? formatTime(parsedLastValue, displayFormat.value) : ''
    const currentParsedValue = parseTime(previousValue, displayFormat.value)
    const comparableCurrentValue = maskEnabled.value && currentParsedValue
      ? formatTime(currentParsedValue, displayFormat.value)
      : previousValue
    if (comparableCurrentValue !== restoredValue) {
      event.preventDefault()
      inputText.value = restoredValue
      pendingValue.value = restoredValue
      baseRef.value?.updateDomValue(restoredValue)
      api.fireLiveChange({
        value: restoredValue,
        previousValue: currentParsedValue ? formatTime(currentParsedValue, displayFormat.value) : '',
      })
    }
  }
  else if (!isMobileDevice() && (event.key === 'PageUp' || event.key === 'PageDown')) {
    let adjusted = false
    if (event.shiftKey && (event.ctrlKey || event.metaKey) && !event.altKey) {
      void increaseTime(event.key === 'PageUp' ? 1 : -1, 'second')
      adjusted = true
    }
    else if (event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      void increaseTime(event.key === 'PageUp' ? 1 : -1, 'minute')
      adjusted = true
    }
    else if (!event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
      void increaseTime(event.key === 'PageUp' ? 1 : -1, 'hour')
      adjusted = true
    }
    if (adjusted)
      event.preventDefault()
  }
  else if (event.key === 'Enter' && openState.value) {
    event.preventDefault()
    commit()
  }
  else if (event.key === 'Enter' && !isMobileDevice()) {
    // InputBase#onsapenter -> TimePicker#onChange: commit without leaving the field.
    void commitTypedValue(event).then(() => {
      valueAtFocus.value = getInputElement()?.value ?? inputText.value
    })
  }
}
function onPopupKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.target as Element | null)?.closest('.sapMTPCButtons [role="spinbutton"]')) {
    event.preventDefault()
    commit()
    return
  }
  if (event.key !== 'Escape')
    return
  event.preventDefault()
  close()
  getInputElement()?.focus()
}
const eventHandlers = new Map<string, Array<{ data: unknown, handler: Ui5TimePickerEventHandler<unknown>, listener: unknown }>>()
function registerEventHandler(eventId: string, args: unknown[]) {
  const data = args.length > 1 ? args[0] : undefined
  const handler = (args.length > 1 ? args[1] : args[0]) as Ui5TimePickerEventHandler<unknown>
  const listener = args.length > 1 ? args[2] : undefined
  if (typeof handler !== 'function')
    throw new TypeError(`attach${eventId} requires a handler`)
  const handlers = eventHandlers.get(eventId) ?? []
  handlers.push({ data, handler, listener })
  eventHandlers.set(eventId, handlers)
  return api
}
function detachEventHandler(eventId: string, handler: Ui5TimePickerEventHandler<unknown>, listener: unknown) {
  const handlers = eventHandlers.get(eventId)
  const index = handlers?.findIndex(item => item.handler === handler && item.listener === listener) ?? -1
  if (handlers && index >= 0) {
    handlers.splice(index, 1)
    if (!handlers.length)
      eventHandlers.delete(eventId)
  }
  return api
}
function dispatchUi5Event(eventId: Ui5TimePickerManagedEvent['type'], parameters: Record<string, unknown> = {}) {
  const frozenParameters = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event: Ui5TimePickerManagedEvent = {
    type: eventId,
    target: api,
    parameters: frozenParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => frozenParameters[name],
    getParameters: () => frozenParameters,
    preventDefault: () => { defaultPrevented = true },
    cancelBubble: () => { bubblingCancelled = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  for (const item of [...(eventHandlers.get(eventId) ?? [])])
    item.handler.call(item.listener ?? api, event, item.data)
  return { defaultPrevented, bubblingCancelled }
}
onMounted(() => {
  onTimePickerViewportResize()
  window.addEventListener('resize', onTimePickerViewportResize)
  window.visualViewport?.addEventListener('resize', onTimePickerViewportResize)
})
onBeforeUnmount(() => {
  clearTimeout(focusSelectionTimer)
  document.removeEventListener('pointerdown', onOutside, true)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('resize', onTimePickerViewportResize)
  window.visualViewport?.removeEventListener('resize', onTimePickerViewportResize)
  if (valueBinding) {
    disposeValueBinding(valueBinding)
    valueBinding = undefined
  }
  for (const binding of timePickerPropertyBindings.values())
    disposeTimePickerPropertyBinding(binding)
  timePickerPropertyBindings.clear()
})
const localApi: Partial<Ui5TimePickerPublicApi> = {
  getWidth: () => baseRef.value?.getWidth() || '100%',
  getEnabled: () => enabledProperty.value,
  setEnabled: (value) => {
    enabledProperty.value = requireTimePickerBoolean(value, 'enabled')
    baseRef.value?.setEnabled(enabledProperty.value)
    return api
  },
  getEditable: () => editableProperty.value,
  setEditable: (value) => {
    editableProperty.value = requireTimePickerBoolean(value, 'editable')
    baseRef.value?.setEditable(editableProperty.value)
    return api
  },
  getValue: () => valueProperty.value,
  setValue: (value) => {
    const normalizedValue = String(value ?? '')
    const valueChanged = normalizedValue !== valueProperty.value
    if (!valueChanged)
      return api
    const previousDateValue = dateValueProperty.value
    displayValueOverride.value = undefined
    lastChangeValue.value = normalizedValue
    placeholderSymbolProperty.value = '-'
    syncFromValue(normalizedValue, true)
    valueAtFocus.value = inputText.value
    baseRef.value?.setLastValue(inputText.value)
    emit('update:modelValue', normalizedValue)
    emit('update:value', normalizedValue)
    if (!dateValuesEqual(previousDateValue, dateValueProperty.value))
      emit('update:dateValue', dateValueProperty.value)
    return api
  },
  getLocaleId: () => localeIdProperty.value ?? '',
  setLocaleId: (value) => {
    const normalizedValue = normalizeNullableString(value)
    const currentValue = valueProperty.value
    const previousDateValue = dateValueProperty.value
    localeIdProperty.value = normalizedValue ?? undefined
    placeholderSymbolProperty.value = '-'
    maskWasSetByCaller.value = false
    disabledGeneratedRuleSymbols.value = new Set()
    if (currentValue) {
      syncFromValue(currentValue)
      baseRef.value?.setLastValue(inputText.value)
    }
    emit('update:localeId', normalizedValue)
    if (!dateValuesEqual(previousDateValue, dateValueProperty.value))
      emit('update:dateValue', dateValueProperty.value)
    return api
  },
  getTitle: () => titleProperty.value ?? '',
  setTitle: (value) => {
    titleProperty.value = value == null ? null : String(value)
    emit('update:title', titleProperty.value)
    return api
  },
  getDateValue: () => dateValueProperty.value,
  setDateValue: (value) => {
    displayValueOverride.value = undefined
    setDateValue(value)
    return api
  },
  getInitialFocusedDateValue: () => initialFocusedDateValueProperty.value,
  setInitialFocusedDateValue: (value) => {
    if (value != null && !isDateObject(value))
      throw new TypeError('TimePicker initialFocusedDateValue must be a Date or null')
    initialFocusedDateValueProperty.value = value ?? null
    emit('update:initialFocusedDateValue', value ?? null)
    return api
  },
  isPropertyInitial: (propertyName) => {
    const metadata = ui5TimePickerMetadata.getManagedProperty(propertyName)
    if (!metadata)
      return baseRef.value?.isPropertyInitial(propertyName) ?? false
    return Object.is(api.getProperty(propertyName), ui5TimePickerMetadata.getPropertyDefaults()[propertyName])
  },
  resetProperty: (propertyName) => {
    if (!ui5TimePickerMetadata.getManagedProperty(propertyName))
      return baseRef.value?.resetProperty(propertyName) ?? api
    api.setProperty(propertyName, ui5TimePickerMetadata.getPropertyDefaults()[propertyName])
    return api
  },
  getDisplayFormat: () => displayFormatProperty.value ?? '',
  setDisplayFormat: (value) => {
    const normalizedValue = normalizeNullableString(value)
    displayFormatPlaceholderOverride.value = undefined
    displayFormatWasSet.value = true
    displayFormatProperty.value = normalizedValue ?? undefined
    placeholderSymbolProperty.value = '-'
    maskWasSetByCaller.value = false
    disabledGeneratedRuleSymbols.value = new Set()
    emit('update:displayFormat', normalizedValue)
    api.setPlaceholder(placeholder.value)
    if (!dateValueProperty.value) {
      displayValueOverride.value = ''
      return api
    }
    displayValueOverride.value = undefined
    updateDisplayValueForFormatChange()
    return api
  },
  getPlaceholder: () => placeholderProperty.value,
  setPlaceholder: (value) => {
    placeholderProperty.value = value == null ? '' : String(value)
    displayFormatPlaceholderOverride.value = undefined
    emit('update:placeholder', placeholderProperty.value)
    return api
  },
  getValueFormat: () => valueFormatProperty.value ?? '',
  setValueFormat: (value) => {
    const normalizedValue = normalizeNullableString(value)
    valueFormatProperty.value = normalizedValue ?? undefined
    if (valueProperty.value) {
      reparseValueFormat(valueProperty.value)
    }
    emit('update:valueFormat', normalizedValue)
    return api
  },
  getMinutesStep: () => minutesStepProperty.value,
  setMinutesStep: (value) => {
    minutesStepProperty.value = normalizeTimeStep(value, 'minutesStep')
    emit('update:minutesStep', minutesStepProperty.value)
    return api
  },
  getSecondsStep: () => secondsStepProperty.value,
  setSecondsStep: (value) => {
    secondsStepProperty.value = normalizeTimeStep(value, 'secondsStep')
    emit('update:secondsStep', secondsStepProperty.value)
    return api
  },
  getSupport2400: () => support2400Property.value,
  setSupport2400: (value) => {
    support2400Property.value = requireTimePickerBoolean(value, 'support2400')
    placeholderSymbolProperty.value = '-'
    emit('update:support2400', value)
    return api
  },
  getShowCurrentTimeButton: () => showCurrentTimeButtonProperty.value,
  setShowCurrentTimeButton: (value) => {
    showCurrentTimeButtonProperty.value = requireTimePickerBoolean(value, 'showCurrentTimeButton')
    emit('update:showCurrentTimeButton', value)
    return api
  },
  getMask: () => effectiveMask.value,
  setMask: (value) => {
    const normalizedValue = normalizeNullableString(value)
    if (!normalizedValue) {
      console.warn('Setting an empty mask is pointless. Make sure you set it with a non-empty value.')
      return api
    }
    maskWasSetByCaller.value = true
    maskProperty.value = normalizedValue
    emit('update:mask', normalizedValue)
    return api
  },
  getMaskMode: () => maskModeProperty.value,
  setMaskMode: (value) => {
    if (!['On', 'Off', 'Enforce'].includes(value))
      throw new TypeError(`Unsupported sap.m.TimePicker maskMode: ${String(value)}`)
    maskModeProperty.value = value
    emit('update:maskMode', value)
    return api
  },
  getPlaceholderSymbol: () => placeholderSymbolProperty.value,
  setPlaceholderSymbol: (value) => {
    const normalizedValue = String(value)
    if (!/^.$/.test(normalizedValue)) {
      console.error('Invalid placeholder symbol string given')
      return api
    }
    if (effectiveRules.value.some(rule => new RegExp(rule.regex).test(normalizedValue))) {
      console.error('Rejecting placeholder symbol because it is included as a regex in an existing mask input rule.')
      return api
    }
    placeholderSymbolProperty.value = normalizedValue
    emit('update:placeholderSymbol', normalizedValue)
    return api
  },
  getRules: () => [...generatedRules.value, ...rulesProperty.value],
  addRule: (rule) => {
    if (!validateTimePickerRule(rule))
      return api
    rulesProperty.value = [...rulesProperty.value, rule]
    emit('update:rules', [...effectiveRules.value])
    return api
  },
  insertRule: (rule, index) => {
    if (!validateTimePickerRule(rule))
      return api
    if (!Number.isInteger(index))
      throw new TypeError('TimePicker rule index must be an integer')
    const next = [...rulesProperty.value]
    const existingIndex = next.findIndex(item => item === rule || toRaw(item) === toRaw(rule))
    if (existingIndex !== -1)
      next.splice(existingIndex, 1)
    const targetIndex = Math.max(0, Math.min(index, next.length))
    next.splice(targetIndex, 0, rule)
    rulesProperty.value = next
    emit('update:rules', [...effectiveRules.value])
    return api
  },
  indexOfRule: rule => effectiveRules.value.findIndex(item => item === rule || toRaw(item) === toRaw(rule)),
  removeRule: (rule) => {
    const index = typeof rule === 'number' ? rule : effectiveRules.value.findIndex(item => item === rule || toRaw(item) === toRaw(rule))
    if (!Number.isInteger(index) || index < 0 || index >= effectiveRules.value.length)
      return null
    const [removed] = effectiveRules.value.slice(index, index + 1)
    if (index < generatedRules.value.length) {
      disabledGeneratedRuleSymbols.value = new Set([...disabledGeneratedRuleSymbols.value, removed!.maskFormatSymbol])
    }
    else {
      const next = [...rulesProperty.value]
      next.splice(index - generatedRules.value.length, 1)
      rulesProperty.value = next
    }
    emit('update:rules', [...effectiveRules.value])
    return removed ?? null
  },
  removeAllRules: () => {
    const removed = [...effectiveRules.value]
    disabledGeneratedRuleSymbols.value = new Set(semanticMask.value.rules.map(rule => rule.maskFormatSymbol))
    rulesProperty.value = []
    emit('update:rules', [])
    return removed
  },
  destroyRules: () => {
    for (const rule of effectiveRules.value)
      rule.destroy?.()
    disabledGeneratedRuleSymbols.value = new Set(semanticMask.value.rules.map(rule => rule.maskFormatSymbol))
    rulesProperty.value = []
    emit('update:rules', [])
    return api
  },
  getHideInput: () => hideInputProperty.value,
  setHideInput: (value) => {
    hideInputProperty.value = value
    emit('update:hideInput', value)
    return api
  },
  getDisplayFormatType: () => null,
  getFormFormattedValue: formFormattedValue,
  getAccessibilityInfo: () => {
    const info = baseRef.value?.getAccessibilityInfo()
    const required = baseRef.value?.getRequired() ? getUi5TimePickerMessage(localeIdProperty.value, 'ELEMENT_REQUIRED') : ''
    const currentDateValue = valueIsValid.value ? dateValueProperty.value : null
    const currentValue = currentDateValue
      ? formFormattedValue()
      : valueProperty.value
    return {
      ...info,
      role: '',
      type: getUi5TimePickerMessage(localeIdProperty.value, 'ACC_CTR_TYPE_TIMEINPUT'),
      description: [currentValue || placeholder.value, required].filter(Boolean).join(' '),
      focusable: info?.focusable ?? enabledProperty.value,
      enabled: info?.enabled ?? enabledProperty.value,
      editable: info?.editable ?? (enabledProperty.value && editableProperty.value),
      autocomplete: 'none' as const,
      haspopup: true,
    }
  },
  getProperty: (propertyName) => {
    const suffix = String(propertyName).replace(/(^|[-_])([a-z])/g, (_match, _separator, letter: string) => letter.toUpperCase()).replace(/^./, letter => letter.toUpperCase())
    const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
    if (typeof getter === 'function')
      return (getter as () => unknown).call(api)
    return baseRef.value?.getProperty(propertyName)
  },
  setProperty: (propertyName, value) => {
    const suffix = String(propertyName).replace(/(^|[-_])([a-z])/g, (_match, _separator, letter: string) => letter.toUpperCase()).replace(/^./, letter => letter.toUpperCase())
    const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
    if (typeof setter === 'function')
      return (setter as (next: unknown) => Ui5TimePickerPublicApi).call(api, value)
    const result = baseRef.value?.setProperty(propertyName, value)
    return result === baseRef.value || result == null ? api : result as Ui5TimePickerPublicApi
  },
  applySettings: (settings) => {
    for (const [propertyName, value] of Object.entries(settings ?? {}))
      api.setProperty(propertyName, value)
    return api
  },
  attachLiveChange: (...args) => {
    return registerEventHandler('liveChange', args)
  },
  detachLiveChange: (handler, listener) => detachEventHandler('liveChange', handler as Ui5TimePickerEventHandler<unknown>, listener),
  fireLiveChange: (parameters) => {
    if (typeof parameters?.value !== 'string' || typeof parameters.previousValue !== 'string')
      throw new TypeError('TimePicker liveChange requires string value and previousValue parameters')
    emit('liveChange', parameters)
    dispatchUi5Event('liveChange', parameters)
    return api
  },
  attachAfterValueHelpOpen: (...args) => registerEventHandler('afterValueHelpOpen', args),
  detachAfterValueHelpOpen: (handler, listener) => detachEventHandler('afterValueHelpOpen', handler as Ui5TimePickerEventHandler<unknown>, listener),
  fireAfterValueHelpOpen: () => {
    emit('afterValueHelpOpen')
    dispatchUi5Event('afterValueHelpOpen')
    return api
  },
  attachAfterValueHelpClose: (...args) => registerEventHandler('afterValueHelpClose', args),
  detachAfterValueHelpClose: (handler, listener) => detachEventHandler('afterValueHelpClose', handler as Ui5TimePickerEventHandler<unknown>, listener),
  fireAfterValueHelpClose: () => {
    emit('afterValueHelpClose')
    dispatchUi5Event('afterValueHelpClose')
    return api
  },
  isOpen: () => openState.value,
  open,
  openBy,
  close,
  getDroppable: () => true,
  getDraggable: () => false,
  focus: options => baseRef.value?.focus(options),
  bindProperty,
  unbindProperty,
  getBinding: (name) => {
    if (name !== 'value') {
      const propertyBinding = timePickerPropertyBindings.get(name)
      if (propertyBinding) {
        return propertyBinding.nativeBinding ?? {
          getValue: () => api.getProperty(name),
          setValue: (value: unknown) => writeBoundTimePickerProperty(propertyBinding, value),
          getPath: () => propertyBinding.resolvedPath ?? propertyBinding.info.path ?? '',
          getType: () => propertyBinding.info.type,
        }
      }
      return baseRef.value?.getBinding(name)
    }
    if (!valueBinding)
      return undefined
    if (valueBinding.nativeBinding)
      return valueBinding.nativeBinding
    return {
      getValue: () => api.getValue(),
      setValue: (value: unknown) => api.setValue(String(value ?? '')),
      getPath: () => valueBinding?.resolvedPath ?? valueBinding?.info.path ?? '',
      getType: () => valueBinding?.info.type,
    }
  },
  getBindingInfo: name => name === 'value' ? valueBinding?.info : timePickerPropertyBindings.get(name)?.info ?? baseRef.value?.getBindingInfo(name),
  isBound: name => name === undefined
    ? Boolean(valueBinding) || timePickerPropertyBindings.size > 0 || Object.keys(ui5TimePickerMetadata.getAllProperties()).some(propertyName => Boolean(baseRef.value?.isBound(propertyName)))
    : name === 'value' ? Boolean(valueBinding) : timePickerPropertyBindings.has(name) || Boolean(baseRef.value?.isBound(name)),
  getModel: modelName => modelContext.getModel(modelName),
  setModel: (model, modelName) => {
    if (model !== undefined && model !== null && (typeof model !== 'object' || Array.isArray(model)))
      throw new TypeError('TimePicker model must be an object, null, or undefined')
    modelContext.setModel(model, modelName)
    return api
  },
  getBindingContext: modelName => modelContext.getBindingContext(modelName),
  setBindingContext: (context, modelName) => {
    modelContext.setBindingContext(context, modelName)
    return api
  },
}
api = localApi as unknown as Ui5TimePickerPublicApi
exposedApi = new Proxy({
  ...api,
  getInterface: () => exposedApi,
  getMetadata: () => ui5TimePickerMetadata,
  isA: (typeName: string | string[]) => ui5TimePickerMetadata.isA(typeName),
}, {
  has(target, property) {
    return Reflect.has(target, property)
      || (typeof property === 'string' && inputBaseMethodNames.has(property))
  },
  get(target, property, receiver) {
    if (Reflect.has(target, property))
      return Reflect.get(target, property, receiver)
    const method = (baseRef.value as unknown as Record<PropertyKey, unknown> | undefined)?.[property]
    if (typeof method !== 'function')
      return method
    return (...args: unknown[]) => {
      const result = (method as (...methodArgs: unknown[]) => unknown).apply(baseRef.value, args)
      return result === baseRef.value ? exposedApi : result
    }
  },
}) as Ui5TimePickerPublicApi
api = exposedApi
defineExpose(exposedApi)
</script>

<template>
  <Ui5InputBase
    ref="baseRef"
    v-bind="{ ...$attrs, ...inputBaseProps }"
    class="sapMInput sapMTimePicker"
    :class="{ sapMTimePickerHiddenInput: hideInputProperty, sapMTimePickerHighZoom: highZoom }"
    @input="onInput"
    @property-change="onInputBasePropertyChange"
    @focus="onFocus"
    @blur="onBlur"
    @keydown="onKeydown"
    @tap="onInputBaseTap"
  >
    <template v-if="$slots.formattedValueStateText" #formattedValueStateText>
      <slot name="formattedValueStateText" />
    </template>
    <template v-if="editableProperty && !highZoom" #endIcon>
      <span class="sapUiIcon sapMInputBaseIcon sapMInputBaseIconEvents sapMInputBaseIconOnly" :data-sap-ui-icon-content="sapIconRegistry['time-entry-request'].content" style="font-family: 'SAP-icons'" role="button" :aria-label="getUi5TimePickerMessage(localeIdProperty, 'OPEN_PICKER_TEXT')" :aria-expanded="openState" :aria-disabled="!enabledProperty || !editableProperty" @mousedown.prevent @click="enabledProperty && editableProperty && (openState ? close() : open())" />
    </template>
  </Ui5InputBase>
  <Teleport to="body">
    <div v-if="openState" :id="pickerId" class="sapMPopup-CTX ui5-vue-timepicker-popup" :class="[phoneDialog ? 'sapMDialog sapMDialog-CTX sapMDialogStretched sapMDialogHorScrollDisabled sapMDialogPhone sapMResponsivePopover sapUiShd sapUiUserSelectable sapMDialogOpen' : usesNumericPicker ? 'sapMPopover' : 'sapMPopover sapMPopoverWithoutBar sapMPopoverWithoutSubHeader sapMPopoverWithFooter sapMPopoverHorScrollDisabled sapMResponsivePopover sapMTimePickerDropDown sapUiShd', { 'ui5-vue-timepicker-numeric-popup': usesNumericPicker, 'ui5-vue-timepicker-value-state': getPopupValueState() !== 'None', 'ui5-vue-timepicker-phone-dialog': phoneDialog }]" :style="popupStyle" role="dialog" :aria-label="highZoomTitle" :aria-modal="phoneDialog || undefined" @keydown="onPopupKeydown">
      <header v-if="phoneDialog" class="sapMIBar sapMBar sapMBar-CTX sapMHeader-CTX ui5-vue-timepicker-phone-header">
        <span class="sapMTitle">{{ highZoomTitle }}</span>
        <button class="sapMBtnBase sapMBtn sapMBarChild sapMBarRight" type="button" :aria-label="getUi5TimePickerMessage(localeIdProperty, phoneManualMode ? 'TIMEPICKER_TOGGLE_TO_CLOCK' : 'TIMEPICKER_TOGGLE_TO_KEYBOARD')" :title="getUi5TimePickerMessage(localeIdProperty, phoneManualMode ? 'TIMEPICKER_TOGGLE_TO_CLOCK' : 'TIMEPICKER_TOGGLE_TO_KEYBOARD')" @click="togglePhoneManualMode">
          <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent">
            <span class="sapUiIcon sapMBtnIcon sapMIcon" :data-sap-ui-icon-content="sapIconRegistry[phoneManualMode ? 'time-entry-request' : 'keyboard-and-mouse'].content" aria-hidden="true" style="font-family: 'SAP-icons'" />
          </span>
        </button>
      </header>
      <template v-if="usesNumericPicker">
        <header v-if="!phoneDialog" class="sapMPopoverHeader ui5-vue-timepicker-numeric-header">
          <span class="sapMTitle">{{ highZoomTitle }}</span>
        </header>
        <div v-if="getPopupValueState() !== 'None'" class="sapMValueStateHeaderRoot" :class="`sapMValueStateHeader${getPopupValueState()}`">
          <span class="sapMValueStateHeaderText">{{ getPopupValueStateText() }}</span>
        </div>
        <Ui5TimePickerInputs
          :id="`${controlId}-switchInputs`" ref="inputsRef" :display-format="viewDisplayFormat" :locale-id="localeIdProperty" :minutes-step="minutesStepProperty" :seconds-step="secondsStepProperty"
          :support2400="support2400Enabled" :show-current-time-button="showCurrentTimeButtonProperty" :value="clocksValue" @update:value="onClocksValue" @ok="commit"
        />
        <div :id="`${controlId}-RP-footer`" class="sapMPopoverFooter sapMIBar sapMTB sapMTB-Transparent-CTX">
          <button :id="`${controlId}-OK`" class="sapMBtnBase sapMBtn sapMBtnInverted sapMBarChild" type="button" @click="commit">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnEmphasized"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_SET') }}</span></span>
          </button>
          <button :id="`${controlId}-Cancel`" class="sapMBtnBase sapMBtn sapMBarChild" type="button" @click="close">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_CANCEL') }}</span></span>
          </button>
        </div>
      </template>
      <template v-else-if="phoneDialog && phoneManualMode">
        <div v-if="getPopupValueState() !== 'None'" class="sapMValueStateHeaderRoot" :class="`sapMValueStateHeader${getPopupValueState()}`">
          <span class="sapMValueStateHeaderText">{{ getPopupValueStateText() }}</span>
        </div>
        <Ui5TimePickerInputs
          :id="`${controlId}-switchInputs`" ref="inputsRef" :display-format="viewDisplayFormat" :locale-id="localeIdProperty" :minutes-step="minutesStepProperty" :seconds-step="secondsStepProperty"
          :support2400="support2400Enabled" :show-current-time-button="showCurrentTimeButtonProperty" :value="clocksValue" @update:value="onClocksValue" @ok="commit"
        />
        <div :id="`${controlId}-RP-footer`" class="sapMPopoverFooter sapMIBar sapMTB sapMTB-Transparent-CTX">
          <button :id="`${controlId}-OK`" class="sapMBtnBase sapMBtn sapMBtnInverted sapMBarChild" type="button" @click="commit">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnEmphasized"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_SET') }}</span></span>
          </button>
          <button :id="`${controlId}-Cancel`" class="sapMBtnBase sapMBtn sapMBarChild" type="button" @click="close">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_CANCEL') }}</span></span>
          </button>
        </div>
      </template>
      <template v-else>
        <div v-if="getPopupValueState() !== 'None'" class="sapMValueStateHeaderRoot" :class="`sapMValueStateHeader${getPopupValueState()}`">
          <span class="sapMValueStateHeaderText">{{ getPopupValueStateText() }}</span>
        </div>
        <Ui5TimePickerClocks :id="`${controlId}-clocks`" :show-current-time-button="showCurrentTimeButtonProperty" :locale-id="localeIdProperty" :display-format="viewDisplayFormat" :minutes-step="minutesStepProperty" :seconds-step="secondsStepProperty" :support2400="support2400Enabled" :value="clocksValue" skip-animation @update:value="onClocksValue" />
        <div :id="`${controlId}-RP-footer`" class="sapMPopoverFooter sapMIBar sapMTB sapMTB-Transparent-CTX">
          <button :id="`${controlId}-OK`" class="sapMBtnBase sapMBtn sapMBtnInverted sapMBarChild" type="button" @click="commit">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnEmphasized"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_SET') }}</span></span>
          </button>
          <button :id="`${controlId}-Cancel`" class="sapMBtnBase sapMBtn sapMBarChild" type="button" @click="close">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault"><span class="sapMBtnContent">{{ getUi5TimePickerMessage(localeIdProperty, 'TIMEPICKER_CANCEL') }}</span></span>
          </button>
        </div>
      </template>
    </div>
  </Teleport>
</template>

<style>
.ui5-vue-timepicker-popup {
  position: fixed;
  z-index: 1000;
  box-sizing: border-box;
  width: 20rem;
  min-width: 20rem;
  padding: 1px 1px 0;
  background: var(--sapGroup_ContentBackground, #fff);
  border: 0;
}

.ui5-vue-timepicker-phone-dialog {
  display: flex;
  flex-direction: column;
  height: 100vh;
  max-height: 100vh;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  padding: 0;
  border: 0;
  border-radius: 0;
}

.sapMDialog.sapMDialogStretched.ui5-vue-timepicker-phone-dialog {
  bottom: auto !important;
  height: 100vh !important;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.ui5-vue-timepicker-phone-header {
  box-sizing: border-box;
  display: flex;
  flex: 0 0 2.75rem;
  align-items: center;
  justify-content: space-between;
  height: 2.75rem;
  min-height: 2.75rem;
  padding: 0 0.5rem 0 calc(1rem - 1px);
  border-bottom: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  background: var(--sapPageHeader_Background, #fff);
}

.sapUiSizeCompact .ui5-vue-timepicker-phone-header {
  flex-basis: 2.5rem;
  height: 2.5rem;
  min-height: 2.5rem;
}

.ui5-vue-timepicker-phone-header > .sapMTitle {
  position: relative;
  top: -0.5px;
  overflow: hidden;
  color: var(--sapTitleColor, #131e29);
  font-family: var(--sapFontHeaderFamily, '72', Arial, sans-serif);
  font-size: var(--sapFontHeader5Size, 1rem);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui5-vue-timepicker-phone-dialog > .sapMTPClocksContainer {
  flex: 0 0 auto;
  margin: 0 auto !important;
}

.ui5-vue-timepicker-phone-dialog > .sapMPopoverFooter.sapMIBar {
  flex: 0 0 2.75rem;
  width: 100%;
  min-height: 2.75rem;
  margin-top: auto;
  padding: 0 1rem;
  border-top: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
}

.sapUiSizeCompact .ui5-vue-timepicker-popup {
  padding-bottom: 0;
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot {
  box-sizing: border-box;
  display: block;
  width: calc(100% + 2px);
  min-height: 2rem;
  padding: 0.5rem 0.5rem 0.5rem 1.875rem;
  margin: -1px -1px 0;
  line-height: 1rem;
}

html.sap-desktop .ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot {
  width: 100%;
  max-width: none;
  margin-right: 0;
}

.ui5-vue-timepicker-popup.ui5-vue-timepicker-value-state:not(.ui5-vue-timepicker-numeric-popup)
  > .sapMTPClocksContainer {
  margin-top: 0 !important;
}

.ui5-vue-timepicker-popup.ui5-vue-timepicker-value-state:not(.ui5-vue-timepicker-numeric-popup)
  > .sapMValueStateHeaderRoot {
  width: 100%;
  margin: 0;
}

.ui5-vue-timepicker-popup.ui5-vue-timepicker-value-state.ui5-vue-timepicker-numeric-popup > .sapMTPInputsContainer {
  margin-top: 0;
}

.ui5-vue-timepicker-popup.ui5-vue-timepicker-value-state.ui5-vue-timepicker-numeric-popup > .sapMValueStateHeaderRoot {
  width: 100%;
  margin: 0;
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderError::before,
.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderWarning::before,
.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderSuccess::before,
.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderInformation::before {
  position: absolute;
  top: 0.5rem;
  left: 0;
  padding-right: 0.375rem;
  padding-left: 0.5rem;
  font-family: var(--sapContent_IconFontFamily);
  font-size: 1rem;
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderError::before {
  color: var(--sapNegativeElementColor);
  content: '\e1ec';
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderWarning {
  color: var(--sapTextColor);
  background: var(--sapWarningBackground);
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderWarning::before {
  color: var(--sapCriticalElementColor);
  content: '\e053';
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderSuccess {
  color: var(--sapTextColor);
  background: var(--sapSuccessBackground);
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderSuccess::before {
  color: var(--sapPositiveElementColor);
  content: '\e1c1';
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderInformation {
  background: var(--sapInformationBackground);
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderInformation::before {
  color: var(--sapInformativeElementColor);
  content: '\e289';
}

.ui5-vue-timepicker-popup > .sapMValueStateHeaderRoot.sapMValueStateHeaderError {
  color: var(--sapTextColor);
  background: var(--sapErrorBackground);
}

.ui5-vue-timepicker-popup .sapMValueStateHeaderText {
  display: inline-block;
  color: var(--sapList_TextColor);
  font-size: var(--sapFontSmallSize);
  line-height: normal;
  white-space: pre-line;
  word-wrap: break-word;
}

.ui5-vue-timepicker-popup .sapMValueStateHeaderText .sapMFT {
  font-size: var(--sapFontSmallSize);
}

.ui5-vue-timepicker-popup > .sapMPopoverFooter.sapMIBar {
  box-sizing: border-box;
  display: flex;
  justify-content: flex-end;
  height: 2.75rem;
  min-height: 2.75rem;
  width: calc(100% + 2px);
  padding: 0 0.5rem;
  border-top: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  margin-top: 1px;
  margin-left: -1px;
  margin-right: -1px;
}

/* SAP renders the footer as an Auto-design OverflowToolbar (`sapMTBStandard`) clipped by the popover radius. */
.ui5-vue-timepicker-popup:not(.ui5-vue-timepicker-phone-dialog) > .sapMPopoverFooter.sapMIBar {
  border-bottom: 0.0625rem solid var(--sapGroup_TitleBorderColor);
  border-radius: 0 0 var(--sapPopover_BorderCornerRadius) var(--sapPopover_BorderCornerRadius);
}

.ui5-vue-timepicker-popup > .sapMPopoverFooter.sapMIBar > button {
  position: relative;
  top: -0.5px;
  min-width: 4rem;
}

.ui5-vue-timepicker-popup > .sapMPopoverFooter.sapMIBar > button:first-child {
  margin-left: 0.5rem;
}

.sapUiSizeCompact .ui5-vue-timepicker-popup > .sapMPopoverFooter.sapMIBar {
  height: 2.5rem;
  min-height: 2.5rem;
}

.ui5-vue-timepicker-popup.ui5-vue-timepicker-phone-dialog > .sapMPopoverFooter.sapMIBar {
  width: 100%;
  margin: auto 0 0;
}

.ui5-vue-timepicker-phone-dialog > .sapMPopoverFooter.sapMIBar > button {
  top: 0;
  left: 5px;
}

.sapUiSizeCompact .ui5-vue-timepicker-phone-dialog > .sapMPopoverFooter.sapMIBar {
  flex-basis: 2.5rem;
  height: 2.5rem;
  min-height: 2.5rem;
}

.ui5-vue-timepicker-numeric-popup {
  padding: 0;
  border: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  border-bottom: 0;
  box-shadow:
    var(--sapContent_Shadow1),
    inset 0 -1px var(--sapGroup_ContentBorderColor, #d9d9d9);
}

.ui5-vue-timepicker-numeric-header {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  height: 2.75rem;
  padding: 0 1rem 0 calc(1rem - 1px);
  border-bottom: 1px solid var(--sapGroup_ContentBorderColor, #d9d9d9);
  box-shadow: var(--sapContent_HeaderShadow, 0 0.0625rem 0.125rem rgb(0 0 0 / 8%));
}

.ui5-vue-timepicker-popup .ui5-vue-timepicker-numeric-header > .sapMTitle {
  position: relative;
  top: -0.5px;
  line-height: 2.75rem;
}

.sapMTimePickerHighZoom .sapMInputBaseInner:focus {
  outline: none;
}

.sapUiSizeCompact .ui5-vue-timepicker-numeric-header {
  height: 2.5rem;
}

.sapUiSizeCompact .ui5-vue-timepicker-popup .ui5-vue-timepicker-numeric-header > .sapMTitle {
  line-height: 2.5rem;
}
</style>
