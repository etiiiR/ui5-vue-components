<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { CSSProperties } from 'vue'
import type { Ui5CalendarDateTypeRange, Ui5CalendarHasPopup, Ui5CalendarLegendAssociation, Ui5CalendarType, Ui5CalendarWeekNumbering } from './ui5Calendar'
import type { Ui5CalendarLegendFilter } from './ui5CalendarLegend'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5DatePickerApiCore, Ui5DatePickerAssociation, Ui5DatePickerEventAttachArguments, Ui5DatePickerEventHandler, Ui5DatePickerLiveChangeEvent, Ui5DatePickerManagedEvent, Ui5DatePickerNavigateEvent, Ui5DatePickerProps, Ui5DatePickerPublicApi } from './ui5DatePicker'
import type { Ui5DateTimeParts } from './ui5DateTimePicker'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle, Ui5PropertyType, Ui5TextAlign, Ui5TextDirection, Ui5ValueState } from './ui5InputBase'
import type { Ui5SegmentedButtonSelectionChangeEvent } from './ui5SegmentedButton'
import { ui5DateFormatLocaleData } from '@ui5-vue/core/ui5DateFormatLocaleData'
import { useUi5LocaleDirection } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import Ui5DateTimePickerTimePanel from './internal/Ui5DateTimePickerTimePanel.vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5CalendarAccessibilityMessage } from './ui5CalendarAccessibilityMessages'
import { subscribeCalendarLegend } from './ui5CalendarLegendRegistry'
import { getUi5CalendarMessage } from './ui5CalendarMessages'
import { getUi5ComboBoxCloseButtonText } from './ui5ComboBoxMessages'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getUi5DatePickerAccessibilityType } from './ui5DatePickerAccessibilityMessages'
import { getUi5DatePickerFooterLabels } from './ui5DatePickerMessages'
import { ui5DatePickerMetadata } from './ui5DatePickerMetadata'
import { getUi5DatePickerPopoverMessage } from './ui5DatePickerPopoverMessages'
import { formatUi5DateTimeValue, parseUi5DateTimeValue, ui5DateTimeToTimezoneWallTime, ui5TimezoneWallTimeToDate } from './ui5DateTimeFormat'
import { getUi5DateTimePickerMessage } from './ui5DateTimePickerMessages'
import { isUi5PhoneDevice } from './ui5Device'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Input from './Ui5Input.vue'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import Ui5Label from './Ui5Label.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Select from './Ui5Select.vue'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

type CalendarView = 'days' | 'months' | 'years'
type DatePartName = 'year' | 'month' | 'day'
interface Ui5DatePickerDateTimeOptions {
  minutesStep: number
  secondsStep: number
  showCurrentTimeButton: boolean
  showTimezone?: boolean | null
  timezone?: string
}

defineOptions({ inheritAttrs: false })

// eslint-disable-next-line vue/prop-name-casing -- This is an internal implementation channel, not a DatePicker API property.
const props = withDefaults(defineProps<Ui5DatePickerProps & { _dateTimePicker?: Ui5DatePickerDateTimeOptions }>(), {
  id: undefined,
  tooltip: null,
  fieldHelpDisplay: undefined,
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  name: undefined,
  modelValue: '',
  ariaLabel: undefined,
  placeholder: undefined,
  valueState: 'None',
  valueStateText: undefined,
  formattedValueStateText: null,
  showValueStateMessage: true,
  textAlign: 'Initial',
  textDirection: 'Inherit',
  locale: undefined,
  displayFormat: '',
  displayFormatType: '',
  valueFormat: undefined,
  minDate: undefined,
  maxDate: undefined,
  initialFocusedDateValue: null,
  width: undefined,
  enabled: true,
  editable: true,
  required: false,
  showFooter: false,
  showCurrentDateButton: false,
  hideInput: false,
  specialDates: () => [],
  calendarWeekNumbering: null,
  secondaryCalendarType: null,
  legend: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  fieldGroupIds: () => [],
  visible: true,
})

const emit = defineEmits<{
  'update:blocked': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:fieldHelpDisplay': [value: Ui5DatePickerAssociation | null]
  'update:customData': [value: Ui5CustomData[]]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:modelValue': [value: string]
  'update:dateValue': [value: Date | null]
  'update:hideInput': [value: boolean]
  'update:showFooter': [value: boolean]
  'update:showCurrentDateButton': [value: boolean]
  'update:specialDates': [value: Ui5CalendarDateTypeRange[]]
  'update:calendarWeekNumbering': [value: Ui5CalendarWeekNumbering | null]
  'update:displayFormat': [value: string]
  'update:displayFormatType': [value: Ui5CalendarType | '']
  'update:valueFormat': [value: string]
  'update:secondaryCalendarType': [value: Ui5CalendarType | null]
  'update:minDate': [value: Date | null]
  'update:maxDate': [value: Date | null]
  'update:initialFocusedDateValue': [value: Date | null]
  'update:width': [value: string]
  'update:legend': [value: string | Ui5CalendarLegendAssociation | null]
  'update:ariaLabelledBy': [value: string[]]
  'update:ariaDescribedBy': [value: string[]]
  'update:fieldGroupIds': [value: string[]]
  'update:visible': [value: boolean]
  'update:enabled': [value: boolean]
  'update:editable': [value: boolean]
  'update:required': [value: boolean]
  'update:name': [value: string]
  'update:placeholder': [value: string]
  'update:valueState': [value: Ui5ValueState]
  'update:valueStateText': [value: string | null]
  'update:formattedValueStateText': [value: string | null]
  'update:showValueStateMessage': [value: boolean]
  'update:textAlign': [value: Ui5TextAlign]
  'update:textDirection': [value: Ui5TextDirection]
  'input': [value: string, event: Event]
  'liveChange': [event: Ui5DatePickerLiveChangeEvent]
  'change': [value: string, valid: boolean, event?: Event]
  'open': []
  'close': []
  'navigate': [event: Ui5DatePickerNavigateEvent]
  'afterValueHelpOpen': []
  'afterValueHelpClose': []
  'validateFieldGroup': [fieldGroupIds: string[]]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

type Ui5DatePickerAriaHasPopup = 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree'
function calendarHasPopupAttribute(value?: Ui5CalendarHasPopup): Ui5DatePickerAriaHasPopup | undefined {
  return !value || value === 'None' ? undefined : value.toLowerCase() as Ui5DatePickerAriaHasPopup
}

const generatedId = useId()
const vueInstance = getCurrentInstance()
const controlId = computed(() => props.id || `ui5-datepicker-${generatedId}`)
function normalizeUi5String(value: unknown): string {
  // Match ManagedObject.validateProperty's string cast, including its Symbol behavior.
  // eslint-disable-next-line prefer-template
  return value == null ? '' : '' + (value as string)
}
function normalizeUi5NullableString(value: unknown): string | null {
  // eslint-disable-next-line prefer-template
  return value == null ? null : '' + (value as string)
}
const validDatePickerCalendarTypes: readonly Ui5CalendarType[] = ['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist']
function normalizeDisplayFormatType(value: unknown): Ui5CalendarType | '' {
  const nextValue = value ?? ''
  if (nextValue && !validDatePickerCalendarTypes.includes(nextValue as Ui5CalendarType))
    throw new Error(`${String(nextValue)} is not a valid calendar typeElement sap.m.DatePicker#${controlId.value}`)
  return nextValue as Ui5CalendarType | ''
}
function validateWidth(value: unknown) {
  const normalized = value || '100%'
  if (typeof normalized !== 'string' || !isUi5CssSize(normalized))
    throw new TypeError(`"${String(normalized)}" is not a valid sap.ui.core.CSSSize for property "width" of Element sap.m.DatePicker#${controlId.value}`)
}
const attrs = useAttrs()
const modelContext = useUi5ModelContext()
const inputId = computed(() => `${controlId.value}-inner`)
const calendarId = computed(() => `${controlId.value}-calendar`)
const rootRef = ref<HTMLElement>()
const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const fieldHelpDisplay = shallowRef<Ui5DatePickerAssociation | null>(props.fieldHelpDisplay ?? null)
const styleClasses = ref<string[]>([])
const customDataItems = shallowRef<Ui5CustomData[]>([])
const genericAggregationInitialized = new Set<string>()
const genericAssociationInitialized = new Set<string>()
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const layoutData = shallowRef<unknown | null>(props.layoutData ?? null)
const dependents = shallowRef<unknown[]>([])
const dragDropConfigs = shallowRef<unknown[]>([])
const parentState = shallowRef<{ parent: unknown, aggregationName?: string } | null>(null)
const blockedState = ref(props.blocked)
const busyState = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let focusBeforeBusy: HTMLElement | null = null
let restoreBusyFocus = false
const modelValueProperty = ref(normalizeUi5String(props.modelValue))
const dateValueProperty = shallowRef(props.dateValue)
const enabledState = ref(props.enabled)
const enabledPropagatorInUse = ref(true)
const editableState = ref(props.editable)
const requiredState = ref(props.required)
const nameState = ref(normalizeUi5String(props.name))
const placeholderState = ref(normalizeUi5String(props.placeholder))
const valueState = ref<Ui5ValueState>(props.valueState)
const valueStateText = ref<string | null>(normalizeUi5NullableString(props.valueStateText))
const formattedValueStateText = ref<string | null>(normalizeUi5NullableString(props.formattedValueStateText))
const showValueStateMessage = ref(props.showValueStateMessage)
const textAlign = ref<Ui5TextAlign>(props.textAlign)
const textDirection = ref<Ui5TextDirection>(props.textDirection)
const localeIsRtl = useUi5LocaleDirection()
const locale = computed(() => props.locale || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const dateTimeMode = computed(() => props._dateTimePicker !== undefined)
const dateTimeOptions = computed(() => props._dateTimePicker)
const dateTimeTab = ref<'Cal' | 'Clk'>('Cal')
const draftTime = shallowRef<Ui5DateTimeParts>({ hour: 0, minute: 0, second: 0 })
const valueBindingRevision = ref(0)
const dateTimeRoleDescription = computed(() => getUi5DateTimePickerMessage(locale.value, 'DATETIMEPICKER_TYPE'))
const dateInputRoleDescription = computed(() => dateTimeMode.value ? dateTimeRoleDescription.value : getUi5DatePickerAccessibilityType(locale.value))
const dateTimeBoundType = computed(() => {
  void valueBindingRevision.value
  return dateTimeBoundValueType()
})
const dateTimeTimezoneBound = computed(() => dateTimeBoundType.value?.getName?.().endsWith('DateTimeWithTimezone') === true)
const dateTimeShowTimezone = computed(() => {
  const configured = dateTimeOptions.value?.showTimezone
  if (configured !== undefined)
    return configured === true
  const type = dateTimeBoundType.value
  if (type?.getName?.().endsWith('DateTimeWithTimezone') !== true)
    return false
  return type.getFormatOptions?.()?.showTimezone !== false
})
const dateTimeTimeZone = computed(() => {
  const boundTimezone = dateTimeBoundBinding()?.aValues?.[1] ?? dateTimeBoundType.value?.aValues?.[1]
  return dateTimeOptions.value?.timezone || (typeof boundTimezone === 'string' ? boundTimezone : '') || (typeof Intl === 'undefined' ? 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone)
})
const dateTimeTimeZoneLabel = computed(() => {
  if (!dateTimeMode.value || !dateTimeShowTimezone.value)
    return ''
  try {
    const selectedDate = getSelectedDate() ?? new Date()
    return new Intl.DateTimeFormat(locale.value, { timeZone: dateTimeTimeZone.value, timeZoneName: 'longGeneric' })
      .formatToParts(selectedDate)
      .find(part => part.type === 'timeZoneName')
      ?.value || dateTimeTimeZone.value
  }
  catch {
    return dateTimeTimeZone.value
  }
})
const dateTimeSwitcherItems = computed(() => [
  { id: `${controlId.value}-Switch-Cal`, key: 'Cal', text: getUi5DateTimePickerMessage(locale.value, 'DATETIMEPICKER_DATE') },
  { id: `${controlId.value}-Switch-Clk`, key: 'Clk', text: getUi5DateTimePickerMessage(locale.value, 'DATETIMEPICKER_TIME') },
])
const localeWeekConfiguration = computed(() => {
  const cldrWeek = getUi5DateFormatLocaleData().week
  if (cldrWeek.firstDay !== null && cldrWeek.minimalDays !== null)
    return { firstDay: cldrWeek.firstDay, minimalDays: cldrWeek.minimalDays }
  try {
    const weekInfo = (new Intl.Locale(locale.value) as unknown as { weekInfo?: { firstDay: number, minimalDays: number } }).weekInfo
    if (weekInfo)
      return { firstDay: weekInfo.firstDay % 7, minimalDays: weekInfo.minimalDays }
  }
  catch { /* Use the browser's common locale fallback. */ }
  return locale.value.toUpperCase().includes('US') ? { firstDay: 0, minimalDays: 1 } : { firstDay: 1, minimalDays: 4 }
})
const hideInput = ref(props.hideInput)
const showFooter = ref(props.showFooter)
function isHighZoomViewport() {
  return typeof window !== 'undefined' && (window.visualViewport?.width || window.innerWidth) <= 300
}
const highZoomActive = ref(isHighZoomViewport())
const highZoomYearPickerOpen = ref(false)
const highZoomYearRangeStart = ref(0)
const highZoomYearPickerRef = ref<HTMLElement | null>(null)
const showPickerFooter = computed(() => dateTimeMode.value || showFooter.value || highZoomActive.value)
const showCurrentDateButton = ref(props.showCurrentDateButton)
const specialDates = shallowRef<Ui5CalendarDateTypeRange[]>(normalizeSpecialDates(props.specialDates))
const specialDateSources = shallowRef<Ui5CalendarDateTypeRange[]>((props.specialDates ?? []).map(range => toRaw(range)))
const calendarWeekNumbering = ref<Ui5CalendarWeekNumbering | null>(props.calendarWeekNumbering)
const displayFormatType = ref<Ui5CalendarType | ''>(normalizeDisplayFormatType(props.displayFormatType))
const displayFormatValue = ref(normalizeUi5String(props.displayFormat))
const valueFormatValue = ref(normalizeUi5String(props.valueFormat))
const dateTimeFormat = computed(() => displayFormatValue.value || 'medium')
const intlCalendarNames: Record<Ui5CalendarType, string> = {
  Gregorian: 'gregory',
  Islamic: 'islamic',
  Japanese: 'japanese',
  Persian: 'persian',
  Buddhist: 'buddhist',
}
const displayCalendarName = computed(() => {
  void valueBindingRevision.value
  const type = activeBoundValueType()
  const boundCalendarType = type?.oOutputFormat?.oFormatOptions?.calendarType
    ?? type?.getFormatOptions?.()?.calendarType
    ?? type?.oFormat?.oFormatOptions?.calendarType
    ?? type?.oFormatOptions?.calendarType
  const calendarType = boundCalendarType && boundCalendarType in intlCalendarNames
    ? boundCalendarType
    : displayFormatType.value
  return calendarType ? intlCalendarNames[calendarType] : new Intl.DateTimeFormat(locale.value).resolvedOptions().calendar
})
const displayFormat = computed(() => {
  void valueBindingRevision.value
  return boundValueTypePattern() || displayFormatValue.value || 'medium'
})
const displayFormatFields = computed(() => {
  if (['short', 'medium', 'long', 'full'].includes(displayFormat.value)) {
    const parts = new Intl.DateTimeFormat(locale.value, {
      dateStyle: displayFormat.value as Intl.DateTimeFormatOptions['dateStyle'],
      calendar: displayCalendarName.value,
      timeZone: 'UTC',
    }).formatToParts(makeUtcDate(2006, 10, 22))
    return new Set(parts.flatMap(part => part.type === 'day' || part.type === 'month' || part.type === 'year' ? [part.type] : []))
  }

  const fields = new Set<'day' | 'month' | 'year'>()
  const pattern = displayFormat.value
  let quoted = false
  for (let index = 0; index < pattern.length; index++) {
    const character = pattern[index]!
    if (character === '\'') {
      if (pattern[index + 1] === '\'') {
        index++
      }
      else {
        quoted = !quoted
      }
    }
    else if (!quoted) {
      if (character === 'd' || character === 'D')
        fields.add('day')
      else if (character === 'M' || character === 'L')
        fields.add('month')
      else if (character === 'y' || character === 'Y' || character === 'u' || character === 'r')
        fields.add('year')
    }
  }
  return fields
})
const initialCalendarView = computed<CalendarView>(() => {
  if (displayFormatFields.value.has('year') && !displayFormatFields.value.has('month') && !displayFormatFields.value.has('day'))
    return 'years'
  if (displayFormatFields.value.has('year') && displayFormatFields.value.has('month') && !displayFormatFields.value.has('day'))
    return 'months'
  return 'days'
})
const valueFormat = computed(() => valueFormatValue.value || '')
const secondaryCalendarType = ref<Ui5CalendarType | null>(props.secondaryCalendarType)
const minDateProperty = ref<string | Date | undefined>(props.minDate)
const maxDateProperty = ref<string | Date | undefined>(props.maxDate)
const initialFocusedDateValue = shallowRef(props.initialFocusedDateValue ? new Date(props.initialFocusedDateValue) : null)
validateWidth(props.width)
const width = ref(props.width)
const legend = shallowRef<string | Ui5CalendarLegendAssociation | null>(props.legend ?? null)
const ariaLabelledBy = ref(normalizeAssociationIds(props.ariaLabelledBy))
const ariaDescribedBy = ref(normalizeAssociationIds(props.ariaDescribedBy))
const fieldGroupIds = ref([...props.fieldGroupIds])
const textSelectionAllowed = ref(true)
const preferUserInteraction = ref(false)
const visible = ref(props.visible)
const destroyed = ref(false)
const destroyStarted = ref(false)
let resourcesDestroyed = false
const ariaLabelledByText = computed(() => ariaLabelledBy.value.join(' ') || undefined)
let api!: Ui5DatePickerPublicApi
const nullBindingContexts = new Set<string>()
const ownBindingContexts = new Map<string, Ui5ModelBindingContext>()
interface DatePickerObjectBindingInfo extends Ui5BindingInfo { path: string, model?: string }
interface ActiveDatePickerObjectBinding {
  info: DatePickerObjectBindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext
  resolvedPath?: string
  context?: Ui5ModelBindingContext
  staticContext?: Ui5ModelBindingContext
  nativeBinding?: Ui5BindingHandle
  adapter?: Ui5BindingHandle
  onChange: () => void
  stopModelWatch?: () => void
  rebind?: () => void
}
const objectBindings = new Map<string, ActiveDatePickerObjectBinding>()
interface ActiveDatePickerPropertyBinding {
  propertyName: string
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  applying: boolean
  onChange: () => void
  rebind?: () => void
}
const propertyBindings = new Map<string, ActiveDatePickerPropertyBinding>()
interface DatePickerListBinding extends Ui5BindingHandle {
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getLength?: () => number
}
interface ActiveDatePickerAggregationBinding {
  aggregationName: string
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  nativeBinding?: DatePickerListBinding
  items: unknown[]
  stopModelWatch?: () => void
  onChange: () => void
  rebind?: () => void
}
const aggregationBindings = new Map<string, ActiveDatePickerAggregationBinding>()
interface EventProviderRegistration {
  handler: Ui5DatePickerEventHandler<unknown>
  data: unknown
  listener: unknown
  once: boolean
  originalHandler: Ui5DatePickerEventHandler<unknown>
  originalListener: unknown
}
interface DatePickerBrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  proxy: EventListener
  element: HTMLElement | null
}
interface DatePickerEventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
  element: HTMLElement | null
}
const eventProviderHandlers = new Map<string, EventProviderRegistration[]>()
const browserEventRegistrations: DatePickerBrowserEventRegistration[] = []
const eventDelegateRegistrations: DatePickerEventDelegateRegistration[] = []
const legendFilter = shallowRef<Ui5CalendarLegendFilter | null>(null)
let unsubscribeLegend: (() => void) | undefined
const inputRef = ref<HTMLInputElement>()
const popupRef = ref<HTMLElement>()
const timezoneLabelRef = ref<HTMLElement>()
const timezonePopupRef = ref<HTMLElement>()
const valueStateMessageRef = ref<HTMLElement>()
const popupAnchor = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const timezonePopupOpen = ref(false)
const valueStateMessageOpen = ref(false)
const validValue = ref(true)
const focused = ref(false)
const previousInputValue = ref('')
const inputText = ref('')
const lastCommittedInputText = ref('')
const lastCommittedModelValue = ref('')
const lastInvalidInputChangeValue = ref<string | null>(null)
const viewDate = ref(new Date())
const activeDate = ref(new Date())
const draftDate = ref<Date | null>(null)
const calendarView = ref<CalendarView>('days')
const popupPosition = ref({ left: 0, top: 0 })
const timezonePopupPosition = ref({ left: 0, top: 0 })
const timezonePopupStyle = computed(() => ({
  left: phoneMode.value ? '0px' : `${timezonePopupPosition.value.left}px`,
  top: phoneMode.value ? '0px' : `${timezonePopupPosition.value.top}px`,
  right: phoneMode.value ? '0px' : undefined,
  bottom: phoneMode.value ? '0px' : undefined,
}))
const phoneMode = computed(() => typeof navigator !== 'undefined'
  && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0))
const popupAccessibleNameId = computed(() => `${controlId.value}-popup-label`)
const popupAccessibleLabel = computed(() => {
  const externalLabelTexts = inputRef.value?.labels ? Array.from(inputRef.value.labels, label => label.textContent?.trim() ?? '') : []
  const associatedLabelTexts = typeof document === 'undefined'
    ? []
    : ariaLabelledBy.value.map(id => document.getElementById(id)?.textContent?.trim() ?? '')
  const labels = [...new Set([...externalLabelTexts, ...associatedLabelTexts].filter(Boolean))].join(' ')
  return labels || props.ariaLabel?.trim() || getUi5DatePickerPopoverMessage(locale.value, 'DATEPICKER_DEFAULT_TITLE')
})
const popupAccessibleName = computed(() => dateTimeMode.value
  ? getUi5DateTimePickerMessage(locale.value, 'DATETIMEPICKER_POPOVER_ACCESSIBLE_NAME', popupAccessibleLabel.value)
  : getUi5DatePickerPopoverMessage(locale.value, 'DATEPICKER_POPOVER_ACCESSIBLE_NAME', popupAccessibleLabel.value))
const highZoomDate = computed(() => draftDate.value ?? activeDate.value)
const highZoomParts = computed(() => numericCalendarParts(highZoomDate.value))
const highZoomMonthOptions = computed(() => calendarMonthsInYear(highZoomDate.value).map(date => ({
  key: dateToValue(date),
  text: calendarMonthName(date),
})))
const highZoomSelectedMonth = computed(() => dateToValue(startOfCalendarMonth(highZoomDate.value)))
const highZoomDayOptions = computed(() => {
  const start = startOfCalendarMonth(highZoomDate.value)
  const monthKey = calendarMonthKey(start)
  const days: Array<{ key: string, text: string }> = []
  for (let offset = 0; offset < 40; offset++) {
    const date = makeUtcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + offset)
    if (calendarMonthKey(date) !== monthKey)
      break
    days.push({ key: dateToValue(date), text: calendarParts(date).day })
  }
  return days
})
const highZoomSelectedDay = computed(() => dateToValue(highZoomDate.value))
const highZoomFieldMode = computed(() => {
  const year = displayFormatFields.value.has('year')
  const month = displayFormatFields.value.has('month')
  const day = displayFormatFields.value.has('day')
  if (year && month && day)
    return 'YearMonthDay'
  if (year && month)
    return 'YearMonth'
  if (month && day)
    return 'MonthDay'
  return 'Year'
})
const highZoomYearVisible = computed(() => highZoomFieldMode.value !== 'MonthDay')
const highZoomMonthVisible = computed(() => ['YearMonthDay', 'YearMonth', 'MonthDay'].includes(highZoomFieldMode.value))
const highZoomDayVisible = computed(() => ['YearMonthDay', 'MonthDay'].includes(highZoomFieldMode.value))
const openPickerAccessibleName = computed(() => getUi5DatePickerPopoverMessage(locale.value, 'OPEN_PICKER_TEXT'))
const valueStateMessagePosition = ref({ left: 0, right: 0, top: 0 })
const valueStateMessageIsBottom = ref(true)
const rootStyle = computed(() => width.value ? { width: width.value } : undefined)
const activeValueState = computed(() => enabledState.value && editableState.value && valueState.value !== 'None')
const valueStateMessageId = computed(() => `${controlId.value}-message-sr`)
const valueStateAnnouncement = computed(() => {
  if (!activeValueState.value)
    return ''
  const label = getUi5ValueStateMessage(valueState.value, locale.value)
  const message = formattedValueStateText.value || valueStateText.value || label
  return valueState.value === 'Error' ? message : [label, formattedValueStateText.value || valueStateText.value].filter(Boolean).join(' ')
})
const valueStateMessageText = computed(() => valueState.value === 'Success' || valueState.value === 'None'
  ? ''
  : formattedValueStateText.value || valueStateText.value || getUi5ValueStateMessage(valueState.value, locale.value))
const valueStateMessageStyle = computed(() => localeIsRtl.value
  ? { left: 'auto', right: `${valueStateMessagePosition.value.right}px`, top: `${valueStateMessagePosition.value.top}px` }
  : { left: `${valueStateMessagePosition.value.left}px`, right: 'auto', top: `${valueStateMessagePosition.value.top}px` })
const inputAriaDescribedBy = computed(() => {
  const ids = normalizeAssociationIds(ariaDescribedBy.value)
  if (activeValueState.value && valueState.value !== 'Error')
    ids.unshift(valueStateMessageId.value)
  if (dateTimeTimeZoneLabel.value)
    ids.push(`${controlId.value}-timezoneID`)
  return [...new Set(ids)].join(' ') || undefined
})
const inputStyle = computed<CSSProperties>(() => {
  let align: CSSProperties['textAlign']
  switch (textAlign.value) {
    case 'Begin':
      align = textDirection.value === 'LTR' ? 'left' : textDirection.value === 'RTL' ? 'right' : localeIsRtl.value ? 'right' : 'left'
      break
    case 'End':
      align = textDirection.value === 'LTR' ? 'right' : textDirection.value === 'RTL' ? 'left' : localeIsRtl.value ? 'left' : 'right'
      break
    case 'Left':
      align = localeIsRtl.value || textDirection.value === 'RTL' ? 'left' : undefined
      break
    case 'Right':
      align = !localeIsRtl.value || textDirection.value === 'LTR' ? 'right' : undefined
      break
    case 'Center':
      align = 'center'
      break
    case 'Initial':
      align = undefined
      break
  }
  return align ? { textAlign: align } : {}
})
const popupStyle = computed(() => ({ left: `${popupPosition.value.left}px`, top: `${popupPosition.value.top}px` }))
const popupContentStyle = computed<CSSProperties>(() => {
  if (phoneMode.value)
    return { overflow: 'auto', minHeight: '0' }
  // Recompute the scroll viewport limits when Popover positioning updates after resize.
  void popupPosition.value
  const viewport = typeof window === 'undefined' ? null : document.documentElement
  const viewportWidth = viewport ? window.scrollX + viewport.clientWidth : 0
  const viewportHeight = viewport ? window.scrollY + viewport.clientHeight : 0
  const anchorRect = rootRef.value?.getBoundingClientRect()
  const availableHeight = anchorRect
    ? popupPosition.value.top < anchorRect.top
      ? anchorRect.top - 2
      : viewportHeight - anchorRect.bottom - 2
    : viewportHeight - 2
  return {
    overflow: 'auto',
    maxWidth: `${Math.max(0, viewportWidth - 2)}px`,
    maxHeight: `${Math.max(0, availableHeight)}px`,
  }
})
const rootClasses = computed(() => [
  'sapMInputBase',
  'sapMInputBaseHeightMargin',
  'sapMInput',
  'sapMDatePicker',
  ...(dateTimeMode.value ? ['sapMDTP'] : []),
  ...styleClasses.value,
  {
    sapMInputBaseDisabled: !enabledState.value,
    sapMInputBaseReadonly: !editableState.value,
    sapMInputBaseState: activeValueState.value,
    sapMFocus: focused.value,
    sapMDatePickerHiddenInput: hideInput.value,
    sapMDTPWithTimezone: Boolean(dateTimeTimeZoneLabel.value),
    sapUiLocalBusy: busyIndicatorVisible.value,
  },
])
const tooltipTitle = computed(() => getTooltipText(tooltip.value) ?? undefined)
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  for (const item of customDataItems.value) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string')
      continue
    const isFastNavigationData = key === 'sap-ui-fastnavgroup'
    if ((!/^[-\w.]+$/.test(key) || key.includes(':')) && !isFastNavigationData)
      continue
    if (key.startsWith('sap-ui') && !isFastNavigationData)
      continue
    attributes[`data-${key}`] = isFastNavigationData ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
})
const rootAttributes = computed(() => ({ ...attrs, ...customDataDomAttributes.value }))
const effectiveSecondaryCalendarType = computed(() => {
  if (!secondaryCalendarType.value)
    return null
  const secondaryName = intlCalendarNames[secondaryCalendarType.value]
  return secondaryName === displayCalendarName.value || (secondaryName.startsWith('islamic') && displayCalendarName.value.startsWith('islamic'))
    ? null
    : secondaryCalendarType.value
})
const dateFormatPlaceholder = computed(() => {
  const type = activeBoundValueType() as {
    getPlaceholderText?: () => string
    getFormat?: () => { getPlaceholderText?: () => string } | undefined
    oFormat?: { getPlaceholderText?: () => string }
  } | undefined
  const typePlaceholder = type?.getPlaceholderText?.()
    ?? type?.getFormat?.()?.getPlaceholderText?.()
    ?? type?.oFormat?.getPlaceholderText?.()
  if (typePlaceholder)
    return typePlaceholder

  const localeData = getUi5DateFormatLocaleData() as { datePlaceholder?: string | null }
  const template = localeData.datePlaceholder ?? 'e.g. {0}'
  // DateTimePicker (SAPUI5 1.153): DateFormat#getPlaceholderText of the date-time format, a Dec 31, 23:59:58 sample.
  if (dateTimeMode.value) {
    const sample = getPlaceholderSampleDate()
    sample.setUTCHours(23, 59, 58)
    return template.replace('{0}', formatUi5DateTimeValue(sample, dateTimeFormat.value, locale.value, displayCalendarName.value))
  }
  return template.replace('{0}', formatDate(getPlaceholderSampleDate()))
})

function getPlaceholderSampleDate() {
  const minimum = valueToDate(minDateProperty.value)
  const maximum = valueToDate(maxDateProperty.value)
  const yearEnd = (year: number) => makeUtcDate(year, 11, 31)
  const defaultDate = yearEnd(new Date().getFullYear())
  if ((!minimum || defaultDate >= minimum) && (!maximum || defaultDate <= maximum))
    return defaultDate

  if (!minimum || !maximum || minimum.getUTCFullYear() !== maximum.getUTCFullYear()) {
    if (maximum) {
      const maximumYearEnd = yearEnd(maximum.getUTCFullYear())
      return maximumYearEnd <= maximum ? maximumYearEnd : yearEnd(maximum.getUTCFullYear() - 1)
    }
    const minimumYearEnd = yearEnd(minimum!.getUTCFullYear())
    return minimumYearEnd >= minimum! ? minimumYearEnd : yearEnd(minimum!.getUTCFullYear() + 1)
  }

  if (minimum.getUTCMonth() !== maximum.getUTCMonth()) {
    const maximumMonthEnd = makeUtcDate(maximum.getUTCFullYear(), maximum.getUTCMonth() + 1, 0)
    return maximumMonthEnd <= maximum ? maximumMonthEnd : makeUtcDate(maximum.getUTCFullYear(), maximum.getUTCMonth(), 0)
  }

  return maximum
}
const footerLabels = computed(() => dateTimeMode.value
  ? {
      confirm: getUi5TimePickerMessage(locale.value, 'TIMEPICKER_SET'),
      cancel: getUi5TimePickerMessage(locale.value, 'TIMEPICKER_CANCEL'),
    }
  : getUi5DatePickerFooterLabels(locale.value))

function makeUtcDate(year: number, month: number, day: number) {
  const date = new Date(0)
  date.setUTCFullYear(year, month, day)
  date.setUTCHours(0, 0, 0, 0)
  return date
}

function makeLocalDate(year: number, month: number, day: number) {
  const date = new Date(0)
  date.setHours(0, 0, 0, 0)
  date.setFullYear(year, month, day)
  return date
}

function displayDateFormatter(options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(locale.value, { ...options, calendar: displayCalendarName.value, timeZone: 'UTC' })
}

function calendarParts(date: Date) {
  const parts = displayDateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric', era: 'short' }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? ''
  const day = displayDateFormatter({ day: 'numeric' }).format(date)
  return { day, month: get('month'), year: get('year'), era: get('era') }
}

function numericCalendarParts(date: Date) {
  const parts = displayDateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric', era: 'short', numberingSystem: 'latn' }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? ''
  return { day: Number(get('day')), month: Number(get('month')), year: Number(get('year')), era: get('era') }
}

function estimatedGregorianYear(calendarYear: number, era?: string) {
  if (displayCalendarName.value.startsWith('islamic'))
    return Math.floor((calendarYear - 1) * 354.367 / 365.242 + 622)
  switch (displayCalendarName.value) {
    case 'persian': return calendarYear + 621
    case 'buddhist': return calendarYear - 543
    case 'japanese': {
      const starts = [1868, 1912, 1926, 1989, 2019]
      const startYear = era
        ? starts.find((year) => {
            const date = makeUtcDate(year, 0, 1)
            return displayDateFormatter({ era: 'short' }).formatToParts(date).find(part => part.type === 'era')?.value === era
          })
        : 2019
      return (startYear ?? 2019) + calendarYear - 1
    }
    default: return calendarYear
  }
}

function calendarMonthForText(monthText: string, calendarYear: number, era?: string) {
  const approximateYear = estimatedGregorianYear(calendarYear, era)
  const months = calendarMonthsInYear(makeUtcDate(approximateYear, 6, 1))
  const normalized = monthText.replace(/\.$/, '').toLocaleLowerCase(locale.value)
  return months.findIndex(date => [calendarMonthName(date, 'long'), calendarMonthName(date, 'short')]
    .some(name => name.replace(/\.$/, '').toLocaleLowerCase(locale.value) === normalized)) + 1
}

function resolveCalendarDate(year: number, month: number, day: number, era?: string) {
  if (![year, month, day].every(Number.isFinite) || month < 1 || day < 1)
    return undefined
  const approximateYear = estimatedGregorianYear(year)
  const formatter = new Intl.DateTimeFormat(locale.value, {
    calendar: displayCalendarName.value,
    day: 'numeric',
    era: 'short',
    month: 'numeric',
    numberingSystem: 'latn',
    timeZone: 'UTC',
    year: 'numeric',
  })
  const first = makeUtcDate(Math.max(1, approximateYear - 2), 0, 1)
  const last = makeUtcDate(Math.min(9999, approximateYear + 3), 0, 1)
  for (let date = first; date < last; date = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1)) {
    const parts = formatter.formatToParts(date)
    const get = (partType: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === partType)?.value ?? ''
    if (Number(get('year')) === year && Number(get('month')) === month && Number(get('day')) === day && (!era || get('era') === era))
      return date
  }
  return undefined
}

function calendarMonthKey(date: Date) {
  const parts = calendarParts(date)
  return `${parts.era}:${parts.year}:${parts.month}`
}

function calendarYearKey(date: Date) {
  const parts = calendarParts(date)
  return `${parts.era}:${parts.year}`
}

function startOfCalendarMonth(date: Date) {
  const start = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  const key = calendarMonthKey(start)
  for (let offset = 0; offset < 40; offset++) {
    const previous = makeUtcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() - 1)
    if (calendarMonthKey(previous) !== key)
      break
    start.setTime(previous.getTime())
  }
  return start
}

function startOfCalendarYear(date: Date) {
  const start = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  const key = calendarYearKey(start)
  for (let offset = 0; offset < 400; offset++) {
    const previous = makeUtcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() - 1)
    if (calendarYearKey(previous) !== key)
      break
    start.setTime(previous.getTime())
  }
  return start
}

function addCalendarMonths(date: Date, amount: number) {
  let monthStart = startOfCalendarMonth(date)
  const direction = amount < 0 ? -1 : 1
  for (let index = 0; index < Math.abs(Math.trunc(amount)); index++) {
    const adjacent = makeUtcDate(monthStart.getUTCFullYear(), monthStart.getUTCMonth(), monthStart.getUTCDate() + (direction < 0 ? -1 : 35))
    monthStart = startOfCalendarMonth(adjacent)
  }
  return monthStart
}

function addCalendarYears(date: Date, amount: number) {
  let yearStart = startOfCalendarYear(date)
  const direction = amount < 0 ? -1 : 1
  for (let index = 0; index < Math.abs(Math.trunc(amount)); index++) {
    let adjacent = makeUtcDate(yearStart.getUTCFullYear(), yearStart.getUTCMonth(), yearStart.getUTCDate() + (direction < 0 ? -200 : 200))
    if (direction > 0 && calendarYearKey(adjacent) === calendarYearKey(yearStart))
      adjacent = makeUtcDate(adjacent.getUTCFullYear(), adjacent.getUTCMonth(), adjacent.getUTCDate() + 200)
    yearStart = startOfCalendarYear(adjacent)
  }
  return yearStart
}

function calendarMonthsInYear(date: Date) {
  const start = startOfCalendarYear(date)
  const year = calendarYearKey(start)
  const months: Date[] = []
  let month = startOfCalendarMonth(start)
  for (let index = 0; index < 13 && calendarYearKey(month) === year; index++) {
    months.push(month)
    month = addCalendarMonths(month, 1)
  }
  return months
}

function calendarMonthName(date: Date, width: 'long' | 'short' = 'long') {
  return displayDateFormatter({ month: width }).format(date)
}

function calendarYearName(date: Date) {
  return displayDateFormatter({ year: 'numeric', ...(displayCalendarName.value === 'japanese' ? { era: 'short' } : {}) }).format(date)
}

function dateToValue(date: Date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function valueToDate(value?: string | Date) {
  if (isDateObject(value)) {
    if (Number.isNaN(value.getTime()))
      return undefined
    const date = makeUtcDate(value.getFullYear(), value.getMonth(), value.getDate())
    if (dateTimeMode.value)
      date.setUTCHours(value.getHours(), value.getMinutes(), value.getSeconds(), value.getMilliseconds())
    return date
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(value || '')
  if (!match)
    return undefined
  const date = makeUtcDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (dateToValue(date) !== `${match[1]}-${match[2]}-${match[3]}`)
    return undefined
  if (dateTimeMode.value && match[4]) {
    const hour = Number(match[4])
    const minute = Number(match[5])
    const second = Number(match[6] ?? 0)
    const millisecond = Number((match[7] ?? '').padEnd(3, '0'))
    if (hour > 23 || minute > 59 || second > 59)
      return undefined
    date.setUTCHours(hour, minute, second, millisecond)
  }
  return date
}

function isDateObject(value: unknown): value is Date {
  return value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Date]'
}

function dateValueToDate(value?: Date | null) {
  if (!isDateObject(value) || Number.isNaN(value.getTime()))
    return undefined
  if (dateTimeMode.value && dateTimeTimezoneBound.value)
    return ui5DateTimeToTimezoneWallTime(value, dateTimeTimeZone.value)
  const date = makeUtcDate(value.getFullYear(), value.getMonth(), value.getDate())
  if (dateTimeMode.value)
    date.setUTCHours(value.getHours(), value.getMinutes(), value.getSeconds(), value.getMilliseconds())
  return date
}

function normalizeSpecialDates(ranges: Ui5CalendarDateTypeRange[] = []): Ui5CalendarDateTypeRange[] {
  return ranges.flatMap((range) => {
    if (!isDateObject(range?.startDate) || Number.isNaN(range.startDate.getTime()))
      return []
    const endDate = isDateObject(range.endDate) && !Number.isNaN(range.endDate.getTime()) ? new Date(range.endDate) : null
    return [{
      ...range,
      startDate: new Date(range.startDate),
      endDate,
      type: range.type ?? 'Type01',
      secondaryType: range.secondaryType ?? 'None',
      ariaHasPopup: range.ariaHasPopup ?? 'None',
      customData: range.customData?.map(normalizeCustomData) as Ui5CalendarDateTypeRange['customData'],
    }]
  })
}

function cloneSpecialDate(range: Ui5CalendarDateTypeRange): Ui5CalendarDateTypeRange {
  return { ...range, startDate: new Date(range.startDate), endDate: range.endDate ? new Date(range.endDate) : null }
}

function specialDateDayValue(date: Date) {
  return dateToValue(makeUtcDate(date.getFullYear(), date.getMonth(), date.getDate()))
}

function isSpecialDateInRange(date: Date, range: Ui5CalendarDateTypeRange) {
  const value = dateToValue(date)
  const start = specialDateDayValue(range.startDate)
  const end = range.endDate ? specialDateDayValue(range.endDate) : start
  return value >= start && value <= end
}

function indexOfSpecialDate(range: Ui5CalendarDateTypeRange) {
  return specialDateSources.value.indexOf(toRaw(range))
}

function emitSpecialDatesUpdate() {
  emit('update:specialDates', specialDates.value.map(range => cloneSpecialDate(range)))
}

function toDateValue(date?: Date) {
  if (!date)
    return null
  if (dateTimeMode.value && dateTimeTimezoneBound.value)
    return ui5TimezoneWallTimeToDate(date, dateTimeTimeZone.value) ?? null
  // The multi-argument Date constructor remaps years 0–99 to 1900–1999.
  // DateTimeField supports years 0001–9999, so preserve the calendar year.
  const value = makeLocalDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  if (dateTimeMode.value)
    value.setHours(date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds())
  return value
}

function getSelectedDate() {
  return dateValueProperty.value !== undefined ? dateValueToDate(dateValueProperty.value) : parseModelValue(modelValueProperty.value)
}

type BoundDateValueType = Ui5PropertyType & {
  getName?: () => string
  getFormatOptions?: () => { pattern?: string, UTC?: boolean, source?: { pattern?: string, UTC?: boolean }, calendarType?: Ui5CalendarType, showTimezone?: boolean, timezone?: string } | undefined
  getConstraints?: () => { isDateOnly?: boolean, displayFormat?: string } | undefined
  getOutputPattern?: () => string | undefined
  getFormat?: () => { oFormatOptions?: { pattern?: string, calendarType?: Ui5CalendarType } } | undefined
  oFormatOptions?: { pattern?: string, UTC?: boolean, source?: { pattern?: string, UTC?: boolean }, calendarType?: Ui5CalendarType }
  oConstraints?: { isDateOnly?: boolean, displayFormat?: string }
  oInputFormat?: { parse: (value: string) => unknown }
  oOutputFormat?: { format: (value: unknown) => unknown, oFormatOptions?: { calendarType?: Ui5CalendarType } }
  oFormat?: { oFormatOptions?: { pattern?: string, calendarType?: Ui5CalendarType } }
  aValues?: unknown[]
}

function boundValueType(): BoundDateValueType | undefined {
  return boundPropertyType('value')
}

function dateTimeBoundValueType(): BoundDateValueType | undefined {
  return boundPropertyType('value') ?? boundPropertyType('dateValue')
}

function dateTimeBoundBinding() {
  const active = propertyBindings.get('value') ?? propertyBindings.get('dateValue')
  return active?.nativeBinding as (Ui5BindingHandle & { aValues?: unknown[] }) | undefined
}

function activeBoundValueType(): BoundDateValueType | undefined {
  return dateTimeMode.value ? dateTimeBoundType.value ?? boundValueType() : boundValueType()
}

function boundPropertyType(propertyName: string): BoundDateValueType | undefined {
  const active = propertyBindings.get(propertyName)
  const type = active?.nativeBinding?.getType?.() ?? active?.info.type
  const name = (type as BoundDateValueType | undefined)?.getName?.()
  return type && name && /(?:^|\.)(?:Date|DateTime|DateTimeOffset|DateTimeWithTimezone)$/.test(name)
    ? type as BoundDateValueType
    : undefined
}

function boundValueTypePattern() {
  const type = activeBoundValueType()
  if (!type)
    return undefined
  const options = type.getFormatOptions?.() ?? type.oFormatOptions
  return type.getOutputPattern?.()
    ?? options?.pattern
    ?? type.getFormat?.()?.oFormatOptions?.pattern
    ?? type.oFormat?.oFormatOptions?.pattern
}

function dateTimePatternHasTimezone(pattern: string) {
  let quoted = false
  for (let index = 0; index < pattern.length; index++) {
    if (pattern[index] === '\'') {
      if (pattern[index + 1] === '\'') {
        index++
        continue
      }
      quoted = !quoted
    }
    else if (!quoted && 'zZvVOXx'.includes(pattern[index]!)) {
      return true
    }
  }
  return false
}

function parseTimezoneBoundValue(value: string, pattern: string) {
  const input = dateTimePatternHasTimezone(pattern)
    ? value
    : value.replace(/\s+(?:[A-Za-z][\w+-]*(?:\/[\w+-]+)+|UTC|GMT(?:[+-]\d{2}:?\d{2})?)\s*$/u, '')
  return parseUi5DateTimeValue(input, pattern, locale.value, displayCalendarName.value, undefined, calendarMonthForText)
}

function boundValueTypeOptions(type: BoundDateValueType) {
  const format = type.getFormatOptions?.() ?? type.oFormatOptions
  const constraints = type.getConstraints?.() ?? type.oConstraints
  const typeName = type.getName?.()
  const dateOnly = typeName === 'sap.ui.model.odata.type.Date' || constraints?.isDateOnly || constraints?.displayFormat === 'Date'
  return {
    utc: Boolean(format?.UTC || format?.source?.UTC || dateOnly),
    sourcePattern: format?.source?.pattern,
  }
}

function boundDateToLocal(value: unknown, type: BoundDateValueType): Date | undefined {
  const { utc, sourcePattern } = boundValueTypeOptions(type)
  let parsed = Array.isArray(value) ? value[0] : value
  if (sourcePattern === 'timestamp' && typeof parsed === 'number')
    parsed = new Date(parsed)
  else if (type.oInputFormat && typeof parsed === 'string')
    parsed = type.oInputFormat.parse(parsed)
  if (typeof parsed === 'string') {
    parsed = /^\d{4}-\d{2}-\d{2}$/.test(parsed) ? valueToDate(parsed) : new Date(parsed)
  }
  if (!isDateObject(parsed) || Number.isNaN(parsed.getTime()))
    return undefined
  if (utc) {
    const local = makeLocalDate(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
    local.setHours(parsed.getUTCHours(), parsed.getUTCMinutes(), parsed.getUTCSeconds(), parsed.getUTCMilliseconds())
    return local
  }
  return parsed
}

function localDateToBoundValue(date: Date, type: BoundDateValueType): unknown {
  const { utc } = boundValueTypeOptions(type)
  let typedDate = date
  if (utc) {
    typedDate = makeUtcDate(date.getFullYear(), date.getMonth(), date.getDate())
    typedDate.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds())
  }
  if (type.oOutputFormat)
    return type.oOutputFormat.format(typedDate)
  return type.formatValue(typedDate, 'string')
}

function formatModelValue(date?: Date) {
  if (!date)
    return ''
  const type = activeBoundValueType()
  if (dateTimeMode.value && type?.getName?.().endsWith('DateTimeWithTimezone')) {
    const pattern = boundValueTypePattern() || valueFormat.value || 'medium'
    const timezoneDate = toDateValue(date)
    if (!timezoneDate)
      return ''
    const formatted = formatUi5DateTimeValue(date, pattern, locale.value, displayCalendarName.value, dateTimeTimeZone.value, timezoneDate)
    return dateTimePatternHasTimezone(pattern) ? formatted : `${formatted} ${dateTimeTimeZone.value}`
  }
  if (type) {
    const localDate = makeLocalDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
    if (dateTimeMode.value)
      localDate.setHours(date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds())
    const formatted = localDateToBoundValue(localDate, type)
    if (formatted && typeof formatted === 'object' && 'then' in formatted)
      return dateToValue(date)
    return String(formatted ?? '')
  }
  if (dateTimeMode.value)
    return formatUi5DateTimeValue(date, valueFormat.value || 'medium', locale.value)
  return valueFormat.value ? formatWithPattern(date, valueFormat.value) : dateToValue(date)
}

function parseModelValue(value?: string) {
  const boundType = activeBoundValueType()
  if (dateTimeMode.value && boundType?.getName?.().endsWith('DateTimeWithTimezone')) {
    return parseTimezoneBoundValue(value ?? '', boundValueTypePattern() || valueFormat.value || 'medium')
  }
  if (boundType && value) {
    try {
      const parsed = boundType.parseValue(value, 'string')
      if (parsed && typeof parsed === 'object' && 'then' in parsed)
        return undefined
      const localDate = boundDateToLocal(parsed, boundType)
      if (!localDate)
        return undefined
      const result = makeUtcDate(localDate.getFullYear(), localDate.getMonth(), localDate.getDate())
      if (dateTimeMode.value)
        result.setUTCHours(localDate.getHours(), localDate.getMinutes(), localDate.getSeconds(), localDate.getMilliseconds())
      return result
    }
    catch {
      return undefined
    }
  }
  if (dateTimeMode.value)
    return parseUi5DateTimeValue(value ?? '', valueFormat.value || 'medium', locale.value, 'gregory', undefined, calendarMonthForText)
  if (!valueFormat.value)
    return valueToDate(value)
  if (/[LGE'YwWDQqFcu]/.test(valueFormat.value))
    return parseExtendedValueFormat(value ?? '', valueFormat.value)
  const tokens = /yyyy|yy|y|MMMM|MMM|MM|M|dd|d/g
  const fields: Array<{ type: DatePartName, token: string }> = []
  let expression = '^\\s*'
  let lastIndex = 0
  let match: RegExpExecArray | null
  while (true) {
    match = tokens.exec(valueFormat.value)
    if (!match)
      break
    if (match.index > lastIndex)
      expression += valueFormat.value.slice(lastIndex, match.index).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const token = match[0]
    const type = token.includes('y') ? 'year' : token.includes('M') ? 'month' : 'day'
    fields.push({ type, token })
    if (type === 'month' && (token === 'MMM' || token === 'MMMM')) {
      expression += '([\\p{L}\\p{M}.]+)'
    }
    else {
      const digits = token === 'yyyy' ? '{4}' : token === 'yy' || token === 'MM' || token === 'dd' ? '{2}' : type === 'year' ? '{1,4}' : '{1,2}'
      expression += `([\\p{N}]${digits})`
    }
    lastIndex = match.index + token.length
  }
  if (lastIndex < valueFormat.value.length)
    expression += valueFormat.value.slice(lastIndex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const matched = new RegExp(`${expression}\\s*$`, 'iu').exec(value ?? '')
  if (!matched)
    return undefined

  const parsed: Partial<Record<DatePartName, number>> = {}
  let yearText: string | undefined
  fields.forEach(({ type, token }, index) => {
    const part = matched[index + 1]!
    if (type === 'month' && (token === 'MMM' || token === 'MMMM')) {
      const monthText = part.replace(/\.$/, '').toLocaleLowerCase(locale.value)
      parsed.month = Array.from({ length: 12 }, (_, month) => month + 1).find((month) => {
        return [monthName(month - 1, 'long'), monthName(month - 1, 'short')]
          .some(name => name.replace(/\.$/, '').toLocaleLowerCase(locale.value) === monthText)
      })
    }
    else {
      parsed[type] = Number(localizedDigitsToAscii(part))
      if (type === 'year')
        yearText = part
    }
  })
  if (parsed.month === 0 || parsed.day === 0 || (parsed.year === undefined && parsed.month === undefined && parsed.day === undefined))
    return undefined
  const year = parsed.year ?? 1970
  const month = parsed.month ?? 1
  const day = parsed.day ?? 1
  const normalizedYear = resolveDateFormatYear(year, yearText)
  const date = makeUtcDate(normalizedYear, month - 1, day)
  return date.getUTCFullYear() === normalizedYear && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : undefined
}

function reparseValueFormat() {
  const previousValue = modelValueProperty.value ?? ''
  const previousDateValue = dateValueProperty.value === undefined
    ? undefined
    : dateValueToDate(dateValueProperty.value)
  const date = parseModelValue(previousValue)
  const nextValue = formatModelValue(date)
  const nextDateValue = toDateValue(date)
  const dateChanged = previousDateValue && date
    ? (dateTimeMode.value ? previousDateValue.getTime() !== date.getTime() : dateToValue(previousDateValue) !== dateToValue(date))
    : Boolean(previousDateValue) !== Boolean(date)

  modelValueProperty.value = nextValue
  dateValueProperty.value = nextDateValue
  if (nextValue !== previousValue)
    emit('update:modelValue', nextValue)
  if (dateChanged)
    emit('update:dateValue', nextDateValue)
  if (previousValue)
    validValue.value = Boolean(date && isDateTimeWithinBounds(date))
  if (!focused.value && date)
    inputText.value = formatDate(date)
  rememberCommittedInputValue(date ? formatDate(date) : previousValue)
}

function publishDate(date?: Date) {
  const value = formatModelValue(date)
  const dateValue = toDateValue(date)
  modelValueProperty.value = value
  dateValueProperty.value = dateValue
  emit('update:modelValue', value)
  emit('update:dateValue', dateValue)
}

function reformatTimezoneBoundValue() {
  const date = getSelectedDate()
  if (!date)
    return
  const previousValue = modelValueProperty.value ?? ''
  const previousDateValue = dateValueProperty.value
  const value = formatModelValue(date)
  const dateValue = toDateValue(date)
  modelValueProperty.value = value
  dateValueProperty.value = dateValue
  if (value !== previousValue)
    emit('update:modelValue', value)
  if (previousDateValue instanceof Date && dateValue instanceof Date && previousDateValue.getTime() !== dateValue.getTime())
    emit('update:dateValue', dateValue)
  validValue.value = isDateTimeWithinBounds(date)
  inputText.value = formatDate(date)
  rememberCommittedInputValue()
}

function rememberCommittedInputValue(displayValue = inputText.value) {
  lastCommittedInputText.value = displayValue
  lastCommittedModelValue.value = modelValueProperty.value ?? ''
}

function localizedDigitsToAscii(value: string) {
  const digits = new Map<string, string>()
  for (let digit = 0; digit <= 9; digit++) {
    const localized = new Intl.NumberFormat(locale.value, { useGrouping: false }).format(digit)
    digits.set(localized, String(digit))
  }
  return [...value].map(character => digits.get(character) ?? character).join('')
}

function monthName(month: number, width: 'short' | 'long' = 'long') {
  return new Intl.DateTimeFormat(locale.value, { month: width, timeZone: 'UTC' }).format(makeUtcDate(2024, month, 1))
}

interface DatePatternPart { type: 'field' | 'literal', value: string }

function tokenizeDatePattern(pattern: string): DatePatternPart[] {
  const parts: DatePatternPart[] = []
  let literal = ''
  let quoted = false
  for (let index = 0; index < pattern.length;) {
    const character = pattern[index]!
    if (character === '\'') {
      if (pattern[index + 1] === '\'') {
        literal += '\''
        index += 2
        continue
      }
      quoted = !quoted
      index++
      continue
    }
    if (!quoted && /[A-Z]/i.test(character)) {
      if (literal) {
        parts.push({ type: 'literal', value: literal })
        literal = ''
      }
      let end = index + 1
      while (pattern[end] === character)
        end++
      const field = pattern.slice(index, end)
      if (/^(?:G+|y+|Y+|M+|L+|w+|W+|D+|d+|Q+|q+|F+|E+|c+|u+)$/.test(field))
        parts.push({ type: 'field', value: field })
      else
        literal += field
      index = end
      continue
    }
    literal += character
    index++
  }
  if (literal)
    parts.push({ type: 'literal', value: literal })
  return parts
}

function datePatternFieldType(token: string): 'year' | 'weekYear' | 'month' | 'day' | 'era' | 'weekday' | 'week' | 'dayNumberOfWeek' | 'quarter' | 'ignored' | undefined {
  if (token[0] === 'y')
    return 'year'
  if (token[0] === 'Y')
    return 'weekYear'
  if (token[0] === 'M' || token[0] === 'L')
    return 'month'
  if (token[0] === 'w')
    return 'week'
  if (token[0] === 'W' || token[0] === 'D' || token[0] === 'F')
    return 'ignored'
  if (token[0] === 'd')
    return 'day'
  if (token[0] === 'Q' || token[0] === 'q')
    return 'quarter'
  if (token[0] === 'G')
    return 'era'
  if (token[0] === 'E' || token[0] === 'c')
    return 'weekday'
  if (token[0] === 'u')
    return 'dayNumberOfWeek'
  return undefined
}

function escapePatternLiteral(value: string) {
  return value.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
}

function normalizeDateText(value: string) {
  return value.replace(/[.\s]/g, '').toLocaleLowerCase(locale.value)
}

function getUi5DateFormatLocaleData() {
  const baseName = locale.value.replace(/-/g, '_')
  const candidates = baseName.split('_').map((_, index, parts) => parts.slice(0, parts.length - index).join('_'))
  for (const candidate of candidates) {
    const data = ui5DateFormatLocaleData[candidate as keyof typeof ui5DateFormatLocaleData]
    if (data)
      return data
  }
  return ui5DateFormatLocaleData.en
}

function firstLocaleText(value: unknown): string | undefined {
  if (typeof value === 'string')
    return value
  return Array.isArray(value) && typeof value[0] === 'string' ? value[0] : undefined
}

function getCldrDateLabel(token: string, index: number): string {
  const data = getUi5DateFormatLocaleData()
  if (token[0] === 'M' || token[0] === 'L') {
    const width = token.length === 3 ? 'abbreviated' : token.length === 4 ? 'wide' : 'narrow'
    const context = token[0] === 'L' ? 'standAlone' : 'format'
    return firstLocaleText(data.months[context]?.[width]?.[index]) ?? firstLocaleText(data.months.format?.[width]?.[index]) ?? ''
  }
  const width = token.length < 4 ? 'abbreviated' : token.length === 4 ? 'wide' : token.length === 5 ? 'narrow' : 'short'
  const context = token[0] === 'c' ? 'standAlone' : 'format'
  return firstLocaleText(data.days[context][width]?.[index])
    ?? firstLocaleText(data.days.format[width]?.[index])
    ?? new Intl.DateTimeFormat(locale.value, { weekday: width === 'wide' ? 'long' : width === 'narrow' ? 'narrow' : 'short', timeZone: 'UTC' }).format(makeUtcDate(2023, 0, index + 1))
}

function getCldrQuarterLabel(token: string, quarter: number): string {
  const data = getUi5DateFormatLocaleData()
  const width = token.length === 3 ? 'abbreviated' : token.length === 4 ? 'wide' : token.length > 4 ? 'narrow' : undefined
  if (!width)
    return new Intl.NumberFormat(locale.value, { useGrouping: false, minimumIntegerDigits: token.length }).format(quarter + 1)
  const context = token[0] === 'q' ? 'standAlone' : 'format'
  return data.quarters[context][width][quarter] ?? data.quarters.format[width][quarter] ?? ''
}

function getCldrCalendarWeekPattern(token: string): string {
  const style = token.length === 3 ? 'narrow' : 'wide'
  return getUi5DateFormatLocaleData().calendarWeek?.[style]
    ?? ui5DateFormatLocaleData.en.calendarWeek?.[style]
    ?? (style === 'narrow' ? 'W {0}' : 'Week {0}')
}

function dateWeekStart(year: number) {
  const { firstDay, minimalDays } = localeWeekConfiguration.value
  const januaryFirst = makeUtcDate(year, 0, 1)
  const daysBeforeFirstWeek = (januaryFirst.getUTCDay() - firstDay + 7) % 7
  const start = makeUtcDate(year, 0, 1 - daysBeforeFirstWeek)
  return 7 - daysBeforeFirstWeek < minimalDays
    ? makeUtcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 7)
    : start
}

function getDateWeek(date: Date) {
  const { firstDay } = localeWeekConfiguration.value
  const daysSinceWeekStart = (date.getUTCDay() - firstDay + 7) % 7
  const weekStart = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - daysSinceWeekStart)
  let year = date.getUTCFullYear()
  if (weekStart < dateWeekStart(year))
    year--
  else if (weekStart >= dateWeekStart(year + 1))
    year++
  const week = Math.floor((weekStart.getTime() - dateWeekStart(year).getTime()) / 604_800_000) + 1
  return { year, week }
}

function resolveDateFormatYear(year: number, yearText?: string) {
  if (!yearText || yearText.length > 2)
    return year
  const currentYear = new Date().getFullYear()
  const currentCentury = Math.floor(currentYear / 100) * 100
  const candidate = currentCentury + year
  const difference = candidate - currentYear
  if (difference < -70)
    return candidate + 100
  if (difference < 30)
    return candidate
  return candidate - 100
}

function formatExtendedValueFormat(date: Date, pattern: string) {
  return tokenizeDatePattern(pattern).map(({ type, value }) => {
    if (type === 'literal')
      return value
    const length = value.length
    const fieldType = datePatternFieldType(value)
    if (fieldType === 'ignored')
      return ''
    switch (fieldType) {
      case 'year': {
        const year = date.getUTCFullYear()
        const raw = length === 2
          ? String(year).slice(-2)
          : String(year).padStart(length === 1 && year < 100 ? 4 : length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'weekYear': {
        const year = getDateWeek(date).year
        const raw = length === 2 ? String(year).slice(-2) : String(year).padStart(length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'week': {
        const week = getDateWeek(date).week
        if (length >= 3) {
          const localizedWeek = new Intl.NumberFormat(locale.value, { useGrouping: false, minimumIntegerDigits: 2 }).format(week)
          return getCldrCalendarWeekPattern(value).replace('{0}', localizedWeek)
        }
        const raw = String(week).padStart(length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'month': {
        if (length >= 3) {
          return getCldrDateLabel(value, date.getUTCMonth())
        }
        const raw = String(date.getUTCMonth() + 1).padStart(length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'day': {
        const raw = String(date.getUTCDate()).padStart(length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'era': {
        const era = length >= 5 ? 'narrow' : length === 4 ? 'long' : 'short'
        return new Intl.DateTimeFormat(locale.value, { era, timeZone: 'UTC' }).format(date)
      }
      case 'weekday': {
        return getCldrDateLabel(value, date.getUTCDay())
      }
      case 'dayNumberOfWeek': {
        const weekInfo = localeWeekConfiguration.value
        const dayNumber = (date.getUTCDay() - weekInfo.firstDay + 7) % 7 + 1
        const raw = String(dayNumber).padStart(length, '0')
        return new Intl.NumberFormat(locale.value, { useGrouping: false }).format(Number(raw)).padStart(length, '0')
      }
      case 'quarter': {
        const quarter = Math.floor(date.getUTCMonth() / 3)
        return getCldrQuarterLabel(value, quarter)
      }
      default: return value
    }
  }).join('')
}

function parseExtendedValueFormat(value: string, pattern: string) {
  type FieldType = Exclude<ReturnType<typeof datePatternFieldType>, undefined | 'ignored'>
  const fields: Array<{ type: FieldType, token: string }> = []
  let expression = '^\\s*'
  for (const part of tokenizeDatePattern(pattern)) {
    if (part.type === 'literal') {
      expression += escapePatternLiteral(part.value)
      continue
    }
    const type = datePatternFieldType(part.value)
    if (!type) {
      expression += escapePatternLiteral(part.value)
      continue
    }
    if (type === 'ignored')
      continue
    fields.push({ type, token: part.value })
    if ((type === 'month' && part.value.length >= 3) || (type === 'quarter' && part.value.length >= 3) || type === 'era' || type === 'weekday') {
      expression += '([\\p{L}\\p{M}\\p{N}. ]+)'
    }
    else if (type === 'week' && part.value.length >= 3) {
      const [before, after = ''] = getCldrCalendarWeekPattern(part.value).split('{0}')
      expression += `${escapePatternLiteral(before)}([\\p{N}]+)${escapePatternLiteral(after)}`
    }
    else {
      expression += part.value.length === 2 ? '([\\p{N}]{2})' : '([\\p{N}]{1,4})'
    }
  }
  const matched = new RegExp(`${expression}\\s*$`, 'iu').exec(value)
  if (!matched)
    return undefined
  const parsed: Partial<Record<DatePartName, number>> = {}
  let era: string | undefined
  let yearText: string | undefined
  let weekYear: number | undefined
  let weekYearText: string | undefined
  let week: number | undefined
  let quarter: number | undefined
  let dayNumberOfWeek: number | undefined
  let weekdayIndex: number | undefined
  fields.forEach(({ type, token }, index) => {
    const part = matched[index + 1]!
    if (type === 'era') {
      era = part
    }
    else if (type === 'weekday') {
      const normalized = normalizeDateText(part)
      weekdayIndex = Array.from({ length: 7 }, (_, day) => day).find(day => normalizeDateText(getCldrDateLabel(token, day)) === normalized)
    }
    else if (type === 'month' && token.length >= 3) {
      const normalized = normalizeDateText(part)
      parsed.month = Array.from({ length: 12 }, (_, month) => month).find((month) => {
        return normalizeDateText(getCldrDateLabel(token, month)) === normalized
      })
      if (parsed.month !== undefined)
        parsed.month++
    }
    else if (type === 'quarter') {
      if (token.length < 3) {
        quarter = Number(localizedDigitsToAscii(part)) - 1
      }
      else {
        const normalized = normalizeDateText(part)
        quarter = Array.from({ length: 4 }, (_, value) => value).find(value => normalizeDateText(getCldrQuarterLabel(token, value)) === normalized)
      }
    }
    else if (type === 'weekYear') {
      weekYear = Number(localizedDigitsToAscii(part))
      weekYearText = part
    }
    else if (type === 'week') {
      week = Number(localizedDigitsToAscii(part))
    }
    else if (type === 'dayNumberOfWeek') {
      dayNumberOfWeek = Number(localizedDigitsToAscii(part))
    }
    else if (type === 'year') {
      parsed.year = Number(localizedDigitsToAscii(part))
      yearText = part
    }
    else {
      parsed[type as DatePartName] = Number(localizedDigitsToAscii(part))
    }
  })
  if (fields.some(({ type, token }) => type === 'month' && token.length >= 3) && parsed.month === undefined)
    return undefined
  if (fields.some(({ type, token }) => type === 'quarter' && token.length >= 3) && quarter === undefined)
    return undefined
  if (fields.some(({ type }) => type === 'weekday') && weekdayIndex === undefined)
    return undefined
  if (parsed.month === 0 || parsed.day === 0 || (parsed.year === undefined && parsed.month === undefined && parsed.day === undefined && week === undefined && quarter === undefined))
    return undefined
  if (era) {
    const positiveEra = new Intl.DateTimeFormat(locale.value, { era: 'short', timeZone: 'UTC' }).format(makeUtcDate(2024, 0, 1))
    if (normalizeDateText(era) !== normalizeDateText(positiveEra))
      return undefined
  }
  if (quarter !== undefined && (quarter < 0 || quarter > 3))
    return undefined
  if (week !== undefined && (week < 1 || week > 53))
    return undefined
  if (dayNumberOfWeek !== undefined && (dayNumberOfWeek < 1 || dayNumberOfWeek > 7))
    return undefined

  const year = parsed.year === undefined ? 1970 : resolveDateFormatYear(parsed.year, yearText)
  if (weekYear !== undefined)
    weekYear = resolveDateFormatYear(weekYear, weekYearText)
  if (parsed.month === undefined && quarter !== undefined) {
    parsed.month = quarter * 3 + 1
    parsed.day ??= 1
  }

  let date: Date
  if (week !== undefined && parsed.month === undefined && parsed.day === undefined) {
    const targetWeekYear = weekYear ?? (parsed.year === undefined ? 1970 : year)
    const { firstDay } = localeWeekConfiguration.value
    const weekdayOffset = dayNumberOfWeek !== undefined
      ? dayNumberOfWeek - 1
      : weekdayIndex !== undefined
        ? (weekdayIndex - firstDay + 7) % 7
        : 0
    const weekStart = dateWeekStart(targetWeekYear)
    date = makeUtcDate(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + (week - 1) * 7 + weekdayOffset)
    const actualWeek = getDateWeek(date)
    if (actualWeek.year !== targetWeekYear || actualWeek.week !== week)
      return undefined
  }
  else {
    const month = parsed.month ?? 1
    const day = parsed.day ?? 1
    date = makeUtcDate(year, month - 1, day)
  }
  if ((parsed.month !== undefined && date.getUTCMonth() !== parsed.month - 1)
    || (parsed.day !== undefined && date.getUTCDate() !== parsed.day)
    || (parsed.year !== undefined && date.getUTCFullYear() !== year)) {
    return undefined
  }
  if (weekdayIndex !== undefined && date.getUTCDay() !== weekdayIndex)
    return undefined
  if (dayNumberOfWeek !== undefined) {
    const { firstDay } = localeWeekConfiguration.value
    if ((date.getUTCDay() - firstDay + 7) % 7 + 1 !== dayNumberOfWeek)
      return undefined
  }
  return date
}

function formatWithPattern(date: Date, pattern: string) {
  if (/[LGE'YwWDQqFcu]/.test(pattern))
    return formatExtendedValueFormat(date, pattern)
  const tokens = /yyyy|yy|y|MMMM|MMM|MM|M|dd|d/g
  return pattern.replace(tokens, (token) => {
    switch (token) {
      case 'yyyy': return String(date.getUTCFullYear()).padStart(4, '0')
      case 'yy': return String(date.getUTCFullYear()).slice(-2)
      case 'y': return String(date.getUTCFullYear())
      case 'MMMM': return monthName(date.getUTCMonth())
      case 'MMM': return monthName(date.getUTCMonth(), 'short')
      case 'MM': return String(date.getUTCMonth() + 1).padStart(2, '0')
      case 'M': return String(date.getUTCMonth() + 1)
      case 'dd': return String(date.getUTCDate()).padStart(2, '0')
      default: return String(date.getUTCDate())
    }
  })
}

function formatWithDisplayPattern(date: Date, pattern: string) {
  const parts = calendarParts(date)
  const tokens = /yyyy|yy|y|MMMM|MMM|MM|M|dd|d/g
  return pattern.replace(tokens, (token) => {
    switch (token) {
      case 'yyyy': return parts.year.padStart(4, '0')
      case 'yy': return parts.year.slice(-2)
      case 'y': return parts.year
      case 'MMMM': return calendarMonthName(date, 'long')
      case 'MMM': return calendarMonthName(date, 'short')
      case 'MM': return parts.month.padStart(2, '0')
      case 'M': return parts.month
      case 'dd': return parts.day.padStart(2, '0')
      default: return parts.day
    }
  })
}

function formatDate(date?: Date) {
  if (!date)
    return ''
  if (dateTimeMode.value && dateTimeTimezoneBound.value) {
    const timezoneDate = toDateValue(date)
    return formatUi5DateTimeValue(date, dateTimeFormat.value, locale.value, displayCalendarName.value, dateTimeTimeZone.value, timezoneDate ?? undefined)
  }
  if (activeBoundValueType())
    return formatModelValue(date)
  if (dateTimeMode.value)
    return formatUi5DateTimeValue(date, dateTimeFormat.value, locale.value, displayCalendarName.value, dateTimeTimeZone.value)
  if (['short', 'medium', 'long', 'full'].includes(displayFormat.value)) {
    return new Intl.DateTimeFormat(locale.value, {
      dateStyle: displayFormat.value as Intl.DateTimeFormatOptions['dateStyle'],
      calendar: displayCalendarName.value,
      timeZone: 'UTC',
    }).format(date)
  }
  return formatWithDisplayPattern(date, displayFormat.value)
}

function parseDateParts(value: string, parts: Array<{ type: string, value: string }>) {
  let expression = '^\\s*'
  const fields: Array<DatePartName | 'era'> = []
  const sampleMonth = parts.find(part => part.type === 'month')?.value ?? ''
  const monthIsText = /\p{L}/u.test(sampleMonth)

  for (const part of parts) {
    if (part.type === 'literal') {
      expression += part.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
    else if (part.type === 'year' || part.type === 'day' || part.type === 'month' || part.type === 'era') {
      fields.push(part.type)
      expression += (part.type === 'month' && monthIsText) || part.type === 'era' ? '([\\p{L}\\p{M}\\p{N}.]+)' : '([\\p{N}]{1,4})'
    }
    else {
      expression += part.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
  }

  const match = new RegExp(`${expression}\\s*$`, 'iu').exec(value.trim())
  if (!match)
    return undefined

  const parsed: Partial<Record<DatePartName, number>> = {}
  let monthText: string | undefined
  let era: string | undefined
  fields.forEach((field, index) => {
    const part = match[index + 1]
    if (field === 'era') {
      era = part
      return
    }
    if (field === 'month' && monthIsText) {
      monthText = part.replace(/\.$/, '')
      return
    }
    parsed[field] = Number(localizedDigitsToAscii(part))
  })

  if (monthText && parsed.year !== undefined)
    parsed.month = calendarMonthForText(monthText, parsed.year, era)

  if (parsed.year === undefined || parsed.month === undefined || parsed.day === undefined || !parsed.month)
    return undefined
  if (displayCalendarName.value === 'gregory' && parsed.year < 100)
    parsed.year += parsed.year < 50 ? 2000 : 1900
  return resolveCalendarDate(parsed.year, parsed.month, parsed.day, era)
}

function parseRelativeInputDate(value: string) {
  const normalized = value
    .replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .trim()
    .toLocaleLowerCase(locale.value)
  for (const entry of getUi5DateFormatLocaleData().relativePatterns) {
    const expression = `^\\s*${entry.pattern.split('{0}').map(escapePatternLiteral).join('([\\p{N}]+)')}\\s*$`
    const match = new RegExp(expression, 'iu').exec(normalized)
    if (!match)
      continue
    const relativeEntry = entry as { value?: number, sign?: number }
    const difference = relativeEntry.value ?? Number(localizedDigitsToAscii(match[1] ?? '')) * (relativeEntry.sign ?? 1)
    const date = new Date()
    switch (entry.scale) {
      case 'second':
        date.setSeconds(date.getSeconds() + difference)
        break
      case 'minute':
        date.setMinutes(date.getMinutes() + difference)
        break
      case 'hour':
        date.setHours(date.getHours() + difference)
        break
      case 'day':
        date.setDate(date.getDate() + difference)
        break
      case 'week':
        date.setDate(date.getDate() + difference * 7)
        break
      case 'month':
        date.setMonth(date.getMonth() + difference)
        break
      case 'quarter':
        date.setMonth(date.getMonth() + difference * 3)
        break
      case 'year':
        date.setFullYear(date.getFullYear() + difference)
        break
    }
    return makeUtcDate(date.getFullYear(), date.getMonth(), date.getDate())
  }
}

function parseInputDate(value: string) {
  if (!value.trim())
    return undefined
  if (dateTimeMode.value) {
    return parseUi5DateTimeValue(value, boundValueTypePattern() || dateTimeFormat.value, locale.value, displayCalendarName.value, resolveCalendarDate, calendarMonthForText)
  }
  const relativeDate = parseRelativeInputDate(value)
  if (relativeDate)
    return relativeDate
  if (activeBoundValueType())
    return parseModelValue(value)

  if (['short', 'medium', 'long', 'full'].includes(displayFormat.value)) {
    const reference = makeUtcDate(2006, 10, 22)
    const parts = new Intl.DateTimeFormat(locale.value, {
      dateStyle: displayFormat.value as Intl.DateTimeFormatOptions['dateStyle'],
      calendar: displayCalendarName.value,
      timeZone: 'UTC',
    }).formatToParts(reference)
    return parseDateParts(value, parts) ?? valueToDate(value.trim())
  }

  const tokens = /GGGGG|GGGG|GGG|GG|G|yyyy|yy|y|MMMM|MMM|MM|M|dd|d/g
  let expression = '^\\s*'
  const fields: Array<{ type: DatePartName | 'era', token: string }> = []
  let lastIndex = 0
  let tokenMatch: RegExpExecArray | null
  while (true) {
    tokenMatch = tokens.exec(displayFormat.value)
    if (!tokenMatch)
      break
    if (tokenMatch.index > lastIndex)
      expression += displayFormat.value.slice(lastIndex, tokenMatch.index).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const token = tokenMatch[0]
    const type = token.includes('G') ? 'era' : token.includes('y') ? 'year' : token.includes('M') ? 'month' : 'day'
    fields.push({ type, token })
    expression += type === 'era' || (type === 'month' && (token === 'MMM' || token === 'MMMM'))
      ? '([\\p{L}\\p{M}.]+)'
      : '([\\p{N}]{1,4})'
    lastIndex = tokenMatch.index + token.length
  }
  if (lastIndex < displayFormat.value.length)
    expression += displayFormat.value.slice(lastIndex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  const match = new RegExp(`${expression}\\s*$`, 'iu').exec(value.trim())
  if (!match)
    return valueToDate(value.trim())

  const parsed: Partial<Record<DatePartName, number>> = {}
  let era: string | undefined
  let monthText: string | undefined
  fields.forEach(({ type, token }, index) => {
    const part = match[index + 1]
    if (type === 'era') {
      era = part
      return
    }
    if (type === 'month' && (token === 'MMM' || token === 'MMMM')) {
      monthText = part.replace(/\.$/, '')
      return
    }
    parsed[type] = Number(localizedDigitsToAscii(part))
  })

  if (monthText && parsed.year !== undefined)
    parsed.month = calendarMonthForText(monthText, parsed.year, era)

  if (parsed.year === undefined || parsed.month === undefined || parsed.day === undefined || !parsed.month)
    return valueToDate(value.trim())
  if (displayCalendarName.value === 'gregory' && parsed.year < 100)
    parsed.year += parsed.year < 50 ? 2000 : 1900
  return resolveCalendarDate(parsed.year, parsed.month, parsed.day, era)
}

const minValue = computed(() => valueToDate(minDateProperty.value) ? dateToValue(valueToDate(minDateProperty.value)!) : '')
const maxValue = computed(() => valueToDate(maxDateProperty.value) ? dateToValue(valueToDate(maxDateProperty.value)!) : '')
const minBound = computed(() => minValue.value && maxValue.value && minValue.value > maxValue.value ? maxValue.value : minValue.value || '0001-01-01')
const maxBound = computed(() => minValue.value && maxValue.value && minValue.value > maxValue.value ? minValue.value : maxValue.value || '9999-12-31')
const highZoomValidation = computed(() => {
  const date = highZoomDate.value
  const parts = numericCalendarParts(date)
  const minimum = numericCalendarParts(valueToDate(minBound.value)!)
  const maximum = numericCalendarParts(valueToDate(maxBound.value)!)
  const yearInvalid = highZoomYearVisible.value && (parts.year < minimum.year || parts.year > maximum.year)
  const monthInvalid = highZoomMonthVisible.value && !yearInvalid
    && ((parts.year === minimum.year && parts.month < minimum.month) || (parts.year === maximum.year && parts.month > maximum.month))
  const dayInvalid = highZoomDayVisible.value && !yearInvalid && !monthInvalid
    && ((parts.year === minimum.year && parts.month === minimum.month && parts.day < minimum.day)
      || (parts.year === maximum.year && parts.month === maximum.month && parts.day > maximum.day))
  const yearText = getUi5SapMMessage(locale.value, 'DATEPICKER_HZ_YEAR_OUT_OF_RANGE')
    .replace('{0}', String(minimum.year))
    .replace('{1}', String(maximum.year))
  return {
    yearInvalid,
    monthInvalid,
    dayInvalid,
    yearText,
    monthText: getUi5SapMMessage(locale.value, 'DATEPICKER_HZ_MONTH_OUT_OF_RANGE'),
    dayText: getUi5SapMMessage(locale.value, 'DATEPICKER_HZ_DAY_OUT_OF_RANGE'),
  }
})
const highZoomYearBounds = computed(() => {
  const currentYear = highZoomParts.value.year
  const minimumDate = valueToDate(minBound.value)!
  const maximumDate = valueToDate(maxBound.value)!
  return {
    min: minimumDate.getUTCFullYear() > 1 ? numericCalendarParts(minimumDate).year : currentYear - 200,
    max: maximumDate.getUTCFullYear() < 9999 ? numericCalendarParts(maximumDate).year : currentYear + 200,
  }
})
const highZoomYearOptions = computed(() => Array.from({ length: 8 }, (_, index) => {
  const year = highZoomYearRangeStart.value + index
  const date = resolveHighZoomDate(year, 1, 1, highZoomParts.value.era)
  return { year, date, disabled: year < highZoomYearBounds.value.min || year > highZoomYearBounds.value.max || !date, selected: year === highZoomParts.value.year }
}))
const highZoomYearRows = computed(() => Array.from({ length: 4 }, (_, index) => highZoomYearOptions.value.slice(index * 2, index * 2 + 2)))
const highZoomYearFocus = computed(() => highZoomYearOptions.value.find(option => option.selected && !option.disabled)?.year
  ?? highZoomYearOptions.value.find(option => !option.disabled)?.year)
const highZoomYearRangeLabel = computed(() => `${highZoomYearRangeStart.value} - ${highZoomYearRangeStart.value + 7}`)
function isDateWithinBounds(date: Date) {
  const minimum = valueToDate(minBound.value)!
  const maximum = valueToDate(maxBound.value)!
  return date.getTime() >= minimum.getTime() && date.getTime() <= maximum.getTime()
}
function isDateTimeWithinBounds(date: Date) {
  if (!dateTimeMode.value)
    return isDateWithinBounds(date)
  const minimum = valueToDate(minDateProperty.value) ?? makeUtcDate(1, 0, 1)
  const maximum = valueToDate(maxDateProperty.value) ?? makeUtcDate(9999, 11, 31)
  if (maxDateProperty.value === undefined || maxDateProperty.value === null)
    maximum.setUTCHours(23, 59, 59, 999)
  return date.getTime() >= minimum.getTime() && date.getTime() <= maximum.getTime()
}
const canConfirmDateSelection = computed(() => {
  const selectedDate = draftDate.value ?? getSelectedDate()
  if (!selectedDate)
    return false
  return dateTimeMode.value
    ? isDateTimeWithinBounds(withDraftTime(selectedDate))
    : isDateWithinBounds(selectedDate)
})
function clampDateToBounds(date: Date) {
  const minimum = valueToDate(minBound.value)!
  const maximum = valueToDate(maxBound.value)!
  return date < minimum ? minimum : date > maximum ? maximum : date
}
function invalidateSelectedDateOutsideBounds(changedBound?: 'minDate' | 'maxDate') {
  const selectedDate = getSelectedDate()
  const selectedDateValue = dateValueProperty.value
  const boundValue = changedBound === 'minDate' ? minDateProperty.value : maxDateProperty.value
  const outsideChangedBound = changedBound && isDateObject(selectedDateValue) && isDateObject(boundValue)
    ? changedBound === 'minDate'
      ? selectedDateValue.getTime() < boundValue.getTime()
      : selectedDateValue.getTime() > boundValue.getTime()
    : false
  if (selectedDate && (outsideChangedBound || !isDateTimeWithinBounds(selectedDate)))
    validValue.value = false
}
const todayValue = computed(() => {
  const now = new Date()
  return dateToValue(makeUtcDate(now.getFullYear(), now.getMonth(), now.getDate()))
})
const selectedValue = computed(() => {
  const date = getSelectedDate()
  return date ? dateToValue(date) : ''
})
const displayedSelectedValue = computed(() => isOpen.value && showPickerFooter.value
  ? (draftDate.value ? dateToValue(draftDate.value) : '')
  : selectedValue.value)
const viewYear = computed(() => calendarParts(viewDate.value).year)
const viewMonthKey = computed(() => calendarMonthKey(viewDate.value))
const viewMonthLabel = computed(() => calendarMonthName(viewDate.value))
const weekConfiguration = computed(() => {
  switch (calendarWeekNumbering.value) {
    case 'ISO_8601': return { firstDay: 1, minimalDays: 4 }
    case 'MiddleEastern': return { firstDay: 6, minimalDays: 1 }
    case 'WesternTraditional': return { firstDay: 0, minimalDays: 1 }
    default: return localeWeekConfiguration.value
  }
})
const calendarWeekStart = computed(() => weekConfiguration.value.firstDay)
const weekdayLabels = computed(() => {
  const firstDay = calendarWeekStart.value
  return Array.from({ length: 7 }, (_, index) => {
    const date = makeUtcDate(2023, 0, 1 + (firstDay + index) % 7)
    return new Intl.DateTimeFormat(locale.value, { weekday: 'short', timeZone: 'UTC' }).format(date)
  })
})
const weekdayWideLabels = computed(() => {
  const firstDay = calendarWeekStart.value
  return Array.from({ length: 7 }, (_, index) => {
    const date = makeUtcDate(2023, 0, 1 + (firstDay + index) % 7)
    return new Intl.DateTimeFormat(locale.value, { weekday: 'long', timeZone: 'UTC' }).format(date)
  })
})
const weekHeaderLabel = computed(() => {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_WEEK')
})
const dayCells = computed(() => {
  const monthStart = startOfCalendarMonth(viewDate.value)
  const offset = (monthStart.getUTCDay() - calendarWeekStart.value + 7) % 7
  const gridStart = makeUtcDate(monthStart.getUTCFullYear(), monthStart.getUTCMonth(), monthStart.getUTCDate() - offset)
  const monthKey = calendarMonthKey(monthStart)
  return Array.from({ length: 42 }, (_, index) => {
    const date = makeUtcDate(gridStart.getUTCFullYear(), gridStart.getUTCMonth(), gridStart.getUTCDate() + index)
    const value = dateToValue(date)
    const special = specialDates.value.find(range => isSpecialDateInRange(date, range))
    const specialType = special?.type ?? 'None'
    const secondarySpecialType = special?.secondaryType ?? 'None'
    const activeLegendFilter = legendFilter.value
    const legendFiltersSpecialDates = Boolean(activeLegendFilter && (activeLegendFilter.type !== 'None' || activeLegendFilter.color))
    const visibleSpecial = special && (!legendFiltersSpecialDates || (specialType === activeLegendFilter?.type && (special.color?.toLowerCase() ?? '') === activeLegendFilter?.color)) ? special : undefined
    return {
      date,
      value,
      day: calendarParts(date).day,
      otherMonth: calendarMonthKey(date) !== monthKey,
      today: value === todayValue.value,
      selected: value === displayedSelectedValue.value,
      active: value === dateToValue(activeDate.value),
      secondaryDay: effectiveSecondaryCalendarType.value
        ? new Intl.DateTimeFormat(locale.value, { calendar: intlCalendarNames[effectiveSecondaryCalendarType.value], day: 'numeric', timeZone: 'UTC' }).format(date)
        : '',
      disabled: !isDateWithinBounds(date),
      weekend: specialType === 'Working' || secondarySpecialType === 'Working'
        ? false
        : specialType === 'NonWorking' || secondarySpecialType === 'NonWorking' || date.getUTCDay() === 0 || date.getUTCDay() === 6,
      special: visibleSpecial && { ...visibleSpecial, type: specialType !== 'None' ? specialType : undefined },
      label: displayDateFormatter({ dateStyle: 'full' }).format(date),
    }
  })
})
function weekNumber(date: Date) {
  const { minimalDays } = weekConfiguration.value
  const weekStart = (value: Date) => makeUtcDate(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate() - ((value.getUTCDay() - calendarWeekStart.value + 7) % 7))
  const firstWeekStart = (year: number) => {
    const jan1 = makeUtcDate(year, 0, 1)
    const start = weekStart(jan1)
    const daysInYear = 7 - ((jan1.getUTCDay() - calendarWeekStart.value + 7) % 7)
    return daysInYear < minimalDays ? makeUtcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 7) : start
  }
  const start = weekStart(date)
  let year = date.getUTCFullYear()
  let first = firstWeekStart(year)
  if (start < first) {
    first = firstWeekStart(--year)
  }
  else if (start >= firstWeekStart(year + 1)) {
    first = firstWeekStart(++year)
  }
  return Math.floor((start.getTime() - first.getTime()) / 604_800_000) + 1
}
const weekRows = computed(() => Array.from({ length: 6 }, (_, index) => {
  const days = dayCells.value.slice(index * 7, index * 7 + 7)
  return { days, number: days[0] ? weekNumber(days[0].date) : 0 }
}))
const monthOptions = computed(() => calendarMonthsInYear(viewDate.value).map((date, index, months) => {
  const nextMonth = months[index + 1] ?? addCalendarMonths(date, 1)
  const lastDay = makeUtcDate(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth(), nextMonth.getUTCDate() - 1)
  return {
    value: calendarMonthKey(date),
    date,
    label: calendarMonthName(date),
    selected: calendarMonthKey(viewDate.value) === calendarMonthKey(date),
    disabled: lastDay < valueToDate(minBound.value)! || date > valueToDate(maxBound.value)!,
  }
}))
const yearOptions = computed(() => {
  const currentYear = startOfCalendarYear(viewDate.value)
  return Array.from({ length: 20 }, (_, index) => addCalendarYears(currentYear, index - 10)).map((date, index, years) => {
    const nextYear = years[index + 1] ?? addCalendarYears(date, 1)
    const lastDay = makeUtcDate(nextYear.getUTCFullYear(), nextYear.getUTCMonth(), nextYear.getUTCDate() - 1)
    return {
      value: calendarYearKey(date),
      date,
      label: calendarYearName(date),
      selected: calendarYearKey(viewDate.value) === calendarYearKey(date),
      disabled: lastDay < valueToDate(minBound.value)! || date > valueToDate(maxBound.value)!,
    }
  })
})
const canNavigateCalendarPrevious = computed(() => {
  const minimum = valueToDate(minBound.value)!
  if (calendarView.value === 'days')
    return startOfCalendarMonth(viewDate.value) > startOfCalendarMonth(minimum)
  if (calendarView.value === 'months')
    return startOfCalendarYear(viewDate.value) > startOfCalendarYear(minimum)
  return yearOptions.value[0]!.date > startOfCalendarYear(minimum)
})
const canNavigateCalendarNext = computed(() => {
  const maximum = valueToDate(maxBound.value)!
  if (calendarView.value === 'days')
    return startOfCalendarMonth(viewDate.value) < startOfCalendarMonth(maximum)
  if (calendarView.value === 'months')
    return startOfCalendarYear(viewDate.value) < startOfCalendarYear(maximum)
  return yearOptions.value.at(-1)!.date < startOfCalendarYear(maximum)
})
function secondaryHeaderRangeLabel(field: 'month' | 'year', width: 'short' | 'long' | 'numeric') {
  const calendarType = effectiveSecondaryCalendarType.value
  if (!calendarType)
    return ''

  let firstDate = makeUtcDate(viewDate.value.getUTCFullYear(), viewDate.value.getUTCMonth(), 1)
  let lastDate = makeUtcDate(viewDate.value.getUTCFullYear(), viewDate.value.getUTCMonth() + 1, 0)
  if (field === 'year' && calendarView.value === 'years') {
    const firstYear = yearOptions.value[0]?.date
    const lastYear = yearOptions.value.at(-1)?.date
    if (firstYear && lastYear) {
      firstDate = new Date(firstYear)
      const nextYear = addCalendarYears(lastYear, 1)
      lastDate = makeUtcDate(nextYear.getUTCFullYear(), nextYear.getUTCMonth(), nextYear.getUTCDate() - 1)
    }
  }
  const formatter = new Intl.DateTimeFormat(locale.value, {
    calendar: intlCalendarNames[calendarType],
    [field]: width,
    timeZone: 'UTC',
  })
  return typeof formatter.formatRange === 'function'
    ? formatter.formatRange(firstDate, lastDate)
    : formatter.format(firstDate)
}
const headerYearLabel = computed(() => calendarView.value === 'years'
  ? `${yearOptions.value[0]?.label}–${yearOptions.value.at(-1)?.label}`
  : calendarYearName(viewDate.value))
const secondaryHeaderMonthLabel = computed(() => secondaryHeaderRangeLabel('month', 'short'))
const secondaryHeaderMonthAriaLabel = computed(() => secondaryHeaderRangeLabel('month', 'long'))
const secondaryHeaderYearLabel = computed(() => secondaryHeaderRangeLabel('year', 'numeric'))
const monthHeaderAccessibleName = computed(() => getUi5CalendarMessage(
  locale.value,
  'CALENDAR_HEADER_MONTH_BUTTON',
  [viewMonthLabel.value, secondaryHeaderMonthAriaLabel.value].filter(Boolean).join(', '),
))
const yearHeaderAccessibleName = computed(() => calendarView.value === 'years'
  ? [headerYearLabel.value, secondaryHeaderYearLabel.value].filter(Boolean).join(', ')
  : getUi5CalendarMessage(
      locale.value,
      'CALENDAR_HEADER_YEAR_BUTTON',
      [headerYearLabel.value, secondaryHeaderYearLabel.value].filter(Boolean).join(', '),
    ))

function updateValueStateMessagePosition() {
  const anchor = rootRef.value?.querySelector<HTMLElement>('.sapMInputBaseContentWrapper')
  const message = valueStateMessageRef.value
  if (!anchor || !message || typeof window === 'undefined')
    return
  const anchorRect = anchor.getBoundingClientRect()
  const messageRect = message.getBoundingClientRect()
  const left = Math.max(4, Math.min(anchorRect.left, window.innerWidth - messageRect.width - 4))
  const right = Math.max(4, Math.min(window.innerWidth - anchorRect.right, window.innerWidth - messageRect.width - 4))
  const below = anchorRect.bottom
  valueStateMessageIsBottom.value = below + messageRect.height <= window.innerHeight - 4 || below < anchorRect.top
  const top = valueStateMessageIsBottom.value
    ? below
    : Math.max(4, anchorRect.top - messageRect.height)
  valueStateMessagePosition.value = { left, right, top }
}

function onValueStateMessagePointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  if (target && (rootRef.value?.contains(target) || valueStateMessageRef.value?.contains(target)))
    return
  closeValueStateMessage()
}

function onValueStateMessageScroll() {
  closeValueStateMessage()
}

function attachValueStateMessageListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.addEventListener('pointerdown', onValueStateMessagePointerDown, true)
  window.addEventListener('resize', updateValueStateMessagePosition)
  window.addEventListener('scroll', onValueStateMessageScroll, true)
}

function detachValueStateMessageListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.removeEventListener('pointerdown', onValueStateMessagePointerDown, true)
  window.removeEventListener('resize', updateValueStateMessagePosition)
  window.removeEventListener('scroll', onValueStateMessageScroll, true)
}

function openValueStateMessage() {
  if (!visible.value || !activeValueState.value || !showValueStateMessage.value || isOpen.value)
    return
  if (!valueStateMessageOpen.value) {
    valueStateMessageOpen.value = true
    attachValueStateMessageListeners()
  }
  nextTick(updateValueStateMessagePosition)
}

function closeValueStateMessage() {
  if (!valueStateMessageOpen.value)
    return
  valueStateMessageOpen.value = false
  detachValueStateMessageListeners()
}

function updatePopupPosition() {
  if (phoneMode.value) {
    popupPosition.value = { left: 0, top: 0 }
    return
  }
  const anchor = popupAnchor.value ?? rootRef.value
  if (!anchor || typeof window === 'undefined')
    return
  const rect = anchor.getBoundingClientRect()
  const compact = document.documentElement.classList.contains('sapUiSizeCompact') || document.body.classList.contains('sapUiSizeCompact')
  const popupRect = popupRef.value?.getBoundingClientRect()
  const width = Math.min(popupRect?.width || (compact ? 274 : 322), window.innerWidth)
  const height = Math.max(popupRect?.height || 0, compact ? 282 : calendarView.value === 'days' ? 390 : 340)
  const below = window.innerHeight - rect.bottom
  const above = rect.top
  const placeBelow = below >= height || (above < height && below >= above)
  const preferredTop = placeBelow ? rect.bottom + 1 : rect.top - height - 1
  const rightAlignedLeft = window.innerWidth - width - 1
  const preferredLeft = localeIsRtl.value
    ? rect.right - width
    : width > rect.width && window.innerWidth - rect.right < width ? rightAlignedLeft : rect.left
  popupPosition.value = {
    left: Math.min(Math.max(0, preferredLeft), Math.max(0, window.innerWidth - width)),
    top: Math.max(0, Math.min(preferredTop, window.innerHeight - height)),
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  if (phoneMode.value)
    return
  const target = event.target as Node | null
  if (target && (rootRef.value?.contains(target) || popupAnchor.value?.contains(target) || popupRef.value?.contains(target)))
    return
  closePicker()
}

function updateTimezonePopupPosition() {
  const anchor = timezoneLabelRef.value
  if (!anchor || typeof window === 'undefined')
    return
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(240, Math.max(0, window.innerWidth - 8))
  const left = Math.max(4, Math.min(rect.left, window.innerWidth - width - 4))
  const top = rect.bottom + 3 + 48 <= window.innerHeight ? rect.bottom + 3 : Math.max(4, rect.top - 51)
  timezonePopupPosition.value = { left, top }
}

function onTimezoneDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  if (target && (timezoneLabelRef.value?.contains(target) || timezonePopupRef.value?.contains(target)))
    return
  closeTimezonePopup()
}

function onTimezonePopupKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape')
    return
  event.preventDefault()
  closeTimezonePopup()
  timezoneLabelRef.value?.focus({ preventScroll: true })
}

function toggleTimezonePopup() {
  if (!dateTimeTimeZoneLabel.value)
    return
  timezonePopupOpen.value = !timezonePopupOpen.value
  if (timezonePopupOpen.value) {
    document.addEventListener('pointerdown', onTimezoneDocumentPointerDown, true)
    window.addEventListener('resize', updateTimezonePopupPosition)
    window.addEventListener('scroll', updateTimezonePopupPosition, true)
    nextTick(() => {
      updateTimezonePopupPosition()
      if (phoneMode.value)
        timezonePopupRef.value?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
    })
  }
  else {
    detachTimezonePopupListeners()
  }
}

function closeTimezonePopup() {
  timezonePopupOpen.value = false
  detachTimezonePopupListeners()
}

function closeTimezonePopupAndRestoreFocus() {
  closeTimezonePopup()
  timezoneLabelRef.value?.focus({ preventScroll: true })
}

function detachTimezonePopupListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.removeEventListener('pointerdown', onTimezoneDocumentPointerDown, true)
  window.removeEventListener('resize', updateTimezonePopupPosition)
  window.removeEventListener('scroll', updateTimezonePopupPosition, true)
}

function onWindowScroll() {
  if (!phoneMode.value)
    closePicker()
}

function dateTimeParts(date?: Date): Ui5DateTimeParts {
  if (date)
    return { hour: date.getUTCHours(), minute: date.getUTCMinutes(), second: date.getUTCSeconds() }
  const now = new Date()
  return { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() }
}

function withDraftTime(date: Date) {
  const result = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  result.setUTCHours(draftTime.value.hour, draftTime.value.minute, draftTime.value.second, 0)
  return result
}

function updateDraftTime(value: Ui5DateTimeParts) {
  draftTime.value = value
}

function selectDateTimeTab(tab: 'Cal' | 'Clk') {
  dateTimeTab.value = tab
  if (tab === 'Clk') {
    nextTick(() => {
      const suffix = highZoomActive.value ? '-dtpZoomTime-input-hour-inner' : '-Clocks-button-hour'
      document.getElementById(`${controlId.value}${suffix}`)?.focus()
    })
  }
}

function onDateTimeSwitcherSelection(event: Ui5SegmentedButtonSelectionChangeEvent) {
  const key = event.parameters.selectedKey
  if (key === 'Cal' || key === 'Clk')
    selectDateTimeTab(key)
}

function attachPopupListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
  window.addEventListener('resize', updatePopupPosition)
  window.addEventListener('scroll', onWindowScroll, true)
}

function detachPopupListeners() {
  if (typeof document === 'undefined' || typeof window === 'undefined')
    return
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  window.removeEventListener('resize', updatePopupPosition)
  window.removeEventListener('scroll', onWindowScroll, true)
}

function openPicker(opener?: HTMLElement | null) {
  if (!visible.value || !enabledState.value || !editableState.value || busyIndicatorVisible.value || blockedState.value || isOpen.value)
    return
  closeValueStateMessage()
  popupAnchor.value = opener ?? rootRef.value ?? null
  const selectedDate = getSelectedDate()
  const hasSelectableValue = Boolean(selectedDate && isDateTimeWithinBounds(selectedDate))
  if (dateTimeMode.value) {
    draftTime.value = dateTimeParts(selectedDate)
    dateTimeTab.value = 'Cal'
  }
  let focusDate = selectedDate && hasSelectableValue
    ? selectedDate
    : dateValueToDate(initialFocusedDateValue.value) ?? makeUtcDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
  focusDate = clampDateToBounds(focusDate)
  draftDate.value = dateTimeMode.value
    ? hasSelectableValue ? selectedDate ?? null : null
    : highZoomActive.value
      ? hasSelectableValue ? selectedDate ?? focusDate : focusDate
      : showFooter.value && hasSelectableValue ? selectedDate ?? null : null
  activeDate.value = focusDate
  viewDate.value = startOfCalendarMonth(focusDate)
  calendarView.value = initialCalendarView.value
  isOpen.value = true
  updatePopupPosition()
  attachPopupListeners()
  emit('open')
  api.fireEvent('open')
  nextTick(() => {
    updatePopupPosition()
    if (phoneMode.value)
      popupRef.value?.querySelector<HTMLElement>('.sapUiCalItem[tabindex="0"]')?.focus({ preventScroll: true })
    emitNavigate(true)
    emit('afterValueHelpOpen')
    api.fireEvent('afterValueHelpOpen')
  })
}

function resolveHighZoomDate(year: number, month: number, day: number, era: string) {
  const exact = resolveCalendarDate(year, month, day, era)
  if (exact)
    return exact
  const first = resolveCalendarDate(year, month, 1, era)
  if (!first)
    return undefined
  const monthKey = calendarMonthKey(first)
  let last = first
  for (let offset = 1; offset < 40; offset++) {
    const candidate = makeUtcDate(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate() + offset)
    if (calendarMonthKey(candidate) !== monthKey)
      break
    last = candidate
  }
  return day > numericCalendarParts(last).day ? last : undefined
}

function updateHighZoomDraft(date: Date | undefined) {
  if (!date)
    return
  draftDate.value = date
  activeDate.value = date
  viewDate.value = startOfCalendarMonth(date)
}

function onHighZoomYearChange(value: string) {
  if (!value.trim())
    return
  const year = Number(value)
  if (!Number.isInteger(year))
    return
  const parts = highZoomParts.value
  updateHighZoomDraft(resolveHighZoomDate(year, highZoomMonthVisible.value ? parts.month : 1, highZoomDayVisible.value ? parts.day : 1, parts.era))
}

function openHighZoomYearPicker() {
  const year = highZoomParts.value.year
  highZoomYearRangeStart.value = Math.max(1, Math.min(9992, year - 4))
  highZoomYearPickerOpen.value = true
  void nextTick(() => {
    const focusYear = highZoomYearFocus.value
    highZoomYearPickerRef.value?.querySelector<HTMLElement>(`[data-sap-year-start="${focusYear}0101"]`)?.focus()
  })
}

function changeHighZoomYearRange(direction: -1 | 1) {
  const { min, max } = highZoomYearBounds.value
  const middleYear = highZoomYearRangeStart.value + 4
  const nextMiddleYear = Math.max(min, Math.min(max, middleYear + direction * 8))
  highZoomYearRangeStart.value = Math.max(1, Math.min(9992, nextMiddleYear - 4))
}

function chooseHighZoomYear(year: number) {
  const parts = highZoomParts.value
  updateHighZoomDraft(resolveHighZoomDate(year, highZoomMonthVisible.value ? parts.month : 1, highZoomDayVisible.value ? parts.day : 1, parts.era))
  highZoomYearPickerOpen.value = false
}

function onHighZoomMonthChange(value: string) {
  const month = highZoomMonthOptions.value.find(option => option.key === value)
  if (!month)
    return
  const parts = numericCalendarParts(valueToDate(value)!)
  const currentDay = highZoomDayVisible.value ? highZoomParts.value.day : 1
  updateHighZoomDraft(resolveHighZoomDate(parts.year, parts.month, currentDay, parts.era))
}

function onHighZoomDayChange(value: string) {
  updateHighZoomDraft(valueToDate(value))
}

function onPhoneDialogKeydown(event: KeyboardEvent) {
  if (!phoneMode.value)
    return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    cancelDateSelection()
    return
  }
  if (event.key !== 'Tab')
    return
  const popup = popupRef.value
  if (!popup)
    return
  const focusable = [...popup.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')]
    .filter(element => !element.closest('[aria-hidden="true"]'))
  if (!focusable.length)
    return
  const first = focusable[0]!
  const last = focusable.at(-1)!
  if (event.shiftKey && (document.activeElement === first || !popup.contains(document.activeElement))) {
    event.preventDefault()
    last.focus()
  }
  else if (!event.shiftKey && (document.activeElement === last || !popup.contains(document.activeElement))) {
    event.preventDefault()
    first.focus()
  }
}

function syncOpenPickerViewToDisplayFormat() {
  if (!isOpen.value)
    return
  calendarView.value = initialCalendarView.value
  nextTick(() => {
    if (!isOpen.value)
      return
    const target = calendarView.value === 'days'
      ? '.sapUiCalItem[tabindex="0"]'
      : '[role="gridcell"][tabindex="0"]'
    popupRef.value?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true })
  })
}

function closePicker() {
  if (!isOpen.value)
    return
  closeValueStateMessage()
  isOpen.value = false
  draftDate.value = null
  detachPopupListeners()
  emit('close')
  api.fireEvent('close')
  nextTick(() => {
    emit('afterValueHelpClose')
    api.fireEvent('afterValueHelpClose')
  })
}

function focusAfterClose() {
  nextTick(() => {
    if (hideInput.value)
      popupAnchor.value?.focus?.()
    else
      inputRef.value?.focus()
  })
}

function openBy(domRef?: HTMLElement | null) {
  openPicker(domRef)
}

function currentDateLabel() {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_BTN_TODAY')
}

function calendarNavigationLabel(direction: 'previous' | 'next') {
  const key = calendarView.value === 'days'
    ? direction === 'previous' ? 'CALENDAR_BTN_PREV_MONTH_TITLE' : 'CALENDAR_BTN_NEXT_MONTH_TITLE'
    : calendarView.value === 'months'
      ? direction === 'previous' ? 'CALENDAR_BTN_PREV_YEAR_TITLE' : 'CALENDAR_BTN_NEXT_YEAR_TITLE'
      : direction === 'previous' ? 'CALENDAR_BTN_PREV_YEAR_RANGE_TITLE' : 'CALENDAR_BTN_NEXT_YEAR_RANGE_TITLE'
  return getUi5CalendarMessage(locale.value, key)
}

function emitNavigate(afterPopupOpened = false) {
  const firstDate = dayCells.value[0]?.date
  const lastDate = dayCells.value.at(-1)?.date
  if (!firstDate || !lastDate)
    return
  const event = {
    dateRange: { startDate: toDateValue(firstDate)!, endDate: toDateValue(lastDate)! },
    ...(afterPopupOpened ? { afterPopupOpened: true } : {}),
  }
  emit('navigate', event)
  api.fireEvent('navigate', event)
}

function validateBoundDate(propertyName: 'minDate' | 'maxDate', value: Date | null | undefined) {
  if (value == null)
    return null
  if (!isDateObject(value) || Number.isNaN(value.getTime()))
    throw new TypeError(`DatePicker ${propertyName} must be a valid Date or null`)
  const year = value.getFullYear()
  if (year < 1 || year > 9999)
    throw new RangeError(`DatePicker ${propertyName} must be between 0001-01-01 and 9999-12-31`)
  return value
}

function getBoundDate(property: typeof minDateProperty, effectiveValue: string) {
  if (!property.value)
    return null
  const effective = valueToDate(effectiveValue)
  if (!effective)
    return null
  const value = property.value
  const parsed = valueToDate(value)
  if (isDateObject(value) && parsed && specialDateDayValue(parsed) === specialDateDayValue(effective))
    return value
  return toDateValue(effective)
}

function normalizeEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event id must be a non-empty string')
  return eventId
}

function normalizeAssociationIds(value?: string | string[]) {
  return (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap(id => id.split(/\s+/u))
    .filter(Boolean)
}

function getAssociationId(value: Ui5DatePickerAssociation) {
  if (typeof value === 'string')
    return value
  if (value && typeof value.getId === 'function')
    return value.getId()
  throw new TypeError('DatePicker ARIA association must be a control, ID, or null')
}

function setAriaAssociation(kind: 'ariaLabelledBy' | 'ariaDescribedBy', value: string[]) {
  const next = [...value]
  if (kind === 'ariaLabelledBy') {
    ariaLabelledBy.value = next
    emit('update:ariaLabelledBy', [...next])
  }
  else {
    ariaDescribedBy.value = next
    emit('update:ariaDescribedBy', [...next])
  }
  return api
}

function addAriaAssociation(kind: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5DatePickerAssociation) {
  const id = getAssociationId(value)
  const current = kind === 'ariaLabelledBy' ? ariaLabelledBy.value : ariaDescribedBy.value
  setAriaAssociation(kind, [...current, id])
  return api
}

function removeAriaAssociation(kind: 'ariaLabelledBy' | 'ariaDescribedBy', value: Ui5DatePickerAssociation | number) {
  const current = kind === 'ariaLabelledBy' ? ariaLabelledBy.value : ariaDescribedBy.value
  const index = typeof value === 'number' ? value : current.indexOf(getAssociationId(value))
  if (index < 0 || index >= current.length)
    return null
  const next = [...current]
  const [removed] = next.splice(index, 1)
  setAriaAssociation(kind, next)
  return removed ?? null
}

function removeAllAriaAssociation(kind: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const current = kind === 'ariaLabelledBy' ? ariaLabelledBy.value : ariaDescribedBy.value
  const removed = [...current]
  setAriaAssociation(kind, [])
  return removed
}

function setFieldGroupIds(value: string[]) {
  if (!Array.isArray(value) || value.some(id => typeof id !== 'string'))
    throw new TypeError('DatePicker fieldGroupIds must be an array of strings')
  fieldGroupIds.value = [...value]
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}

function setVisible(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('DatePicker visible must be a boolean')
  if (value === visible.value)
    return api
  visible.value = value
  if (!value) {
    closePicker()
    closeValueStateMessage()
  }
  emit('update:visible', value)
  return api
}

function checkFieldGroupIds(value?: string | string[]) {
  const requested = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(requested))
    return requested.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
}

function getControlsByFieldGroupId(value?: string | string[]): Ui5FieldGroupControlHandle[] {
  const descendants = rootRef.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const groups = getFieldGroupIds()
    const requested = typeof value === 'string' ? (value ? value.split(',') : []) : value
    const matches = Array.isArray(requested) ? requested.every(id => groups.includes(id)) : groups.length > 0
    if (!matches)
      return []
    return [{
      getId: () => element.id,
      getDomRef: () => element,
      getFieldGroupIds,
      checkFieldGroupIds: (ids?: string | string[]) => {
        const checked = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
        return Array.isArray(checked) ? checked.every(id => getFieldGroupIds().includes(id)) : getFieldGroupIds().length > 0
      },
    }]
  })
}

function triggerValidateFieldGroup(ids: string[]) {
  const fieldGroups = [...ids]
  emit('validateFieldGroup', fieldGroups)
  api.fireEvent('validateFieldGroup', { fieldGroupIds: fieldGroups })
}

function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}

function isFocusable() {
  const focusTarget = api.getFocusDomRef()
  if (!focusTarget || !focusTarget.isConnected || !visible.value || !enabledState.value || blockedState.value || busyIndicatorVisible.value || focusTarget.disabled || focusTarget.tabIndex < 0 || focusTarget.closest('.sapUiHidden,[hidden],[inert]') || focusTarget.getAttribute('aria-disabled') === 'true')
    return false
  const view = focusTarget.ownerDocument.defaultView
  if (!view)
    return false
  for (let element: HTMLElement | null = focusTarget; element; element = element.parentElement) {
    const style = view.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
      return false
  }

  const intersection = (start: number, end: number, elementStart: number, elementEnd: number) => {
    if (elementStart > end || start > elementEnd)
      return undefined
    return [Math.max(start, elementStart), Math.min(end, elementEnd)] as const
  }
  let current: HTMLElement | null = focusTarget
  let intersectionX: readonly [number, number] | undefined
  let intersectionY: readonly [number, number] | undefined
  while (current && (!intersectionX || !intersectionY)) {
    const rect = current.getBoundingClientRect()
    intersectionX ??= intersection(0, view.innerWidth, rect.left, rect.right)
    intersectionY ??= intersection(0, view.innerHeight, rect.top, rect.bottom)
    current = current.parentElement
  }
  if (!intersectionX || !intersectionY)
    return false

  const document = focusTarget.ownerDocument
  const elements = document.elementsFromPoint?.(
    Math.floor((intersectionX[0] + intersectionX[1]) / 2),
    Math.floor((intersectionY[0] + intersectionY[1]) / 2),
  )
  if (!elements?.length)
    return true
  const focusIndex = elements.findIndex(element => element.contains(focusTarget))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return focusIndex !== -1 && (blockLayerIndex === -1 || focusIndex < blockLayerIndex)
}

function modelNameKey(modelName?: string) {
  if (modelName !== undefined && (typeof modelName !== 'string' || modelName === '' || modelName === 'null' || modelName === 'undefined'))
    throw new TypeError('ManagedObject model name must be omitted or a non-empty string')
  return modelName === 'default' ? '' : modelName ?? ''
}

function getModel(modelName?: string) {
  modelNameKey(modelName)
  return modelContext.getModel(modelName)
}

function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const key = modelNameKey(modelName)
  if (model != null && typeof model !== 'object' && typeof model !== 'function')
    throw new TypeError('ManagedObject model must be an object, null, or undefined')
  const ownModels = modelContext.getOwnModels()
  if ((model == null && !ownModels.has(key)) || (model != null && model === ownModels.get(key)))
    return api
  modelContext.setModel(model, key)
  api.fireEvent('modelContextChange', { modelName: key || undefined })
  return api
}

function hasModel(modelName?: string) {
  modelNameKey(modelName)
  return modelContext.hasModel(modelName)
}

function getOwnModels() {
  return modelContext.getOwnModels()
}

function getBindingContext(modelName?: string): Ui5ModelBindingContext | null | undefined {
  return getBindingContextByKey(modelNameKey(modelName))
}

function getBindingContextByKey(key: string): Ui5ModelBindingContext | null | undefined {
  if (nullBindingContexts.has(key))
    return null
  return ownBindingContexts.get(key) ?? modelContext.getBindingContext(key)
}

function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelNameKey(modelName)
  if (context != null && (typeof context !== 'object' || typeof context.getPath !== 'function'))
    throw new TypeError('ManagedObject binding context must provide getPath(), null, or undefined')
  const current = nullBindingContexts.has(key) ? null : ownBindingContexts.get(key) ?? modelContext.getBindingContext(key)
  if (context === null) {
    if (nullBindingContexts.has(key))
      return api
    nullBindingContexts.add(key)
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  else {
    if (!nullBindingContexts.has(key) && context === current)
      return api
    nullBindingContexts.delete(key)
    if (context) {
      ownBindingContexts.set(key, context)
      modelContext.setBindingContext(context, key)
    }
    else {
      ownBindingContexts.delete(key)
      modelContext.setBindingContext(undefined, key)
    }
  }
  api.fireEvent('modelContextChange', { modelName: key || undefined })
  for (const binding of propertyBindings.values()) {
    if (binding.modelName === key)
      binding.rebind?.()
  }
  for (const binding of aggregationBindings.values()) {
    if (binding.modelName === key)
      binding.rebind?.()
  }
  const objectBinding = objectBindings.get(key)
  if (objectBinding) {
    objectBinding.parentContext = context ?? undefined
    objectBinding.rebind?.()
  }
  return api
}

function normalizeObjectBindingInfo(bindingInfo: Ui5BindingInput): DatePickerObjectBindingInfo {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path')
  return info as DatePickerObjectBindingInfo
}

function resolveObjectBindingPath(info: DatePickerObjectBindingInfo, parentContext?: Ui5ModelBindingContext) {
  if (info.path.startsWith('/'))
    return info.path
  const parentPath = parentContext?.getPath()
  return parentPath ? `${parentPath.replace(/\/$/, '')}/${info.path}` : undefined
}

function updateObjectBindingContext(active: ActiveDatePickerObjectBinding, context: Ui5ModelBindingContext | undefined) {
  const key = active.modelName
  const previousContext = active.context
  const previousPath = active.context?.getPath()
  const nextPath = context?.getPath()
  active.context = context
  if (context) {
    nullBindingContexts.delete(key)
    ownBindingContexts.set(key, context)
    modelContext.setBindingContext(context, key)
  }
  else if (previousContext && ownBindingContexts.get(key) === previousContext) {
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  if (previousPath !== nextPath)
    api.fireEvent('modelContextChange', { modelName: key || undefined })
  if (previousPath !== nextPath) {
    for (const binding of propertyBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
    for (const binding of aggregationBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
  }
}

function disposeObjectBinding(active: ActiveDatePickerObjectBinding, clearContext = true) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const key = active.modelName
  if (clearContext && active.context && ownBindingContexts.get(key) === active.context) {
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  active.context = undefined
}

function bindObjectToModel(active: ActiveDatePickerObjectBinding, model: Ui5ModelInstance | undefined) {
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.staticContext = undefined
  active.resolvedPath = resolveObjectBindingPath(active.info, active.parentContext ?? undefined)
  if (!model) {
    updateObjectBindingContext(active, undefined)
    return
  }
  const bindingModel = model as {
    bindContext?: (path: string, parameters?: Record<string, unknown>, parentContext?: unknown) => Ui5BindingHandle
    bindObject?: (path: string, parameters?: Record<string, unknown>, parentContext?: unknown) => Ui5BindingHandle
    getContext?: (path: string) => Ui5ModelBindingContext
  }
  const nativeParentContext = active.parentContext && ((active.parentContext as { getBoundContext?: () => unknown }).getBoundContext?.() ?? active.parentContext)
  if (bindingModel.bindContext || bindingModel.bindObject) {
    const nativeBinding = bindingModel.bindContext?.(active.info.path, active.info.parameters, nativeParentContext)
      ?? bindingModel.bindObject?.(active.info.path, active.info.parameters, nativeParentContext)
    active.nativeBinding = nativeBinding
    nativeBinding?.attachChange?.(active.onChange)
  }
  else if (active.resolvedPath && bindingModel.getContext) {
    active.staticContext = bindingModel.getContext(active.resolvedPath)
  }
  const context = active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.staticContext
  updateObjectBindingContext(active, context)
}

function createObjectBindingAdapter(active: ActiveDatePickerObjectBinding): Ui5BindingHandle {
  const getContext = () => active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.context ?? active.staticContext
  return {
    getPath: () => active.info.path,
    getBoundContext: getContext,
    getObject: (path) => {
      const context = getContext()
      if (context?.getObject)
        return context.getObject(path)
      const model = modelContext.getModel(active.modelName) as { getProperty?: (path: string) => unknown } | undefined
      if (!active.resolvedPath)
        return undefined
      const objectPath = path ? `${active.resolvedPath.replace(/\/$/, '')}/${path.replace(/^\//, '')}` : active.resolvedPath
      return model?.getProperty?.(objectPath)
    },
    getValue: () => getContext()?.getObject?.(),
    attachChange: handler => active.nativeBinding?.attachChange?.(handler),
    detachChange: handler => active.nativeBinding?.detachChange?.(handler),
  }
}

function bindObject(bindingInfo: Ui5BindingInput) {
  const info = normalizeObjectBindingInfo(bindingInfo)
  const modelName = modelNameKey(info.model)
  unbindObject(modelName)
  const active: ActiveDatePickerObjectBinding = {
    info,
    modelName,
    parentContext: getBindingContextByKey(modelName) ?? undefined,
    onChange: () => {},
  }
  active.adapter = createObjectBindingAdapter(active)
  active.onChange = () => {
    const context = active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.staticContext
    updateObjectBindingContext(active, context)
  }
  active.rebind = () => bindObjectToModel(active, modelContext.getModel(modelName))
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), model => bindObjectToModel(active, model), { immediate: true, flush: 'sync' })
  return api
}

function unbindObject(modelName?: string) {
  const key = modelNameKey(modelName)
  const active = objectBindings.get(key)
  if (!active)
    return api
  const previous = getBindingContextByKey(key)
  disposeObjectBinding(active)
  objectBindings.delete(key)
  if (previous !== getBindingContextByKey(key))
    api.fireEvent('modelContextChange', { modelName: key || undefined })
  return api
}

function getObjectBinding(modelName?: string) {
  const active = objectBindings.get(modelNameKey(modelName))
  return active?.nativeBinding ?? active?.adapter
}

function bindContext(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}

function unbindContext(modelName?: string) {
  return unbindObject(modelName)
}

function bindElement(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}

function unbindElement(modelName?: string) {
  return unbindObject(modelName)
}

function getElementBinding(modelName?: string) {
  return getObjectBinding(modelName)
}

function normalizePropertyBindingInfo(bindingInfo: Ui5BindingInput) {
  const info: Ui5BindingInfo & { model?: string } = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value')
  return info
}

function propertyAccessors(propertyName: string) {
  const property = ui5DatePickerMetadata.getProperty(propertyName)
  const suffix = propertyName[0]?.toUpperCase() + propertyName.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (!property || typeof getter !== 'function' || typeof setter !== 'function')
    throw new Error(`Property "${propertyName}" does not exist in sap.m.DatePicker`)
  return {
    get: () => (getter as () => unknown).call(api),
    set: (value: unknown) => (setter as (value: unknown) => unknown).call(api, value),
  }
}

function readModelPath(model: unknown, path: string) {
  if (!model || typeof model !== 'object')
    return undefined
  const valueModel = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (valueModel.getProperty)
    return valueModel.getProperty(path)
  if (valueModel.getObject)
    return valueModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}

function writeModelPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const writableModel = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (writableModel.setProperty) {
    writableModel.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const lastSegment = segments.pop()
  if (!lastSegment)
    return
  let target = model as Record<string, unknown>
  for (const segment of segments) {
    const next = target[segment]
    if (!next || typeof next !== 'object')
      return
    target = next as Record<string, unknown>
  }
  target[lastSegment] = value
}

function disposePropertyBinding(active: ActiveDatePickerPropertyBinding) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.stopModelValueWatch?.()
  active.stopModelValueWatch = undefined
  active.stopPropertyWatch?.()
  active.stopPropertyWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
}

function propertyBindingMode(active: ActiveDatePickerPropertyBinding) {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}

function bindProperty(propertyName: string, bindingInfo: Ui5BindingInput) {
  const accessors = propertyAccessors(propertyName)
  const info = normalizePropertyBindingInfo(bindingInfo)
  const modelName = modelNameKey(info.model)
  unbindProperty(propertyName, true)
  const active: ActiveDatePickerPropertyBinding = { propertyName, info, modelName, applying: false, onChange: () => {} }
  propertyBindings.set(propertyName, active)
  if (propertyName === 'value' || (dateTimeMode.value && propertyName === 'dateValue'))
    valueBindingRevision.value++
  const apply = (value: unknown) => {
    active.applying = true
    try {
      if (propertyName === 'value' || (dateTimeMode.value && propertyName === 'dateValue'))
        valueBindingRevision.value++
      accessors.set(info.formatter ? info.formatter.call(api, value) : value)
      if (propertyName === 'value') {
        const boundType = activeBoundValueType()
        if (boundType) {
          const currentValue = String(accessors.get() ?? '')
          const parsedDate = currentValue ? parseModelValue(currentValue) : undefined
          const nextDateValue = toDateValue(parsedDate)
          const previousDateValue = dateValueToDate(dateValueProperty.value)
          const nextDate = dateValueToDate(nextDateValue)
          const dateChanged = previousDateValue && nextDate
            ? (dateTimeMode.value ? previousDateValue.getTime() !== nextDate.getTime() : dateToValue(previousDateValue) !== dateToValue(nextDate))
            : Boolean(previousDateValue) !== Boolean(nextDate)
          dateValueProperty.value = nextDateValue
          validValue.value = !currentValue.trim() || Boolean(parsedDate && isDateTimeWithinBounds(parsedDate))
          if (!focused.value)
            inputText.value = parsedDate ? formatDate(parsedDate) : currentValue
          rememberCommittedInputValue(parsedDate ? formatDate(parsedDate) : currentValue)
          if (dateChanged)
            emit('update:dateValue', nextDateValue)
        }
      }
    }
    finally {
      active.applying = false
    }
  }
  const syncFromModel = () => {
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath ? readModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value)
    if (rawValue && typeof rawValue === 'object' && 'then' in rawValue && typeof (rawValue as PromiseLike<unknown>).then === 'function') {
      void Promise.resolve(rawValue).then(apply)
      return
    }
    apply(rawValue)
  }
  active.onChange = syncFromModel
  if (!info.path) {
    apply(info.value)
  }
  else {
    const bindToModel = (model: Ui5ModelInstance | undefined) => {
      active.nativeBinding?.detachChange?.(active.onChange)
      active.nativeBinding?.destroy?.()
      active.nativeBinding = undefined
      active.resolvedPath = undefined
      if (!model)
        return
      const path = info.path!
      active.resolvedPath = path.startsWith('/') ? path : `${getBindingContextByKey(modelName)?.getPath()?.replace(/\/$/, '') ?? ''}/${path}`
      const bindableModel = model as { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
      if (bindableModel.bindProperty) {
        const context = objectBindings.get(modelName)?.nativeBinding?.getBoundContext?.() ?? getBindingContextByKey(modelName)
        const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
        active.nativeBinding = bindableModel.bindProperty(path, context, Object.keys(parameters).length ? parameters : undefined)
        if (propertyName === 'value' || (dateTimeMode.value && propertyName === 'dateValue'))
          valueBindingRevision.value++
        active.nativeBinding?.attachChange?.(active.onChange)
      }
      active.stopModelValueWatch?.()
      if (propertyBindingMode(active) !== 'OneTime') {
        active.stopModelValueWatch = watch(
          () => active.nativeBinding?.getValue?.() ?? readModelPath(model, active.resolvedPath!),
          active.onChange,
          { immediate: true, flush: 'sync' },
        )
      }
      else {
        syncFromModel()
      }
    }
    active.rebind = () => bindToModel(modelContext.getModel(modelName))
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  }
  active.stopPropertyWatch = watch(accessors.get, (value) => {
    if (active.applying || propertyBindingMode(active) !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    const binding = active.nativeBinding
    if (binding?.setExternalValue)
      void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    else if (binding?.setValue)
      void Promise.resolve(binding.setValue(value)).catch(() => undefined)
    else
      writeModelPath(modelContext.getModel(modelName), active.resolvedPath, value)
  }, { deep: true, flush: 'sync' })
  if (propertyName === 'value' || (dateTimeMode.value && propertyName === 'dateValue'))
    valueBindingRevision.value++
  return api
}

function unbindProperty(propertyName: string, suppressReset = false) {
  const active = propertyBindings.get(propertyName)
  if (active) {
    disposePropertyBinding(active)
    propertyBindings.delete(propertyName)
    if (propertyName === 'value' || (dateTimeMode.value && propertyName === 'dateValue'))
      valueBindingRevision.value++
    if (!suppressReset) {
      const property = ui5DatePickerMetadata.getProperty(propertyName)
      if (property) {
        const defaultValue = propertyName === 'value' && property.defaultValue === null ? '' : property.defaultValue
        propertyAccessors(propertyName).set(defaultValue)
      }
    }
  }
  return api
}

function bindValue(bindingInfo: Ui5BindingInput) {
  return bindProperty('value', bindingInfo)
}

function unbindValue(suppressReset = false) {
  return unbindProperty('value', suppressReset)
}

function getBinding(propertyName: string) {
  const active = propertyBindings.get(propertyName)
  if (!active)
    return aggregationBindings.get(propertyName)?.nativeBinding
  if (active.nativeBinding)
    return active.nativeBinding
  const accessors = propertyAccessors(propertyName)
  return { getValue: accessors.get, setValue: accessors.set, getPath: () => active.info.path ?? '' }
}

function isBound(propertyName?: string) {
  return propertyName !== undefined && (propertyBindings.has(propertyName) || aggregationBindings.has(propertyName))
}

function destroyBoundAggregationItems(items: unknown[]) {
  for (const item of items) {
    if (!item || typeof item !== 'object')
      continue
    const child = toRaw(item) as { destroy?: () => unknown }
    child.destroy?.()
  }
}

function setBoundAggregationItems(aggregationName: string, items: unknown[]) {
  switch (aggregationName) {
    case 'specialDates': {
      specialDateSources.value = (items as Ui5CalendarDateTypeRange[]).map(range => toRaw(range))
      specialDates.value = normalizeSpecialDates(items as Ui5CalendarDateTypeRange[])
      break
    }
    case 'customData':
      syncCustomData(items as Array<Ui5CustomData | Ui5CustomDataSettings>)
      break
    case 'dependents':
      setDependentsValue(items)
      break
    case 'dragDropConfig':
      setDragDropConfigValue(items)
      break
  }
}

function materializeBoundAggregationItem(active: ActiveDatePickerAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const id = `${controlId.value}-${active.aggregationName}-${index}`
  if (active.info.factory)
    return active.info.factory.call(api, id, context)
  const template = active.info.template
  const values = context.getObject?.()
  if (template && typeof template === 'object') {
    const clone = (template as { clone?: (suffix?: string) => unknown }).clone
    if (clone) {
      const item = clone.call(template, `-${index}`)
      if (item && typeof item === 'object') {
        const settings = item as Record<string, unknown>
        for (const [name, value] of Object.entries(values && typeof values === 'object' ? values : {})) {
          const setter = settings[`set${name[0]?.toUpperCase()}${name.slice(1)}`]
          if (typeof setter === 'function')
            (setter as (value: unknown) => unknown).call(item, value)
          else
            settings[name] = value
        }
      }
      return item
    }
    return { ...(template as Record<string, unknown>), ...(values && typeof values === 'object' ? values : {}) }
  }
  return values && typeof values === 'object' ? values : {}
}

function disposeAggregationBinding(active: ActiveDatePickerAggregationBinding, destroyItems = true) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const items = active.items
  active.items = []
  return destroyItems ? items : []
}

function bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5DatePickerMetadata.getManagedAggregation(aggregationName)
  if (!aggregation)
    throw new Error(`Aggregation "${aggregationName}" does not exist in sap.m.DatePicker.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${aggregationName}" of sap.m.DatePicker is not supported.`)
  if (!['specialDates', 'customData', 'dependents', 'dragDropConfig'].includes(aggregationName))
    throw new Error(`Aggregation "${aggregationName}" cannot be bound on sap.m.DatePicker.`)
  const info = normalizePropertyBindingInfo(bindingInfo)
  if (template !== undefined)
    info.template = template
  if (!info.path)
    throw new TypeError(`Aggregation binding "${aggregationName}" requires a path.`)
  if (typeof info.factory !== 'function' && (!info.template || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation "${aggregationName}" of sap.m.DatePicker.`)
  unbindAggregation(aggregationName)
  const active: ActiveDatePickerAggregationBinding = {
    aggregationName,
    info,
    modelName: modelNameKey(info.model),
    items: [],
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    const previousItems = active.items
    active.items = []
    setBoundAggregationItems(aggregationName, [])
    destroyBoundAggregationItems(previousItems)
    if (!model)
      return
    const listModel = model as { bindList?: (path: string, context?: unknown, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => DatePickerListBinding }
    if (!listModel.bindList)
      throw new TypeError(`Model for aggregation "${aggregationName}" does not support list binding.`)
    const context = objectBindings.get(active.modelName)?.nativeBinding?.getBoundContext?.() ?? getBindingContextByKey(active.modelName)
    active.nativeBinding = listModel.bindList(info.path!, context, info.sorters, info.filters, info.parameters)
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const count = binding.getLength?.() ?? 0
    const contexts = binding.getContexts?.(0, count) ?? []
    const next = contexts.map((context, index) => materializeBoundAggregationItem(active, context, index))
    const previousItems = active.items
    active.items = next
    setBoundAggregationItems(aggregationName, next)
    destroyBoundAggregationItems(previousItems)
  }
  active.rebind = () => bindToModel(modelContext.getModel(active.modelName))
  aggregationBindings.set(aggregationName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(active.modelName), bindToModel, { immediate: true, flush: 'sync' })
  return api
}

function unbindAggregation(aggregationName: string, suppressReset = false) {
  const active = aggregationBindings.get(aggregationName)
  if (!active)
    return api
  const previousItems = disposeAggregationBinding(active, !suppressReset)
  aggregationBindings.delete(aggregationName)
  if (!suppressReset) {
    setBoundAggregationItems(aggregationName, [])
    destroyBoundAggregationItems(previousItems)
  }
  return api
}

function detachBrowserRegistration(registration: DatePickerBrowserEventRegistration) {
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    registration.element?.removeEventListener(eventName, registration.proxy)
  registration.element = null
}

function attachBrowserRegistration(registration: DatePickerBrowserEventRegistration) {
  detachBrowserRegistration(registration)
  const element = rootRef.value
  if (!element)
    return
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    element.addEventListener(eventName, registration.proxy)
  registration.element = element
}

function attachDelegateRegistration(registration: DatePickerEventDelegateRegistration) {
  detachDelegateRegistration(registration)
  const element = rootRef.value
  if (!element)
    return
  for (const eventName of Object.keys(registration.delegate)) {
    const method = registration.delegate[eventName]
    if (!/^on[a-z]/.test(eventName) || typeof method !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (method as (event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
  registration.element = element
}

function detachDelegateRegistration(registration: DatePickerEventDelegateRegistration) {
  for (const { type, handler } of registration.nativeListeners)
    registration.element?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
  registration.element = null
}

function syncManagedDomListeners() {
  for (const registration of browserEventRegistrations)
    attachBrowserRegistration(registration)
  for (const registration of eventDelegateRegistrations)
    attachDelegateRegistration(registration)
}

function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}

function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required')
  const registration: DatePickerEventDelegateRegistration = { delegate, listener: listener || delegate, nativeListeners: [], element: null }
  eventDelegateRegistrations.push(registration)
  attachDelegateRegistration(registration)
  return api
}

function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachDelegateRegistration(registration)
    eventDelegateRegistrations.splice(index, 1)
  }
  return api
}

function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType.trim() || typeof handler !== 'function')
    throw new TypeError('attachBrowserEvent requires event names and a handler')
  const receiver = listener ?? api
  const proxy: EventListener = event => handler.call(receiver, event)
  const registration: DatePickerBrowserEventRegistration = { eventType, handler, listener: receiver, proxy, element: null }
  browserEventRegistrations.push(registration)
  attachBrowserRegistration(registration)
  return api
}

function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const receiver = listener ?? api
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.handler !== handler || registration.listener !== receiver)
      continue
    const requestedNames = eventType.trim().split(/\s+/).filter(Boolean).sort().join(' ')
    const registeredNames = registration.eventType.trim().split(/\s+/).filter(Boolean).sort().join(' ')
    if (requestedNames !== registeredNames)
      continue
    detachBrowserRegistration(registration)
    browserEventRegistrations.splice(index, 1)
  }
  return api
}

function prop(propertyName: string, value?: unknown) {
  if (!ui5DatePickerMetadata.getAllProperties()[propertyName])
    return undefined
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? (getter as () => unknown).call(api) : undefined
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  return typeof setter === 'function' ? (setter as (input: unknown) => unknown).call(api, value) : undefined
}

function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null || Object.keys(settings).length === 0)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    const property = ui5DatePickerMetadata.getProperty(name)
    if (property) {
      const setter = (api as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
      if (typeof setter === 'function')
        (setter as (input: unknown) => unknown).call(api, value)
      continue
    }
    const aggregation = ui5DatePickerMetadata.getAggregation(name)
    if (aggregation) {
      const singular = aggregation.singularName ?? name
      const methodName = `${aggregation.multiple ? 'add' : 'set'}${singular[0]!.toUpperCase()}${singular.slice(1)}`
      const mutator = (api as unknown as Record<string, unknown>)[methodName]
      if (typeof mutator !== 'function')
        continue
      if (aggregation.multiple) {
        const addAll = (entries: unknown[]) => entries.forEach(entry => Array.isArray(entry) ? addAll(entry) : (mutator as (item: unknown) => unknown).call(api, entry))
        addAll(Array.isArray(value) ? value : value == null ? [] : [value])
      }
      else {
        (mutator as (item: unknown) => unknown).call(api, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    const association = ui5DatePickerMetadata.getAssociation(name)
    if (association) {
      const singular = association.singularName ?? name
      const methodName = `${association.multiple ? 'add' : 'set'}${singular[0]!.toUpperCase()}${singular.slice(1)}`
      const mutator = (api as unknown as Record<string, unknown>)[methodName]
      if (typeof mutator !== 'function')
        continue
      if (association.multiple) {
        const addAll = (entries: unknown[]) => entries.forEach(entry => Array.isArray(entry) ? addAll(entry) : (mutator as (item: unknown) => unknown).call(api, entry))
        addAll(Array.isArray(value) ? value : value == null ? [] : [value])
      }
      else {
        (mutator as (item: unknown) => unknown).call(api, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    const event = ui5DatePickerMetadata.getEvent(name)
    if (event && typeof value === 'function')
      api.attachEvent(name, value as Ui5DatePickerEventHandler<unknown>)
  }
  return api
}

let datePickerCloneSequence = 0
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneChildren = options.cloneChildren !== false
  const clonedProps: Record<string, unknown> = { id: `${controlId.value}-${idSuffix || `clone-${++datePickerCloneSequence}`}` }
  for (const name of Object.keys(ui5DatePickerMetadata.getAllProperties())) {
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      clonedProps[name === 'value' ? 'modelValue' : name] = (getter as () => unknown).call(api)
  }
  if (cloneChildren) {
    clonedProps.formattedValueStateText = formattedValueStateText.value
    clonedProps.specialDates = specialDates.value.map(cloneSpecialDate)
    clonedProps.customData = getCustomData().map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.layoutData = cloneManagedChild(getLayoutData(), idSuffix)
    clonedProps.dependents = getDependents().map(item => cloneManagedChild(item, idSuffix))
    clonedProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, idSuffix))
    clonedProps.ariaLabelledBy = api.getAriaLabelledBy()
    clonedProps.ariaDescribedBy = api.getAriaDescribedBy()
    clonedProps.fieldHelpDisplay = api.getFieldHelpDisplay()
    clonedProps.legend = api.getLegend()
  }
  else {
    clonedProps.formattedValueStateText = null
    clonedProps.specialDates = []
    clonedProps.customData = []
    clonedProps.layoutData = null
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.ariaLabelledBy = []
    clonedProps.ariaDescribedBy = []
    clonedProps.fieldHelpDisplay = null
    clonedProps.legend = null
  }
  return h(vueInstance.type, { ...clonedProps, ...Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings')) })
}

function cloneManagedChild(value: unknown, suffix?: string) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix || `clone-${++datePickerCloneSequence}`) : value
}

function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string')
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  else if ('getDomRef' in reference && typeof reference.getDomRef === 'function')
    target = reference.getDomRef()
  else
    target = reference as Element
  const element = rootRef.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted DatePicker and an existing DOM target for Control ${controlId.value}`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the DatePicker or its descendant for Control ${controlId.value}`)
  void nextTick(() => {
    const placed = rootRef.value
    if (!placed)
      return
    if (position === 'only') {
      for (const child of [...target.children]) {
        if (child !== placed)
          child.remove()
      }
      target.appendChild(placed)
    }
    else if (position === 'first') {
      target.insertBefore(placed, [...target.children].find(child => child !== placed) ?? null)
    }
    else if (typeof position === 'number' && Number.isInteger(position)) {
      const siblings = [...target.children].filter(child => child !== placed)
      target.insertBefore(placed, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(placed)
    }
  })
  return api
}

function onRootFocusOut(event: FocusEvent) {
  const target = event.relatedTarget as Element | null
  if (target && (rootRef.value?.contains(target) || popupRef.value?.contains(target) || timezonePopupRef.value?.contains(target)))
    return
  const targetGroups = target?.closest<HTMLElement>('[data-ui5-field-group-ids]')?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIds.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}

function normalizeEventRegistration(args: unknown[], once: boolean): EventProviderRegistration {
  const [first, second, third] = args
  const hasData = typeof first !== 'function'
  const data = hasData ? first : undefined
  const handler = (hasData ? second : first) as Ui5DatePickerEventHandler<unknown> | undefined
  const listener = (hasData ? third : second) as unknown
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener != null && typeof listener !== 'object' && typeof listener !== 'function')
    throw new TypeError('EventProvider listener must be an object')
  return { handler, data, listener: listener === api ? undefined : listener, once, originalHandler: handler, originalListener: listener === api ? undefined : listener }
}

function registerEventHandler(eventId: string, args: unknown[], once: boolean) {
  normalizeEventId(eventId)
  const registration = normalizeEventRegistration(args, once)
  const handlers = eventProviderHandlers.get(eventId) ?? []
  handlers.push(registration)
  eventProviderHandlers.set(eventId, handlers)
  return api
}

function detachEventHandler(eventId: string, handler: Ui5DatePickerEventHandler<unknown>, listener?: unknown) {
  normalizeEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener != null && typeof listener !== 'object' && typeof listener !== 'function')
    throw new TypeError('EventProvider listener must be an object')
  const normalizedListener = listener === api ? undefined : listener
  const handlers = eventProviderHandlers.get(eventId)
  const index = handlers?.findIndex(entry => !entry.once && entry.handler === handler && entry.listener === normalizedListener) ?? -1
  if (handlers && index >= 0) {
    handlers.splice(index, 1)
    if (!handlers.length)
      eventProviderHandlers.delete(eventId)
    return api
  }
  const onceIndex = handlers?.findIndex(entry => entry.once && entry.originalHandler === handler && entry.originalListener === normalizedListener) ?? -1
  if (handlers && onceIndex >= 0) {
    handlers.splice(onceIndex, 1)
    if (!handlers.length)
      eventProviderHandlers.delete(eventId)
  }
  return api
}

function dispatchEventProviderHandlers(eventId: string, parameters: Record<string, unknown>, allowPreventDefault = false) {
  const eventParameters = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event: Ui5DatePickerManagedEvent = {
    type: eventId,
    target: api,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    preventDefault: () => { defaultPrevented = allowPreventDefault || defaultPrevented },
    cancelBubble: () => { bubblingCancelled = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  const handlers = eventProviderHandlers.get(eventId)
  for (const registration of [...(handlers ?? [])]) {
    if (registration.once) {
      const index = handlers?.indexOf(registration) ?? -1
      if (handlers && index >= 0)
        handlers.splice(index, 1)
    }
    const result = registration.handler.call(registration.listener || api, event, registration.data)
    if (result && (typeof result === 'object' || typeof result === 'function')) {
      const then = (result as { then?: unknown }).then
      const catchRejected = (result as { catch?: (onRejected: (reason: unknown) => void) => unknown }).catch
      if (typeof then === 'function' && typeof catchRejected === 'function') {
        catchRejected.call(result, (error: unknown) => {
          console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
        })
      }
    }
  }
  if (handlers && handlers.length === 0)
    eventProviderHandlers.delete(eventId)
  return { defaultPrevented, bubblingCancelled }
}

function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings): Ui5CustomData {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomDataClass ? rawValue : new Ui5CustomDataClass(rawValue)
}

function syncCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = values.map(normalizeCustomData)
  for (const item of customDataItems.value) {
    item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}

function publishCustomData(values: Ui5CustomData[]) {
  syncCustomData(values)
  emit('update:customData', [...customDataItems.value])
}

function getCustomData() {
  genericAggregationInitialized.add('customData')
  return [...customDataItems.value]
}

function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return api
}

function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const next = customDataItems.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishCustomData(next)
  return api
}

function indexOfCustomData(value: Ui5CustomData | string) {
  const rawValue = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === rawValue || item.getId() === rawValue)
}

function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (index < 0 || index >= customDataItems.value.length)
    return null
  const next = [...customDataItems.value]
  const [removed] = next.splice(index, 1)
  removed?.setParent(null)
  publishCustomData(next)
  return removed ?? null
}

function removeAllCustomData() {
  const removed = [...customDataItems.value]
  for (const item of removed)
    item.setParent(null)
  publishCustomData([])
  return removed
}

function destroyCustomData() {
  removeAllCustomData().forEach(item => item.destroy())
  return api
}

function setData(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
  if (value === null) {
    if (existing) {
      removeCustomData(existing)
      existing.destroy()
    }
    return api
  }
  if (existing) {
    existing.setValue(value).setWriteToDom(writeToDom)
    customDataRevision.value++
    emit('update:customData', [...customDataItems.value])
    return api
  }
  return addCustomData({ key, value, writeToDom })
}

function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(data: Record<string, unknown> | null): Ui5DatePickerPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5DatePickerPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5DatePickerPublicApi {
  if (args.length === 0) {
    const result: Record<string, unknown> = {}
    for (const item of customDataItems.value)
      result[String(item.getKey())] = item.getValue()
    return result
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      destroyCustomData()
      return api
    }
    if (typeof argument === 'string') {
      const item = customDataItems.value.find(candidate => candidate.getKey() === argument)
      return item ? item.getValue() : null
    }
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`data() with one argument expects a string, object or null for DatePicker#${controlId.value}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const writeToDom = args.length === 3 ? args[2] : false
    if (typeof writeToDom !== 'boolean')
      throw new TypeError('data() writeToDom argument must be boolean')
    return setData(args[0], args[1], writeToDom)
  }
  throw new TypeError(`data() accepts zero to three arguments for DatePicker#${controlId.value}`)
}

function setManagedChildParent(value: unknown, parent: Ui5DatePickerPublicApi | null, aggregationName: string) {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregationName === 'tooltip' ? 'Tooltip' : aggregationName === 'layoutData' ? 'LayoutData' : aggregationName === 'dragDropConfig' ? 'DragDropConfig' : 'Dependent'} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}

function setTooltip(value: Ui5ElementTooltip) {
  const next = value ?? null
  if (next === tooltip.value) {
    if (next && typeof next !== 'string')
      setManagedChildParent(next, api, 'tooltip')
    return api
  }
  if (next && typeof next !== 'string')
    setManagedChildParent(next, api, 'tooltip')
  const previous = tooltip.value
  if (previous && typeof previous !== 'string')
    setManagedChildParent(previous, null, 'tooltip')
  tooltip.value = next
  emit('update:tooltip', next)
  return api
}

function setLayoutDataValue(value: unknown | null) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for DatePicker#${controlId.value} must be an object or null`)
  const next = value === null ? null : toRaw(value)
  if (next === layoutData.value) {
    if (next)
      setManagedChildParent(next, api, 'layoutData')
    return
  }
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  if (next)
    setManagedChildParent(next, api, 'layoutData')
}

function getLayoutData() {
  genericAggregationInitialized.add('layoutData')
  return layoutData.value
}

function setLayoutData(value: unknown | null) {
  setLayoutDataValue(value)
  return api
}

function destroyLayoutData() {
  const current = layoutData.value
  setLayoutDataValue(null)
  if (current && typeof current === 'object')
    (toRaw(current) as { destroy?: () => unknown }).destroy?.()
  return api
}

function normalizeManagedChild(value: unknown, aggregationName: string) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${aggregationName} for DatePicker#${controlId.value} must be an object`)
  return toRaw(value)
}

function setDependentsValue(values: unknown[]) {
  const next = [...new Set(values.map(value => normalizeManagedChild(value, 'Dependent')))]
  for (const child of next) {
    const childParent = (child as { getParent?: () => unknown }).getParent?.()
    if (childParent && childParent !== api && !dependents.value.includes(child))
      throw new Error('Dependent already belongs to another parent')
  }
  for (const child of dependents.value)
    setManagedChildParent(child, null, 'dependents')
  dependents.value = next
  for (const child of dependents.value)
    setManagedChildParent(child, api, 'dependents')
}

function getDependents() {
  genericAggregationInitialized.add('dependents')
  return [...dependents.value]
}

function addDependent(value: unknown) {
  const child = normalizeManagedChild(value, 'Dependent')
  if (dependents.value.includes(child))
    return api
  setManagedChildParent(child, api, 'dependents')
  setDependentsValue([...dependents.value, child])
  return api
}

function insertDependent(value: unknown, index: number) {
  const child = normalizeManagedChild(value, 'Dependent')
  const next = dependents.value.filter(existing => existing !== child)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, child)
  setManagedChildParent(child, api, 'dependents')
  setDependentsValue(next)
  return api
}

function indexOfDependent(value: unknown) {
  const child = value && typeof value === 'object' ? toRaw(value) : value
  return dependents.value.findIndex(dependent => dependent === child)
}

function removeDependent(value: unknown) {
  const index = typeof value === 'number' ? value : indexOfDependent(value)
  if (!Number.isInteger(index) || index < 0 || index >= dependents.value.length)
    return null
  const next = [...dependents.value]
  const [removed] = next.splice(index, 1)
  setDependentsValue(next)
  return removed ?? null
}

function removeAllDependents() {
  const removed = [...dependents.value]
  setDependentsValue([])
  return removed
}

function destroyDependents() {
  for (const dependent of removeAllDependents())
    (dependent as { destroy?: () => unknown }).destroy?.()
  return api
}

function setDragDropConfigValue(values: unknown[]) {
  const next = [...new Set(values.map(value => normalizeManagedChild(value, 'DragDropConfig')))]
  for (const config of dragDropConfigs.value)
    setManagedChildParent(config, null, 'dragDropConfig')
  dragDropConfigs.value = next
  for (const config of dragDropConfigs.value)
    setManagedChildParent(config, api, 'dragDropConfig')
}

function getDragDropConfig() {
  genericAggregationInitialized.add('dragDropConfig')
  return [...dragDropConfigs.value]
}

function addDragDropConfig(value: unknown) {
  const config = normalizeManagedChild(value, 'DragDropConfig')
  if (dragDropConfigs.value.includes(config))
    return api
  setManagedChildParent(config, api, 'dragDropConfig')
  setDragDropConfigValue([...dragDropConfigs.value, config])
  return api
}

function insertDragDropConfig(value: unknown, index: number) {
  const config = normalizeManagedChild(value, 'DragDropConfig')
  const next = dragDropConfigs.value.filter(existing => existing !== config)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, config)
  setManagedChildParent(config, api, 'dragDropConfig')
  setDragDropConfigValue(next)
  return api
}

function indexOfDragDropConfig(value: unknown) {
  const config = value && typeof value === 'object' ? toRaw(value) : value
  return dragDropConfigs.value.findIndex(item => item === config)
}

function removeDragDropConfig(value: unknown) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfigs.value.length)
    return null
  const next = [...dragDropConfigs.value]
  const [removed] = next.splice(index, 1)
  setDragDropConfigValue(next)
  return removed ?? null
}

function removeAllDragDropConfig() {
  const removed = [...dragDropConfigs.value]
  setDragDropConfigValue([])
  return removed
}

function destroyDragDropConfig() {
  for (const config of removeAllDragDropConfig())
    (config as { destroy?: () => unknown }).destroy?.()
  return api
}

function getDatePickerAggregation(name: string) {
  switch (name) {
    case 'customData': return [...customDataItems.value]
    case 'layoutData': return layoutData.value
    case 'dependents': return [...dependents.value]
    case 'dragDropConfig': return [...dragDropConfigs.value]
    case 'specialDates': return specialDateSources.value
    case 'formattedValueStateText': return formattedValueStateText.value
    case 'tooltip': return tooltip.value
    default: return undefined
  }
}

function getAggregation(aggregationName: string, defaultForCreation?: unknown) {
  const metadata = ui5DatePickerMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  const current = getDatePickerAggregation(aggregationName)
  const empty = current == null || (Array.isArray(current) && current.length === 0)
  if (empty && defaultForCreation !== undefined) {
    genericAggregationInitialized.add(aggregationName)
    return defaultForCreation
  }
  if (empty && !genericAggregationInitialized.has(aggregationName))
    return null
  return Array.isArray(current) ? [...current] : current ?? null
}

function aggregationMethods(aggregationName: string) {
  const metadata = ui5DatePickerMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  const name = metadata.singularName ?? aggregationName
  const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
  const methods = api as unknown as Record<string, unknown>
  const call = (method: string, ...args: unknown[]) => {
    const implementation = methods[method]
    if (typeof implementation !== 'function')
      throw new Error(`Aggregation "${aggregationName}" is not supported by ${api}.`)
    return (implementation as (...values: unknown[]) => unknown).apply(api, args)
  }
  return { metadata, suffix, call }
}

function setAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..n).`)
  call(`set${suffix}`, value)
  genericAggregationInitialized.add(aggregationName)
  return api
}

function addAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (value != null) {
    const index = indexOfAggregation(aggregationName, value)
    if (index >= 0)
      removeAggregation(aggregationName, index)
    call(`add${suffix}`, value)
    genericAggregationInitialized.add(aggregationName)
  }
  return api
}

function insertAggregation(aggregationName: string, value: unknown, index: number, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (value != null)
    call(`insert${suffix}`, value, index)
  genericAggregationInitialized.add(aggregationName)
  return api
}

function indexOfAggregation(aggregationName: string, value: unknown) {
  const { metadata } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    return getDatePickerAggregation(aggregationName) == null ? -1 : -2
  const values = getDatePickerAggregation(aggregationName)
  return Array.isArray(values) ? values.findIndex(item => toRaw(item) === toRaw(value)) : -1
}

function removeAggregation(aggregationName: string, valueOrIndex: unknown, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  let target = valueOrIndex
  if (typeof target === 'string') {
    const values = getDatePickerAggregation(aggregationName)
    const index = Array.isArray(values)
      ? values.findIndex(item => (item as { getId?: () => string } | null)?.getId?.() === target)
      : -1
    if (index < 0)
      return null
    target = index
  }
  const removed = call(`remove${suffix}`, target)
  if (removed != null)
    genericAggregationInitialized.add(aggregationName)
  return removed
}

function removeAllAggregation(aggregationName: string, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const values = getDatePickerAggregation(aggregationName)
  call(`removeAll${suffix}`)
  genericAggregationInitialized.add(aggregationName)
  return Array.isArray(values) ? [...values] : []
}

function destroyAggregation(aggregationName: string, _suppressInvalidate = false) {
  const { metadata } = aggregationMethods(aggregationName)
  const values = getDatePickerAggregation(aggregationName)
  const children = (Array.isArray(values) ? values : [values]).filter(value => value != null)
  if (metadata.multiple)
    removeAllAggregation(aggregationName)
  else
    setAggregation(aggregationName, null)
  for (const child of children)
    (child as { destroy?: () => unknown }).destroy?.()
  genericAggregationInitialized.add(aggregationName)
  return api
}

function getDatePickerAssociation(name: string): unknown {
  switch (name) {
    case 'ariaLabelledBy': return ariaLabelledBy.value
    case 'ariaDescribedBy': return ariaDescribedBy.value
    case 'legend': return typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
    case 'fieldHelpDisplay': return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
    default: return null
  }
}

function getAssociation(associationName: string, defaultForCreation?: null | string[]) {
  if (!ui5DatePickerMetadata.getManagedAssociation(associationName))
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  const current = getDatePickerAssociation(associationName)
  const empty = current == null || (Array.isArray(current) && current.length === 0)
  if (empty && defaultForCreation !== undefined) {
    genericAssociationInitialized.add(associationName)
    if (associationName === 'ariaLabelledBy')
      ariaLabelledBy.value = defaultForCreation ?? []
    else if (associationName === 'ariaDescribedBy')
      ariaDescribedBy.value = defaultForCreation ?? []
    else if (associationName === 'legend')
      legend.value = null
    else if (associationName === 'fieldHelpDisplay')
      fieldHelpDisplay.value = null
    return defaultForCreation
  }
  if (empty && !genericAssociationInitialized.has(associationName))
    return null
  return Array.isArray(current) ? [...current] : current ?? null
}

function setAssociation(associationName: string, value: string | { getId: () => string } | null, _suppressInvalidate = false) {
  const metadata = ui5DatePickerMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  const methods = api as unknown as Record<string, unknown>
  const setter = methods[`set${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (associationName === 'ariaLabelledBy' || associationName === 'ariaDescribedBy') {
    setAriaAssociation(associationName, value == null ? [] : [typeof value === 'string' ? value : value.getId()])
  }
  else if (typeof setter === 'function') {
    ;(setter as (id: string | { getId: () => string } | null) => unknown).call(api, value)
  }
  else {
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  }
  genericAssociationInitialized.add(associationName)
  return api
}

function addAssociation(associationName: string, value: string | { getId: () => string }, _suppressInvalidate = false) {
  const metadata = ui5DatePickerMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const adder = (api as unknown as Record<string, unknown>)[`add${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof adder !== 'function') {
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  }
  ;(adder as (id: string | { getId: () => string }) => unknown).call(api, value)
  genericAssociationInitialized.add(associationName)
  return api
}

function removeAssociation(associationName: string, valueOrIndex: unknown, _suppressInvalidate = false) {
  const metadata = ui5DatePickerMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const remover = (api as unknown as Record<string, unknown>)[`remove${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof remover !== 'function')
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  const value = typeof valueOrIndex === 'object' && valueOrIndex !== null && 'getId' in valueOrIndex
    ? (valueOrIndex as { getId: () => string }).getId()
    : valueOrIndex
  const removed = (remover as (value: unknown) => unknown).call(api, value)
  if (removed != null)
    genericAssociationInitialized.add(associationName)
  return removed
}

function removeAllAssociation(associationName: string, _suppressInvalidate = false) {
  const metadata = ui5DatePickerMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const remover = (api as unknown as Record<string, unknown>)[`removeAll${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof remover !== 'function')
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  genericAssociationInitialized.add(associationName)
  return (remover as () => unknown).call(api)
}

function updateAggregation(_aggregationName: string, _reason?: string, _eventInfo?: unknown) {}
function refreshAggregation(_aggregationName: string) {}

function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  interface AggregationOwner {
    getId?: () => string
    getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }
    getAggregation?: (name: string, defaultValue?: unknown) => unknown
    getBindingInfo?: (name: string) => { template?: unknown } | undefined
  }
  const results: unknown[] = []
  const visited = new Set<unknown>([api])
  let visit: (owner: AggregationOwner) => void
  const visitChild = (child: unknown) => {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || typeof (child as AggregationOwner).getId !== 'function')
      return
    if (!condition || condition(child))
      results.push(child)
    if (recursive && !visited.has(child)) {
      visited.add(child)
      visit(child as AggregationOwner)
    }
  }
  visit = (owner) => {
    const aggregations = owner.getMetadata?.().getAllAggregations?.() ?? {}
    for (const [name, metadata] of Object.entries(aggregations)) {
      if (includeBindingTemplates)
        visitChild(owner.getBindingInfo?.(name)?.template)
      const value = owner === api
        ? getDatePickerAggregation(name)
        : owner.getAggregation?.(name, metadata.multiple ? [] : undefined)
      for (const child of Array.isArray(value) ? value : [value])
        visitChild(child)
    }
  }
  visit(api)
  return results
}

function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => rootRef.value ?? null,
  () => api,
)

const apiCore: Ui5DatePickerApiCore = {
  ...styleClassApi,
  getId: () => controlId.value,
  clone,
  placeAt,
  applySettings,
  prop,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  indexOfAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  updateAggregation,
  refreshAggregation,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getInterface: () => api,
  getDomRef: (suffix?: string) => {
    if (destroyed.value || typeof document === 'undefined')
      return null
    return document.getElementById(suffix ? `${controlId.value}-${suffix}` : controlId.value)
  },
  getFocusDomRef: () => {
    if (typeof document === 'undefined')
      return null
    return document.getElementById(`${controlId.value}-inner`) as HTMLInputElement | null
  },
  getIdForLabel: () => `${controlId.value}-inner`,
  getParent: () => parentState.value?.parent ?? null,
  getModel,
  setModel,
  hasModel,
  getOwnModels,
  getBindingContext,
  setBindingContext,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getElementBinding,
  bindAggregation,
  unbindAggregation,
  bindProperty,
  unbindProperty,
  bindValue,
  unbindValue,
  getBinding,
  isBound,
  findAggregatedObjects,
  findElements,
  getTooltip: () => {
    genericAggregationInitialized.add('tooltip')
    return tooltip.value
  },
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value) ?? '',
  getTooltip_Text: () => getTooltipText(tooltip.value) ?? null,
  destroyTooltip: () => {
    const current = tooltip.value
    setTooltip(null)
    if (current && typeof current !== 'string')
      current.destroy?.()
    return api
  },
  getFieldHelpDisplay: () => {
    genericAssociationInitialized.add('fieldHelpDisplay')
    return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
  },
  setFieldHelpDisplay: (value) => {
    if (value != null && typeof value !== 'string' && typeof value.getId !== 'function')
      throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
    fieldHelpDisplay.value = value
    emit('update:fieldHelpDisplay', value)
    return api
  },
  data,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getDependents,
  addDependent,
  insertDependent,
  indexOfDependent,
  removeDependent,
  removeAllDependents,
  destroyDependents,
  getDragDropConfig,
  addDragDropConfig,
  insertDragDropConfig,
  indexOfDragDropConfig,
  removeDragDropConfig,
  removeAllDragDropConfig,
  destroyDragDropConfig,
  hasLabelableHTMLElement: () => true,
  focus: (options?: FocusOptions) => {
    if (typeof document === 'undefined')
      return
    const focusDomRef = document.getElementById(`${controlId.value}-inner`) as HTMLInputElement | null
    focusDomRef?.focus(options)
  },
  isFocusable,
  allowTextSelection: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('Control.allowTextSelection expects a boolean')
    textSelectionAllowed.value = value
    return api
  },
  getOriginInfo: (_propertyName?: string) => null,
  setPreferUserInteraction: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('InputBase.setPreferUserInteraction expects a boolean')
    preferUserInteraction.value = value
  },
  isDestroyed: () => destroyed.value,
  isDestroyStarted: () => destroyStarted.value,
  destroy: () => {
    if (destroyStarted.value)
      return
    destroyStarted.value = true
    closePicker()
    closeValueStateMessage()
    destroyOwnedResources()
    destroyed.value = true
  },
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  getBlocked: () => blockedState.value,
  setBlocked: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker blocked must be a boolean')
    if (value === blockedState.value)
      return api
    blockedState.value = value
    if (value) {
      closePicker()
      closeValueStateMessage()
    }
    emit('update:blocked', value)
    return api
  },
  getBusy: () => busyState.value,
  setBusy: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker busy must be a boolean')
    if (value === busyState.value)
      return api
    busyState.value = value
    emit('update:busy', value)
    return api
  },
  isBusy: () => busyState.value,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay: (value) => {
    if (!Number.isInteger(value))
      throw new TypeError('DatePicker busyIndicatorDelay must be an integer')
    if (value === busyIndicatorDelay.value)
      return api
    busyIndicatorDelay.value = value
    emit('update:busyIndicatorDelay', value)
    return api
  },
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize: (value) => {
    if (!['Small', 'Medium', 'Large', 'Auto', 'Section'].includes(value))
      throw new TypeError(`DatePicker busyIndicatorSize is invalid: ${value}`)
    if (value === busyIndicatorSize.value)
      return api
    busyIndicatorSize.value = value
    emit('update:busyIndicatorSize', value)
    return api
  },
  getEnabled: () => enabledState.value,
  setEnabled: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker enabled must be a boolean')
    if (value === enabledState.value)
      return api
    enabledState.value = value
    if (!value) {
      closePicker()
      closeValueStateMessage()
    }
    emit('update:enabled', value)
    return api
  },
  getEditable: () => editableState.value,
  setEditable: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker editable must be a boolean')
    if (value === editableState.value)
      return api
    editableState.value = value
    if (!value) {
      closePicker()
      closeValueStateMessage()
    }
    emit('update:editable', value)
    return api
  },
  getRequired: () => requiredState.value,
  setRequired: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker required must be a boolean')
    if (value === requiredState.value)
      return api
    requiredState.value = value
    emit('update:required', value)
    return api
  },
  getName: () => nameState.value,
  setName: (value) => {
    const next = normalizeUi5String(value)
    if (next === nameState.value)
      return api
    nameState.value = next
    emit('update:name', next)
    return api
  },
  getPlaceholder: () => placeholderState.value,
  setPlaceholder: (value) => {
    const next = normalizeUi5String(value)
    if (next === placeholderState.value)
      return api
    placeholderState.value = next
    emit('update:placeholder', next)
    return api
  },
  getValueState: () => valueState.value,
  setValueState: (value) => {
    if (!['None', 'Success', 'Warning', 'Error', 'Information'].includes(value))
      throw new TypeError(`DatePicker valueState is invalid: ${value}`)
    if (value === valueState.value)
      return api
    valueState.value = value
    emit('update:valueState', value)
    return api
  },
  getValueStateText: () => valueStateText.value ?? '',
  setValueStateText: (value) => {
    const next = normalizeUi5NullableString(value)
    if (next === valueStateText.value)
      return api
    valueStateText.value = next
    emit('update:valueStateText', next)
    return api
  },
  getFormattedValueStateText: () => formattedValueStateText.value,
  setFormattedValueStateText: (value) => {
    const next = normalizeUi5NullableString(value)
    if (next === formattedValueStateText.value)
      return api
    formattedValueStateText.value = next
    emit('update:formattedValueStateText', next)
    return api
  },
  destroyFormattedValueStateText: () => api.setFormattedValueStateText(null),
  useEnabledPropagator: (value) => { enabledPropagatorInUse.value = Boolean(value) },
  getShowValueStateMessage: () => showValueStateMessage.value,
  setShowValueStateMessage: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker showValueStateMessage must be a boolean')
    if (value === showValueStateMessage.value)
      return api
    showValueStateMessage.value = value
    emit('update:showValueStateMessage', value)
    return api
  },
  getTextAlign: () => textAlign.value,
  setTextAlign: (value) => {
    if (!['Initial', 'Begin', 'Center', 'End', 'Left', 'Right'].includes(value))
      throw new TypeError(`DatePicker textAlign is invalid: ${value}`)
    if (value === textAlign.value)
      return api
    textAlign.value = value
    emit('update:textAlign', value)
    return api
  },
  getTextDirection: () => textDirection.value,
  setTextDirection: (value) => {
    if (!['Inherit', 'LTR', 'RTL'].includes(value))
      throw new TypeError(`DatePicker textDirection is invalid: ${value}`)
    if (value === textDirection.value)
      return api
    textDirection.value = value
    emit('update:textDirection', value)
    return api
  },
  getAccessibilityInfo: () => {
    const selectedDate = getSelectedDate()
    const value = validValue.value && selectedDate
      ? formatDate(selectedDate)
      : modelValueProperty.value || ''
    const required = requiredState.value ? getUi5InputBaseMessage('ELEMENT_REQUIRED') : ''
    const language = props.locale || (typeof navigator === 'undefined' ? 'en' : navigator.language)

    return {
      role: 'textbox',
      type: dateTimeMode.value ? dateInputRoleDescription.value : getUi5DatePickerAccessibilityType(language),
      description: [value || placeholderState.value || dateFormatPlaceholder.value, '', '', required].join(' ').trim(),
      focusable: enabledState.value,
      enabled: enabledState.value,
      editable: enabledState.value && editableState.value,
    }
  },
  attachLiveChange: (...args) => {
    return registerEventHandler('liveChange', args, false)
  },
  detachLiveChange: (handler, listener) => detachEventHandler('liveChange', handler as Ui5DatePickerEventHandler<unknown>, listener),
  fireLiveChange: (parameters) => {
    if (typeof parameters?.value !== 'string' || typeof parameters.previousValue !== 'string')
      throw new TypeError('DatePicker liveChange requires string value and previousValue parameters')
    emit('liveChange', parameters)
    api.fireEvent('liveChange', { ...parameters })
    return api
  },
  attachEvent: (eventId, ...args) => registerEventHandler(eventId, args, false),
  attachEventOnce: (eventId, ...args) => registerEventHandler(eventId, args, true),
  detachEvent: (eventId, handler, listener) => detachEventHandler(eventId, handler as Ui5DatePickerEventHandler<unknown>, listener),
  fireEvent: (eventId: string, parameters: Record<string, unknown> | boolean = {}, allowPreventDefault = false, _enableEventBubbling = false) => {
    const parametersObject = typeof parameters === 'boolean' ? {} : parameters
    const canPreventDefault = typeof parameters === 'boolean' ? parameters : allowPreventDefault
    if (typeof parametersObject !== 'object' || parametersObject === null || Array.isArray(parametersObject))
      throw new TypeError('EventProvider parameters must be an object')
    const result = dispatchEventProviderHandlers(normalizeEventId(eventId), parametersObject, canPreventDefault)
    return canPreventDefault ? !result.defaultPrevented : api
  },
  getValue: () => modelValueProperty.value ?? '',
  setValue: (value) => {
    const nextValue = normalizeUi5String(value)
    if (nextValue === (modelValueProperty.value ?? ''))
      return api
    const date = nextValue ? parseModelValue(nextValue) : undefined
    modelValueProperty.value = nextValue
    dateValueProperty.value = toDateValue(date)
    validValue.value = !nextValue.trim() || Boolean(date && isDateTimeWithinBounds(date))
    inputText.value = date ? formatDate(date) : nextValue
    rememberCommittedInputValue()
    emit('update:modelValue', nextValue)
    emit('update:dateValue', toDateValue(date))
    return api
  },
  getDateValue: () => dateValueProperty.value !== undefined
    ? dateValueProperty.value
    : toDateValue(getSelectedDate() ?? undefined),
  setDateValue: (value) => {
    if (value !== null && !isDateObject(value))
      throw new TypeError('DatePicker dateValue must be a Date or null')
    const date = value ? dateValueToDate(value) : undefined
    const current = getSelectedDate()
    const currentDateValue = dateValueProperty.value !== undefined
      ? dateValueProperty.value
      : toDateValue(current ?? undefined)
    if (currentDateValue?.getTime() === value?.getTime() || (!currentDateValue && !value))
      return api
    const nextValue = formatModelValue(date)
    const previousValue = modelValueProperty.value ?? ''
    modelValueProperty.value = nextValue
    dateValueProperty.value = value
    if (nextValue !== previousValue)
      emit('update:modelValue', nextValue)
    emit('update:dateValue', value)
    validValue.value = !date || isDateTimeWithinBounds(date)
    inputText.value = formatDate(date)
    rememberCommittedInputValue()
    return api
  },
  getDisplayFormat: () => displayFormatValue.value,
  setDisplayFormat: (value) => {
    const nextValue = normalizeUi5String(value)
    if (nextValue === displayFormatValue.value)
      return api
    displayFormatValue.value = nextValue
    syncOpenPickerViewToDisplayFormat()
    inputText.value = formatDate(getSelectedDate())
    rememberCommittedInputValue()
    emit('update:displayFormat', nextValue)
    return api
  },
  getValueFormat: () => valueFormatValue.value,
  setValueFormat: (value) => {
    const nextValue = normalizeUi5String(value)
    if (nextValue === valueFormatValue.value)
      return api
    valueFormatValue.value = nextValue
    reparseValueFormat()
    emit('update:valueFormat', nextValue)
    return api
  },
  getCalendarWeekNumbering: () => calendarWeekNumbering.value,
  setCalendarWeekNumbering: (value) => {
    if (value !== null && !['Default', 'ISO_8601', 'MiddleEastern', 'WesternTraditional'].includes(value))
      throw new TypeError(`DatePicker calendarWeekNumbering is invalid: ${value}`)
    if (value === calendarWeekNumbering.value)
      return api
    calendarWeekNumbering.value = value
    emit('update:calendarWeekNumbering', value)
    return api
  },
  getSpecialDates: () => {
    genericAggregationInitialized.add('specialDates')
    return [...specialDateSources.value]
  },
  addSpecialDate: (range) => {
    const normalized = normalizeSpecialDates([range])[0]
    if (normalized) {
      specialDateSources.value = [...specialDateSources.value, toRaw(range)]
      specialDates.value = [...specialDates.value, normalized]
      emitSpecialDatesUpdate()
    }
    return api
  },
  insertSpecialDate: (range, index) => {
    const normalized = normalizeSpecialDates([range])[0]
    if (normalized) {
      const next = [...specialDates.value]
      const sourceNext = [...specialDateSources.value]
      const insertionIndex = Math.max(0, Math.min(next.length, Math.trunc(index) || 0))
      next.splice(insertionIndex, 0, normalized)
      sourceNext.splice(insertionIndex, 0, toRaw(range))
      specialDateSources.value = sourceNext
      specialDates.value = next
      emitSpecialDatesUpdate()
    }
    return api
  },
  indexOfSpecialDate,
  removeSpecialDate: (range) => {
    const index = typeof range === 'number' ? range : indexOfSpecialDate(range)
    if (index < 0 || index >= specialDates.value.length)
      return null
    const next = [...specialDates.value]
    const sourceNext = [...specialDateSources.value]
    const [removed] = next.splice(index, 1)
    const [removedSource] = sourceNext.splice(index, 1)
    specialDateSources.value = sourceNext
    specialDates.value = next
    emitSpecialDatesUpdate()
    return removedSource ?? (removed ? cloneSpecialDate(removed) : null)
  },
  removeAllSpecialDates: () => {
    const removed = [...specialDateSources.value]
    specialDateSources.value = []
    specialDates.value = []
    emitSpecialDatesUpdate()
    return removed
  },
  destroySpecialDates: () => {
    specialDateSources.value = []
    specialDates.value = []
    emitSpecialDatesUpdate()
    return api
  },
  getShowCurrentDateButton: () => showCurrentDateButton.value,
  setShowCurrentDateButton: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker showCurrentDateButton must be a boolean')
    if (value === showCurrentDateButton.value)
      return api
    showCurrentDateButton.value = value
    emit('update:showCurrentDateButton', value)
    return api
  },
  setCurrentDateButton: value => api.setShowCurrentDateButton(value),
  getHideInput: () => hideInput.value,
  setHideInput: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker hideInput must be a boolean')
    if (value === hideInput.value)
      return api
    hideInput.value = value
    emit('update:hideInput', value)
    return api
  },
  getShowFooter: () => dateTimeMode.value ? false : showFooter.value,
  setShowFooter: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('DatePicker showFooter must be a boolean')
    if (dateTimeMode.value)
      return api
    if (value === showFooter.value)
      return api
    showFooter.value = value
    emit('update:showFooter', value)
    return api
  },
  openBy,
  getSecondaryCalendarType: () => secondaryCalendarType.value,
  setSecondaryCalendarType: (value) => {
    if (value !== null && !['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'].includes(value))
      throw new TypeError(`DatePicker secondaryCalendarType is invalid: ${value}`)
    if (value === secondaryCalendarType.value)
      return api
    secondaryCalendarType.value = value
    emit('update:secondaryCalendarType', value)
    return api
  },
  getDisplayFormatType: () => displayFormatType.value,
  setDisplayFormatType: (value) => {
    const nextValue = normalizeDisplayFormatType(value)
    if (nextValue === displayFormatType.value)
      return api
    displayFormatType.value = nextValue
    viewDate.value = startOfCalendarMonth(activeDate.value)
    if (!focused.value)
      inputText.value = formatDate(getSelectedDate())
    rememberCommittedInputValue(formatDate(getSelectedDate()))
    emit('update:displayFormatType', nextValue)
    return api
  },
  getMinDate: () => {
    return getBoundDate(minDateProperty, minBound.value)
  },
  setMinDate: (value) => {
    const normalized = validateBoundDate('minDate', value)
    const current = valueToDate(minDateProperty.value)
    const same = normalized === null
      ? !current
      : isDateObject(minDateProperty.value)
        ? normalized.getTime() === minDateProperty.value.getTime()
        : Boolean(current && specialDateDayValue(normalized) === specialDateDayValue(current))
    if (same)
      return api
    minDateProperty.value = normalized ?? undefined
    invalidateSelectedDateOutsideBounds('minDate')
    emit('update:minDate', normalized)
    return api
  },
  getMaxDate: () => {
    return getBoundDate(maxDateProperty, maxBound.value)
  },
  setMaxDate: (value) => {
    const normalized = validateBoundDate('maxDate', value)
    const current = valueToDate(maxDateProperty.value)
    const same = normalized === null
      ? !current
      : isDateObject(maxDateProperty.value)
        ? normalized.getTime() === maxDateProperty.value.getTime()
        : Boolean(current && specialDateDayValue(normalized) === specialDateDayValue(current))
    if (same)
      return api
    maxDateProperty.value = normalized ?? undefined
    invalidateSelectedDateOutsideBounds('maxDate')
    emit('update:maxDate', normalized)
    return api
  },
  getInitialFocusedDateValue: () => initialFocusedDateValue.value ? new Date(initialFocusedDateValue.value) : null,
  setInitialFocusedDateValue: (value) => {
    if (value !== null && (!isDateObject(value) || Number.isNaN(value.getTime())))
      throw new TypeError('DatePicker initialFocusedDateValue must be a valid Date or null')
    if ((value === null && initialFocusedDateValue.value === null)
      || (value && initialFocusedDateValue.value && value.getTime() === initialFocusedDateValue.value.getTime())) {
      return api
    }
    initialFocusedDateValue.value = value ? new Date(value) : null
    emit('update:initialFocusedDateValue', initialFocusedDateValue.value ? new Date(initialFocusedDateValue.value) : null)
    return api
  },
  getFormFormattedValue: () => formatDate(getSelectedDate()),
  getFormValueProperty: () => 'value',
  getFormObservingProperties: () => ['value'],
  getFormRenderAsControl: () => false,
  isValidValue: () => validValue.value,
  getWidth: () => width.value || '100%',
  setWidth: (value) => {
    const nextWidth = value || '100%'
    validateWidth(nextWidth)
    if (nextWidth === width.value)
      return api
    width.value = nextWidth
    emit('update:width', nextWidth)
    return api
  },
  getLegend: () => {
    genericAssociationInitialized.add('legend')
    return typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
  },
  setLegend: (value) => {
    if (value !== null && typeof value !== 'string' && typeof value.getId !== 'function')
      throw new TypeError('DatePicker legend must be a control with getId(), an ID string, or null')
    const nextLegendId = typeof value === 'string' ? value : value?.getId() ?? null
    const currentLegendId = typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
    if (nextLegendId === currentLegendId)
      return api
    legend.value = value
    emit('update:legend', value)
    return api
  },
  getAriaLabelledBy: () => {
    genericAssociationInitialized.add('ariaLabelledBy')
    return [...ariaLabelledBy.value]
  },
  addAriaLabelledBy: value => addAriaAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: value => removeAriaAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => removeAllAriaAssociation('ariaLabelledBy'),
  getAriaDescribedBy: () => {
    genericAssociationInitialized.add('ariaDescribedBy')
    return [...ariaDescribedBy.value]
  },
  addAriaDescribedBy: value => addAriaAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: value => removeAriaAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => removeAllAriaAssociation('ariaDescribedBy'),
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  getVisible: () => visible.value,
  setVisible,
  getMetadata: () => ui5DatePickerMetadata,
  isA: name => ui5DatePickerMetadata.isA(name),
} as Ui5DatePickerApiCore
api = apiCore as unknown as Ui5DatePickerPublicApi

for (const eventId of Object.keys(ui5DatePickerMetadata.getAllEvents()).filter(eventId => eventId !== 'liveChange')) {
  const suffix = `${eventId[0]!.toUpperCase()}${eventId.slice(1)}`
  Object.assign(api, {
    [`attach${suffix}`]: (...args: unknown[]) => api.attachEvent(eventId, ...args as Ui5DatePickerEventAttachArguments),
    [`detach${suffix}`]: (handler: Ui5DatePickerEventHandler<unknown>, listener?: unknown) => api.detachEvent(eventId, handler, listener),
    [`fire${suffix}`]: (parameters: Record<string, unknown> = {}) => {
      api.fireEvent(eventId, parameters)
      return api
    },
  })
}

Object.assign(api, {
  setParent: (parent: unknown, aggregationName?: string) => {
    if (parent && parentState.value?.parent && parentState.value.parent !== parent)
      throw new Error('DatePicker already belongs to another parent')
    parentState.value = parent ? { parent, aggregationName } : null
    return api
  },
})

withUi5ManagedObjectFallbacks(api, ui5DatePickerMetadata, { instance: getCurrentInstance() })
defineExpose(api)

function changeCalendarPage(direction: number) {
  if ((direction < 0 && !canNavigateCalendarPrevious.value) || (direction > 0 && !canNavigateCalendarNext.value))
    return
  if (calendarView.value === 'days') {
    viewDate.value = addCalendarMonths(viewDate.value, direction)
  }
  else if (calendarView.value === 'months') {
    viewDate.value = addCalendarYears(viewDate.value, direction)
  }
  else {
    viewDate.value = addCalendarYears(viewDate.value, direction * 20)
  }
  emitNavigate()
  nextTick(updatePopupPosition)
}

function goToToday() {
  const today = valueToDate(todayValue.value)!
  const todayDateValue = dateToValue(today)
  const boundedDateValue = minBound.value && todayDateValue < minBound.value
    ? minBound.value
    : maxBound.value && todayDateValue > maxBound.value ? maxBound.value : todayDateValue
  const boundedDate = valueToDate(boundedDateValue)!
  activeDate.value = boundedDate
  viewDate.value = startOfCalendarMonth(boundedDate)
  emitNavigate()
  nextTick(() => {
    updatePopupPosition()
    popupRef.value?.querySelector<HTMLElement>(`[data-date="${dateToValue(activeDate.value)}"]`)?.focus()
  })
}

function commitDate(date: Date) {
  if (!isDateTimeWithinBounds(date))
    return
  const value = formatModelValue(date)
  const previousDate = getSelectedDate()
  const changed = !previousDate || (dateTimeMode.value
    ? previousDate.getTime() !== date.getTime()
    : dateToValue(previousDate) !== dateToValue(date))
  const shouldPublish = changed || !validValue.value
  validValue.value = true
  lastInvalidInputChangeValue.value = null
  if (shouldPublish) {
    publishDate(date)
    emit('change', value, true)
    api.fireEvent('change', { value, valid: true })
  }
  inputText.value = formatDate(date)
  rememberCommittedInputValue()
  closePicker()
  focusAfterClose()
}

function selectDate(date: Date) {
  if (showPickerFooter.value) {
    draftDate.value = date
    activeDate.value = date
    if (dateTimeMode.value && (phoneMode.value || highZoomActive.value))
      selectDateTimeTab('Clk')
    return
  }
  commitDate(date)
}

function confirmDateSelection() {
  const selectedDate = draftDate.value ?? getSelectedDate()
  const date = selectedDate && dateTimeMode.value ? withDraftTime(selectedDate) : selectedDate
  if (date && isDateTimeWithinBounds(date))
    commitDate(date)
}

function cancelDateSelection() {
  closePicker()
  focusAfterClose()
}

function chooseMonth(month: Date) {
  viewDate.value = startOfCalendarMonth(month)
  if (!displayFormatFields.value.has('day')) {
    const date = startOfCalendarMonth(month)
    draftDate.value = date
    activeDate.value = date
    if (!showPickerFooter.value)
      commitDate(date)
    else
      emitNavigate()
    return
  }
  calendarView.value = 'days'
  emitNavigate()
  nextTick(updatePopupPosition)
}

function chooseYear(year: Date) {
  if (!displayFormatFields.value.has('month') && !displayFormatFields.value.has('day')) {
    const date = startOfCalendarYear(year)
    viewDate.value = date
    draftDate.value = date
    activeDate.value = date
    if (!showPickerFooter.value)
      commitDate(date)
    else
      emitNavigate()
    return
  }
  const currentMonths = calendarMonthsInYear(viewDate.value)
  const monthIndex = Math.max(0, currentMonths.findIndex(month => calendarMonthKey(month) === viewMonthKey.value))
  const targetMonths = calendarMonthsInYear(year)
  viewDate.value = targetMonths[Math.min(monthIndex, targetMonths.length - 1)] ?? startOfCalendarYear(year)
  calendarView.value = 'months'
}

function onPickerGridKeydown(event: KeyboardEvent) {
  const grid = event.currentTarget as HTMLElement
  const items = [...grid.querySelectorAll<HTMLElement>('[role="gridcell"]')]
  const currentIndex = items.indexOf(event.target as HTMLElement)
  if (currentIndex < 0)
    return

  const columns = grid.classList.contains('sapUiCalYearPicker') ? 2 : 4
  const keyOffsets: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -columns,
    ArrowDown: columns,
  }
  let targetIndex = keyOffsets[event.key] === undefined ? currentIndex : currentIndex + keyOffsets[event.key]!

  if (event.key === 'Home') {
    targetIndex = event.ctrlKey || event.metaKey
      ? 0
      : Math.floor(currentIndex / columns) * columns
  }
  else if (event.key === 'End') {
    targetIndex = event.ctrlKey || event.metaKey
      ? items.length - 1
      : Math.min(items.length - 1, Math.floor(currentIndex / columns) * columns + columns - 1)
  }
  else if (keyOffsets[event.key] === undefined) {
    return
  }

  event.preventDefault()
  const step = targetIndex >= currentIndex ? 1 : -1
  while (targetIndex >= 0 && targetIndex < items.length && items[targetIndex]?.getAttribute('aria-disabled') === 'true')
    targetIndex += step
  items[targetIndex]?.focus()
}

function dateAtCalendarMonthOffset(date: Date, offset: number) {
  const currentStart = startOfCalendarMonth(date)
  const targetStart = addCalendarMonths(currentStart, offset)
  const nextStart = addCalendarMonths(targetStart, 1)
  const daysInTarget = Math.round((nextStart.getTime() - targetStart.getTime()) / 86_400_000)
  const dayOffset = Math.round((date.getTime() - currentStart.getTime()) / 86_400_000)
  return makeUtcDate(targetStart.getUTCFullYear(), targetStart.getUTCMonth(), targetStart.getUTCDate() + Math.min(dayOffset, daysInTarget - 1))
}

function dateAtCalendarYearOffset(date: Date, offset: number) {
  const currentMonths = calendarMonthsInYear(date)
  const currentMonthIndex = Math.max(0, currentMonths.findIndex(month => calendarMonthKey(month) === calendarMonthKey(date)))
  const targetMonths = calendarMonthsInYear(addCalendarYears(date, offset))
  const targetStart = targetMonths[Math.min(currentMonthIndex, targetMonths.length - 1)] ?? startOfCalendarYear(date)
  const nextStart = targetMonths[Math.min(currentMonthIndex + 1, targetMonths.length - 1)] ?? addCalendarYears(targetStart, 1)
  const targetEnd = currentMonthIndex + 1 < targetMonths.length
    ? makeUtcDate(nextStart.getUTCFullYear(), nextStart.getUTCMonth(), nextStart.getUTCDate() - 1)
    : makeUtcDate(addCalendarYears(targetStart, 1).getUTCFullYear(), addCalendarYears(targetStart, 1).getUTCMonth(), addCalendarYears(targetStart, 1).getUTCDate() - 1)
  const daysInTarget = Math.round((targetEnd.getTime() - targetStart.getTime()) / 86_400_000) + 1
  const dayOffset = Math.round((date.getTime() - startOfCalendarMonth(date).getTime()) / 86_400_000)
  return makeUtcDate(targetStart.getUTCFullYear(), targetStart.getUTCMonth(), targetStart.getUTCDate() + Math.min(dayOffset, daysInTarget - 1))
}

function changeSelectedDate(unit: 'day' | 'month' | 'year', amount: number, event: KeyboardEvent) {
  if (!enabledState.value || !editableState.value)
    return
  const current = getSelectedDate()
  if (!current)
    return
  const target = unit === 'day'
    ? makeUtcDate(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + amount)
    : unit === 'month'
      ? dateAtCalendarMonthOffset(current, amount)
      : dateAtCalendarYearOffset(current, amount)
  const boundedDate = clampDateToBounds(target)
  if (dateToValue(boundedDate) === dateToValue(current))
    return
  const value = formatModelValue(boundedDate)
  validValue.value = true
  publishDate(boundedDate)
  inputText.value = formatDate(boundedDate)
  emit('change', value, true, event)
  api.fireEvent('change', { value, valid: true, originalEvent: event })
}

function moveActiveDate(days: number) {
  const target = makeUtcDate(activeDate.value.getUTCFullYear(), activeDate.value.getUTCMonth(), activeDate.value.getUTCDate() + days)
  if (!isDateWithinBounds(target))
    return
  focusCalendarDate(target)
}

function focusCalendarDate(date: Date) {
  const target = makeUtcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  activeDate.value = target
  if (calendarMonthKey(target) !== viewMonthKey.value)
    viewDate.value = startOfCalendarMonth(target)
  nextTick(() => popupRef.value?.querySelector<HTMLElement>(`[data-date="${dateToValue(target)}"]`)?.focus())
}

function onDayKeydown(event: KeyboardEvent) {
  const rootDirection = rootRef.value ? getComputedStyle(rootRef.value).direction : 'ltr'
  const isRtl = rootDirection === 'rtl' || rootRef.value?.closest<HTMLElement>('[dir]')?.dir.toLowerCase() === 'rtl'
  const moves: Record<string, number> = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1, ArrowUp: -7, ArrowDown: 7 }
  if (moves[event.key] !== undefined) {
    event.preventDefault()
    moveActiveDate(moves[event.key]!)
  }
  else if ((event.key === 'Home' || event.key === 'End') && !event.altKey) {
    const current = event.currentTarget as HTMLElement
    const cells = event.ctrlKey || event.metaKey
      ? [...(popupRef.value?.querySelectorAll<HTMLElement>('.sapUiCalMonthView .sapUiCalItem') ?? [])]
      : [...(current.parentElement?.querySelectorAll<HTMLElement>(':scope > .sapUiCalItem') ?? [])]
    const target = event.key === 'Home' ? cells[0] : cells.at(-1)
    const value = target?.dataset.date
    const date = value ? valueToDate(value) : undefined
    if (date) {
      event.preventDefault()
      focusCalendarDate(date)
    }
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    const direction = event.key === 'PageDown' ? 1 : -1
    const target = event.ctrlKey || event.metaKey
      ? dateAtCalendarYearOffset(activeDate.value, direction * 10)
      : event.shiftKey
        ? dateAtCalendarYearOffset(activeDate.value, direction)
        : dateAtCalendarMonthOffset(activeDate.value, direction)
    if (!isDateWithinBounds(target))
      return
    activeDate.value = target
    viewDate.value = startOfCalendarMonth(activeDate.value)
    nextTick(() => popupRef.value?.querySelector<HTMLElement>(`[data-date="${dateToValue(activeDate.value)}"]`)?.focus())
  }
  else if (event.key === 'Escape') {
    event.preventDefault()
    closePicker()
    focusAfterClose()
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    const cell = event.currentTarget as HTMLElement
    if (cell.getAttribute('aria-disabled') !== 'true') {
      const value = cell.dataset.date
      const date = value ? valueToDate(value) : undefined
      if (date)
        selectDate(date)
    }
  }
}

function onPopupKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (event.defaultPrevented)
      return
    event.preventDefault()
    closePicker()
    focusAfterClose()
  }
  else if (event.key === 'F4' && !event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey) {
    event.preventDefault()
    if (calendarView.value === 'days') {
      calendarView.value = 'months'
      nextTick(() => popupRef.value?.querySelector<HTMLElement>('.ui5-datepicker-months [aria-selected="true"]:not([aria-disabled="true"])')?.focus())
    }
  }
  else if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault()
    const selected = draftDate.value ?? getSelectedDate()
    if (selected)
      commitDate(selected)
    else
      cancelDateSelection()
  }
}

function allowedInputCharacters() {
  if (['short', 'medium', 'long', 'full'].includes(displayFormat.value)) {
    const parts = new Intl.DateTimeFormat(locale.value, {
      dateStyle: displayFormat.value as Intl.DateTimeFormatOptions['dateStyle'],
      calendar: displayCalendarName.value,
      timeZone: 'UTC',
    }).formatToParts(makeUtcDate(2006, 10, 22))
    if (parts.some(part => !['day', 'month', 'year', 'literal'].includes(part.type))
      || parts.some(part => part.type === 'month' && /\p{L}/u.test(part.value))) {
      return ''
    }
    return [...new Set(`0123456789${parts.filter(part => part.type === 'literal').map(part => part.value).join('')}`)].join('')
  }

  const pattern = displayFormat.value
  if (pattern.includes('\''))
    return ''
  const tokens = /GGGGG|GGGG|GGG|GG|G|yyyy|yy|y|MMMM|MMM|MM|M|dd|d/g
  let lastIndex = 0
  let tokenMatch: RegExpExecArray | null
  let hasNumericField = false
  let literals = ''
  while (true) {
    tokenMatch = tokens.exec(pattern)
    if (!tokenMatch)
      break
    const literal = pattern.slice(lastIndex, tokenMatch.index)
    if (/[a-z]/i.test(literal))
      return ''
    literals += literal
    const token = tokenMatch[0]
    if (token.startsWith('G') || token === 'MMM' || token === 'MMMM')
      return ''
    hasNumericField = true
    lastIndex = tokenMatch.index + token.length
  }
  const trailingLiteral = pattern.slice(lastIndex)
  if (/[a-z]/i.test(trailingLiteral) || !hasNumericField)
    return ''
  literals += trailingLiteral
  return [...new Set(`0123456789${literals}`)].join('')
}

function onInputKeypress(event: KeyboardEvent) {
  if (!event.charCode || event.metaKey || event.ctrlKey)
    return
  const allowedCharacters = allowedInputCharacters()
  const character = String.fromCharCode(event.charCode)
  if (character && allowedCharacters && !allowedCharacters.includes(character))
    event.preventDefault()
}

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  handleInputValue(value, event)
}

function handleInputValue(value: string, event: Event) {
  const previousValue = previousInputValue.value
  inputText.value = value
  emit('input', value, event)
  if (Reflect.get(event, '_sapui_invalid') === true)
    return
  api.fireEvent('input', { value, originalEvent: event })
  if (value !== previousValue) {
    api.fireLiveChange({ value, previousValue })
    previousInputValue.value = value
  }
}

function onInputFocus() {
  focused.value = true
  previousInputValue.value = inputText.value
  openValueStateMessage()
}

function onInputBlur(event: FocusEvent) {
  focused.value = false
  closeValueStateMessage()
  commitInput(event)
}

function commitInput(event?: Event) {
  if (inputText.value === formatDate(getSelectedDate()) && validValue.value)
    return

  const date = parseInputDate(inputText.value)
  const withinBounds = Boolean(date && isDateTimeWithinBounds(date))
  validValue.value = !inputText.value.trim() || withinBounds
  if (date && withinBounds) {
    lastInvalidInputChangeValue.value = null
    const value = formatModelValue(date)
    publishDate(date)
    emit('change', value, true, event)
    api.fireEvent('change', { value, valid: true, originalEvent: event })
    inputText.value = formatDate(date)
    rememberCommittedInputValue()
  }
  else if (!inputText.value.trim()) {
    lastInvalidInputChangeValue.value = null
    publishDate()
    emit('change', '', true, event)
    api.fireEvent('change', { value: '', valid: true, originalEvent: event })
    rememberCommittedInputValue()
  }
  else {
    if (lastInvalidInputChangeValue.value !== inputText.value) {
      lastInvalidInputChangeValue.value = inputText.value
      emit('change', inputText.value, false, event)
      api.fireEvent('change', { value: inputText.value, valid: false, originalEvent: event })
    }
  }
}

function onInputKeydown(event: KeyboardEvent) {
  if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey) {
    event.preventDefault()
    if (isOpen.value) {
      const selected = draftDate.value ?? getSelectedDate()
      if (selected)
        commitDate(selected)
      else
        cancelDateSelection()
    }
    else {
      openPicker()
    }
  }
  else if (event.key === 'F4' && !event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey) {
    event.preventDefault()
    if (!isOpen.value)
      openPicker()
  }
  else if (event.key === 'Escape') {
    if (isOpen.value) {
      event.preventDefault()
      revertInputValueOnEscape()
      closePicker()
    }
    else if (revertInputValueOnEscape()) {
      event.preventDefault()
    }
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    const amount = event.key === 'PageUp' ? 1 : -1
    let unit: 'day' | 'month' | 'year'
    if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      if (initialCalendarView.value !== 'days')
        return
      unit = 'day'
    }
    else if (!event.ctrlKey && event.shiftKey) {
      if (initialCalendarView.value === 'years')
        return
      unit = 'month'
    }
    else {
      unit = 'year'
    }
    changeSelectedDate(unit, amount, event)
  }
  else if (event.key === 'Enter') {
    commitInput(event)
  }
}

function revertInputValueOnEscape() {
  const previousValue = inputText.value
  const previousDate = parseInputDate(previousValue)
  const lastDate = parseModelValue(lastCommittedModelValue.value)
  const previousComparable = previousDate ? formatModelValue(previousDate) : previousValue
  const lastComparable = lastDate ? formatModelValue(lastDate) : lastCommittedModelValue.value
  if (previousComparable === lastComparable)
    return false

  inputText.value = lastCommittedInputText.value
  api.fireLiveChange({ value: lastCommittedInputText.value, previousValue, escPressed: true, newValue: lastCommittedInputText.value })
  return true
}

watch(() => [props.modelValue, props.dateValue] as const, ([modelValue, dateValue]) => {
  modelValueProperty.value = normalizeUi5String(modelValue)
  dateValueProperty.value = dateValue
  if (!focused.value)
    inputText.value = formatDate(getSelectedDate())
  rememberCommittedInputValue(formatDate(getSelectedDate()))
}, { immediate: true })
watch(dateTimeTimeZoneLabel, (label) => {
  if (!label)
    closeTimezonePopup()
})
watch([dateTimeTimeZone, dateTimeTimezoneBound], ([timezone, timezoneBound], [previousTimezone, wasTimezoneBound]) => {
  if (timezoneBound && wasTimezoneBound && timezone !== previousTimezone)
    reformatTimezoneBoundValue()
})
watch(() => props.hideInput, value => hideInput.value = value)
watch(() => props.showFooter, value => showFooter.value = value)
watch(() => props.showCurrentDateButton, value => showCurrentDateButton.value = value)
watch(() => props.displayFormat, (value) => {
  displayFormatValue.value = normalizeUi5String(value)
  syncOpenPickerViewToDisplayFormat()
  if (!focused.value)
    inputText.value = formatDate(getSelectedDate())
  rememberCommittedInputValue(formatDate(getSelectedDate()))
})
watch(() => props.valueFormat, (value) => {
  valueFormatValue.value = normalizeUi5String(value)
  reparseValueFormat()
})
watch(() => props.specialDates, (value) => {
  specialDateSources.value = (value ?? []).map(range => toRaw(range))
  specialDates.value = normalizeSpecialDates(value)
}, { deep: true })
watch(() => props.calendarWeekNumbering, value => calendarWeekNumbering.value = value)
watch(() => props.displayFormatType, (value) => {
  displayFormatType.value = normalizeDisplayFormatType(value)
  viewDate.value = startOfCalendarMonth(activeDate.value)
  if (!focused.value)
    inputText.value = formatDate(getSelectedDate())
  rememberCommittedInputValue(formatDate(getSelectedDate()))
})
watch(() => props.secondaryCalendarType, value => secondaryCalendarType.value = value)
watch(() => [props.minDate, props.maxDate] as const, ([minDate, maxDate]) => {
  minDateProperty.value = minDate
  maxDateProperty.value = maxDate
  invalidateSelectedDateOutsideBounds()
})
watch(() => props.initialFocusedDateValue, value => initialFocusedDateValue.value = value ? new Date(value) : null)
watch(() => props.width, (value) => {
  validateWidth(value)
  width.value = value
})
watch(() => props.enabled, (value) => {
  enabledState.value = value
  if (!value) {
    closePicker()
    closeValueStateMessage()
  }
})
watch(() => props.editable, (value) => {
  editableState.value = value
  if (!value) {
    closePicker()
    closeValueStateMessage()
  }
})
watch(() => props.required, value => requiredState.value = value)
watch(() => props.name, value => nameState.value = normalizeUi5String(value))
watch(() => props.placeholder, value => placeholderState.value = normalizeUi5String(value))
watch(() => props.valueState, value => valueState.value = value)
watch(() => props.valueStateText, value => valueStateText.value = normalizeUi5NullableString(value))
watch(() => props.formattedValueStateText, value => formattedValueStateText.value = normalizeUi5NullableString(value))
watch(() => props.showValueStateMessage, value => showValueStateMessage.value = value)
watch([activeValueState, valueState, valueStateText, showValueStateMessage, isOpen, visible], ([active, , , show, popupOpen, controlVisible]) => {
  if (!active || !show || popupOpen || !controlVisible || !focused.value)
    closeValueStateMessage()
  else
    openValueStateMessage()
})
watch(() => props.textAlign, value => textAlign.value = value)
watch(() => props.textDirection, value => textDirection.value = value)
watch(() => props.legend, value => legend.value = value ?? null)
watch(() => props.ariaLabelledBy, value => ariaLabelledBy.value = normalizeAssociationIds(value), { deep: true })
watch(() => props.ariaDescribedBy, value => ariaDescribedBy.value = normalizeAssociationIds(value), { deep: true })
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...value], { deep: true })
watch(() => props.tooltip, value => setTooltip(value), { immediate: true })
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null), { immediate: true })
watch(() => props.dependents, value => setDependentsValue(value ?? []), { immediate: true })
watch(() => props.dragDropConfig, value => setDragDropConfigValue(value ?? []), { immediate: true })
watch(() => props.blocked, (value) => {
  blockedState.value = value
  if (value) {
    closePicker()
    closeValueStateMessage()
  }
})
watch(() => props.busy, value => busyState.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch(() => props.visible, (value) => {
  visible.value = value
  if (!value) {
    closePicker()
    closeValueStateMessage()
  }
})
watch([busyState, busyIndicatorDelay], ([isBusy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!isBusy) {
    const indicator = rootRef.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')
    restoreBusyFocus = Boolean(indicator && rootRef.value?.ownerDocument.activeElement === indicator)
    busyIndicatorVisible.value = false
    return
  }
  const root = rootRef.value
  const activeElement = root?.ownerDocument.activeElement
  focusBeforeBusy = typeof HTMLElement !== 'undefined' && activeElement instanceof HTMLElement && root?.contains(activeElement) ? activeElement : null
  closePicker()
  closeValueStateMessage()
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorTimer = undefined
    if (busyState.value)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(busyIndicatorVisible, async (shown) => {
  await nextTick()
  const root = rootRef.value
  if (shown) {
    root?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus({ preventScroll: true })
  }
  else if (restoreBusyFocus && !blockedState.value) {
    const target = focusBeforeBusy?.isConnected ? focusBeforeBusy : api.getFocusDomRef()
    target?.focus({ preventScroll: true })
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
  else if (!shown) {
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
})

function destroyOwnedResources() {
  if (resourcesDestroyed)
    return
  resourcesDestroyed = true
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  closeValueStateMessage()
  unsubscribeLegend?.()
  unsubscribeLegend = undefined
  destroyLayoutData()
  destroyDependents()
  destroyDragDropConfig()
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null).destroy()
  }
  customDataUnsubscribes.clear()
  for (const registration of browserEventRegistrations)
    detachBrowserRegistration(registration)
  browserEventRegistrations.length = 0
  for (const registration of eventDelegateRegistrations)
    detachDelegateRegistration(registration)
  eventDelegateRegistrations.length = 0
  eventProviderHandlers.clear()
  for (const active of propertyBindings.values())
    disposePropertyBinding(active)
  propertyBindings.clear()
  for (const active of aggregationBindings.values()) {
    const items = disposeAggregationBinding(active)
    destroyBoundAggregationItems(items)
  }
  aggregationBindings.clear()
  for (const name of modelContext.getOwnModels().keys())
    modelContext.setModel(undefined, name)
  for (const active of objectBindings.values())
    disposeObjectBinding(active, false)
  objectBindings.clear()
  for (const name of ownBindingContexts.keys())
    modelContext.setBindingContext(undefined, name)
  for (const name of nullBindingContexts)
    modelContext.setBindingContext(undefined, name)
  ownBindingContexts.clear()
  nullBindingContexts.clear()
  const currentTooltip = tooltip.value
  setTooltip(null)
  if (currentTooltip && typeof currentTooltip !== 'string')
    currentTooltip.destroy?.()
}

watch(legend, (value) => {
  unsubscribeLegend?.()
  unsubscribeLegend = undefined
  legendFilter.value = null
  const legendId = typeof value === 'string' ? value : value?.getId()
  if (legendId)
    unsubscribeLegend = subscribeCalendarLegend(legendId, state => legendFilter.value = state.filter)
}, { immediate: true })
function onHighZoomViewportResize() {
  const next = isHighZoomViewport()
  if (next !== highZoomActive.value)
    highZoomActive.value = next
}
onMounted(() => {
  window.addEventListener('resize', onHighZoomViewportResize)
  window.visualViewport?.addEventListener('resize', onHighZoomViewportResize)
  syncManagedDomListeners()
  notifyEventDelegates('onAfterRendering')
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onHighZoomViewportResize)
  window.visualViewport?.removeEventListener('resize', onHighZoomViewportResize)
})
watch(highZoomActive, (active) => {
  if (active && isOpen.value && !draftDate.value)
    draftDate.value = getSelectedDate() ?? activeDate.value
})
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => {
  syncManagedDomListeners()
  notifyEventDelegates('onAfterRendering')
})
onBeforeUnmount(() => {
  destroyStarted.value = true
  destroyOwnedResources()
  destroyed.value = true
})
onBeforeUnmount(detachValueStateMessageListeners)

watch(calendarView, () => nextTick(updatePopupPosition))
onBeforeUnmount(detachPopupListeners)
onBeforeUnmount(detachTimezonePopupListeners)
</script>

<template>
  <div
    v-if="visible && !destroyed"
    v-bind="rootAttributes"
    :id="controlId"
    ref="rootRef"
    :class="rootClasses"
    :style="rootStyle"
    :title="tooltipTitle"
    :aria-busy="busyIndicatorVisible || undefined"
    :data-ui5-field-group-ids="fieldGroupIds.join(',') || undefined"
    @focusout="onRootFocusOut"
    @selectstart="onSelectStart"
  >
    <div
      :id="`${controlId}-content`"
      class="sapMInputBaseContentWrapper"
      :style="{ width: '100%' }"
      :inert="busyIndicatorVisible || blockedState || undefined"
      :class="[
        { sapMInputBaseDisabledWrapper: !enabledState, sapMInputBaseReadonlyWrapper: enabledState && !editableState, sapMInputBaseContentWrapperState: activeValueState },
        activeValueState ? `sapMInputBaseContentWrapper${valueState}` : undefined,
      ]"
    >
      <input
        :id="inputId"
        ref="inputRef"
        class="sapMInputBaseInner"
        type="text"
        :name="nameState || undefined"
        :value="inputText"
        :placeholder="placeholderState || dateFormatPlaceholder"
        :style="inputStyle"
        :dir="textDirection === 'Inherit' ? undefined : textDirection.toLowerCase()"
        autocomplete="off"
        :maxlength="512"
        :required="requiredState || undefined"
        :disabled="!enabledState || undefined"
        :readonly="!editableState || phoneMode || undefined"
        :aria-label="ariaLabel"
        :aria-labelledby="ariaLabelledByText"
        :aria-describedby="inputAriaDescribedBy"
        :aria-invalid="activeValueState && valueState === 'Error' ? 'true' : undefined"
        :aria-errormessage="activeValueState && valueState === 'Error' ? valueStateMessageId : undefined"
        :aria-haspopup="editableState && enabledState ? (dateTimeMode ? 'dialog' : 'grid') : undefined"
        :aria-readonly="phoneMode && editableState && enabledState ? 'false' : undefined"
        :aria-roledescription="dateInputRoleDescription"
        @focus="onInputFocus"
        @click="highZoomActive && (isOpen ? confirmDateSelection() : openPicker(rootRef))"
        @blur="onInputBlur"
        @input="onInput"
        @keypress="onInputKeypress"
        @keydown="onInputKeydown"
      >
      <div
        v-if="dateTimeTimeZoneLabel"
        :id="`${controlId}-timezoneLabel`"
        ref="timezoneLabelRef"
        class="sapMDTPTimezoneLabel"
        role="button"
        tabindex="0"
        aria-haspopup="dialog"
        :aria-expanded="timezonePopupOpen"
        :aria-controls="`${controlId}-timezonePopover`"
        @click="toggleTimezonePopup"
        @keydown.enter.prevent="toggleTimezonePopup"
        @keydown.space.prevent="toggleTimezonePopup"
      >
        <span :id="`${controlId}-timezoneID`">{{ dateTimeTimeZoneLabel }}</span>
      </div>
      <span v-if="dateTimeTimeZoneLabel" class="sapMDummyContent">{{ formatDate(makeUtcDate(2000, 10, 20)) }}</span>
      <div v-if="editableState && !highZoomActive" class="sapMInputBaseIconContainer" tabindex="-1">
        <button
          class="sapMInputBaseIcon sapMInputBaseIconEvents sapMInputBaseIconOnly ui5-datepicker-trigger"
          type="button"
          :disabled="!enabledState"
          tabindex="-1"
          :aria-disabled="!enabledState || undefined"
          :aria-label="openPickerAccessibleName"
          @mousedown.prevent
          @click="enabledState && (isOpen ? closePicker() : openPicker())"
        >
          <span class="sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry[dateTimeMode ? 'date-time' : 'appointment-2'].content" style="font-family: 'SAP-icons'" />
        </button>
      </div>
    </div>
    <span v-if="activeValueState" :id="valueStateMessageId" class="sapUiPseudoInvisibleText">{{ valueStateAnnouncement }}</span>
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      :id="`${controlId}-busyIndicator`"
      class="sapUiBlockLayer"
      :size="busyIndicatorSize"
      :label="busyLabel"
      :value-text="busyValueText"
    />
    <div
      v-else-if="blockedState"
      :id="`${controlId}-blockedLayer`"
      class="sapUiBlockLayer sapUiBlockLayerOnly"
      tabindex="0"
    />
  </div>
  <span
    v-else-if="!destroyed"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />

  <Teleport to="body">
    <div v-if="isOpen && phoneMode" class="ui5-vue-datepicker-phone-backdrop sapMDialogBlockLayer" aria-hidden="true" />
    <div v-if="timezonePopupOpen && phoneMode" class="ui5-vue-datepicker-timezone-backdrop sapMDialogBlockLayer" aria-hidden="true" @click="closeTimezonePopup" />
    <div
      v-if="isOpen"
      :id="calendarId"
      ref="popupRef"
      class="sapMResponsivePopover sapMRPCalendar ui5-vue-datepicker-popup"
      :class="[phoneMode ? ['sapMDialog', 'sapMDialog-CTX', 'sapMPopup-CTX', 'sapMDialogStretched', 'sapMDialogPhone', 'sapUiPopupInitial', 'sapUiShd', 'sapUiUserSelectable', 'sapMDialogOpen', 'ui5-vue-datepicker-phone-dialog'] : ['sapMPopover', 'sapMPopoverWithoutBar', 'sapMPopoverWithoutSubHeader', 'sapMPopoverWithFooter', 'sapMPopup-CTX', 'sapUiShd'], { 'sapMDateTimePopup': dateTimeMode, 'ui5-vue-datepicker-popup-secondary': Boolean(effectiveSecondaryCalendarType), 'ui5-vue-datepicker-popup-high-zoom': highZoomActive }]"
      :style="popupStyle"
      role="dialog"
      :aria-modal="phoneMode ? 'true' : undefined"
      :aria-labelledby="popupAccessibleNameId"
      @keydown="onPhoneDialogKeydown"
    >
      <span :id="popupAccessibleNameId" class="sapUiInvisibleText">{{ popupAccessibleName }}</span>
      <header v-if="phoneMode" class="ui5-vue-datepicker-dialog-header sapMDialogTitle sapMBar sapMHeader-CTX">
        <span class="sapMTitle">{{ popupAccessibleLabel }}</span>
      </header>
      <div :class="phoneMode ? 'sapMDialogSection ui5-vue-datepicker-dialog-content' : 'sapMPopoverCont sapUiScrollDelegate'" :style="popupContentStyle" @keydown="onPopupKeydown">
        <div :class="phoneMode ? 'sapMDialogScroll' : ''">
          <div :class="phoneMode ? 'sapMDialogScrollCont sapMDialogStretchContent' : ''">
            <div :class="dateTimeMode ? ['sapMDateTimePopupCont', 'sapMTimePickerDropDown', { sapMDTPHighZoom: highZoomActive }] : undefined">
              <div v-if="dateTimeMode && (phoneMode || highZoomActive)" class="sapMTimePickerSwitch">
                <Ui5SegmentedButton :id="`${controlId}-Switch`" :items="dateTimeSwitcherItems" :selected-key="dateTimeTab" @selection-change="onDateTimeSwitcherSelection" />
              </div>
              <div v-if="highZoomActive" v-show="!dateTimeMode || dateTimeTab === 'Cal'" class="sapMDPHZInputs">
                <div :id="`${controlId}-hz-inputs`" class="sapMDPHZContainer" :style="{ display: highZoomYearPickerOpen ? 'none' : undefined }">
                  <div v-if="highZoomYearVisible" class="sapMDPHZRow">
                    <Ui5Label :id="`${controlId}-hz-year-label`" :text="getUi5SapMMessage(locale, 'DATEPICKER_HZ_YEAR_LABEL')" :label-for="`${controlId}-hz-year-inner`" :show-colon="true" />
                    <Ui5Input :id="`${controlId}-hz-year`" width="100%" type="Number" :model-value="String(highZoomParts.year)" :show-value-help="true" value-help-icon-src="sap-icon://slim-arrow-down" :value-state="highZoomValidation.yearInvalid ? 'Error' : 'None'" :value-state-text="highZoomValidation.yearInvalid ? highZoomValidation.yearText : ''" :aria-labelled-by="[`${controlId}-hz-year-label`]" @update:model-value="onHighZoomYearChange" @value-help-request="openHighZoomYearPicker" />
                  </div>
                  <div v-if="highZoomMonthVisible" class="sapMDPHZRow">
                    <Ui5Label :id="`${controlId}-hz-month-label`" :text="getUi5SapMMessage(locale, 'DATEPICKER_HZ_MONTH_LABEL')" :label-for="`${controlId}-hz-month-hiddenInput`" :show-colon="true" />
                    <Ui5Select :id="`${controlId}-hz-month`" :items="highZoomMonthOptions" :model-value="highZoomSelectedMonth" :value-state="highZoomValidation.monthInvalid ? 'Error' : 'None'" :value-state-text="highZoomValidation.monthInvalid ? highZoomValidation.monthText : ''" :aria-labelled-by="[`${controlId}-hz-month-label`]" @update:model-value="onHighZoomMonthChange" />
                  </div>
                  <div v-if="highZoomDayVisible" class="sapMDPHZRow">
                    <Ui5Label :id="`${controlId}-hz-day-label`" :text="getUi5SapMMessage(locale, 'DATEPICKER_HZ_DAY_LABEL')" :label-for="`${controlId}-hz-day-hiddenInput`" :show-colon="true" />
                    <Ui5Select :id="`${controlId}-hz-day`" :items="highZoomDayOptions" :model-value="highZoomSelectedDay" :value-state="highZoomValidation.dayInvalid ? 'Error' : 'None'" :value-state-text="highZoomValidation.dayInvalid ? highZoomValidation.dayText : ''" :aria-labelled-by="[`${controlId}-hz-day-label`]" @update:model-value="onHighZoomDayChange" />
                  </div>
                </div>
                <div :id="`${controlId}-hz-yearpicker`" class="sapMDPHZContainer" :style="{ display: highZoomYearPickerOpen ? undefined : 'none' }">
                  <div class="sapUiCalHead">
                    <button class="sapUiCalHeadPrev" :class="{ sapUiCalDsbl: highZoomYearRangeStart <= highZoomYearBounds.min }" type="button" :disabled="highZoomYearRangeStart <= highZoomYearBounds.min" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_BTN_PREV_YEAR_TITLE')" @click="changeHighZoomYearRange(-1)">
                      <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-left'].content" style="font-family: 'SAP-icons'" />
                    </button>
                    <div class="sapUiCalHeadContent sapUiCalHeadAlignCenter">
                      <button class="sapUiCalHeadB sapUiCalHeadB2 sapUiCalHeadBLast" type="button" tabindex="0" :aria-label="highZoomYearRangeLabel">
                        {{ highZoomYearRangeLabel }}
                      </button>
                    </div>
                    <button class="sapUiCalHeadNext" :class="{ sapUiCalDsbl: highZoomYearRangeStart + 7 >= highZoomYearBounds.max }" type="button" :disabled="highZoomYearRangeStart + 7 >= highZoomYearBounds.max" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_BTN_NEXT_YEAR_TITLE')" @click="changeHighZoomYearRange(1)">
                      <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-right'].content" style="font-family: 'SAP-icons'" />
                    </button>
                  </div>
                  <div ref="highZoomYearPickerRef" class="sapUiCalYearPicker sapMDPHZYearPicker" role="grid" aria-readonly="true" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'YEAR_PICKER')" @keydown="onPickerGridKeydown">
                    <div v-for="(row, rowIndex) in highZoomYearRows" :key="rowIndex" role="row">
                      <div v-for="option in row" :key="option.year" class="sapUiCalItem" :class="{ sapUiCalItemDsbl: option.disabled }" role="gridcell" :aria-label="String(option.year)" aria-selected="false" :aria-disabled="option.disabled || undefined" :data-sap-year-start="`${option.year}0101`" :style="{ width: '50%' }" :tabindex="option.year === highZoomYearFocus ? 0 : -1" @click="!option.disabled && chooseHighZoomYear(option.year)">
                        {{ option.year }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else v-show="!dateTimeMode || (!phoneMode && !highZoomActive) || dateTimeTab === 'Cal'" class="sapUiCal" :class="{ sapUiCalMonthPicker: calendarView === 'months', sapUiCalYearPicker: calendarView === 'years' }" data-sap-ui-popup>
                <div class="sapUiCalHead" :class="{ sapUiCalHeaderWithTodayButton: showCurrentDateButton && calendarView === 'days' }">
                  <button class="sapUiCalHeadPrev" :class="{ sapUiCalDsbl: !canNavigateCalendarPrevious }" :disabled="!canNavigateCalendarPrevious" :tabindex="canNavigateCalendarPrevious ? 0 : -1" type="button" :aria-label="calendarNavigationLabel('previous')" :title="calendarNavigationLabel('previous')" @click="changeCalendarPage(-1)">
                    <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-left'].content" style="font-family: 'SAP-icons'" />
                  </button>
                  <template v-if="calendarView === 'days'">
                    <button class="sapUiCalHeadB sapUiCalHeadB1" type="button" :aria-label="monthHeaderAccessibleName" :aria-expanded="false" @click="calendarView = 'months'">
                      <template v-if="secondaryHeaderMonthLabel">
                        <span class="sapUiCalHeadBText">{{ viewMonthLabel }}</span>
                        <span class="sapUiCalHeadBAddText">{{ secondaryHeaderMonthLabel }}</span>
                      </template>
                      <template v-else>
                        {{ viewMonthLabel }}
                      </template>
                    </button>
                    <button class="sapUiCalHeadB sapUiCalHeadB2" type="button" :aria-label="yearHeaderAccessibleName" :aria-expanded="false" @click="calendarView = 'years'">
                      <template v-if="secondaryHeaderYearLabel">
                        <span class="sapUiCalHeadBText">{{ headerYearLabel }}</span>
                        <span class="sapUiCalHeadBAddText">{{ secondaryHeaderYearLabel }}</span>
                      </template>
                      <template v-else>
                        {{ headerYearLabel }}
                      </template>
                    </button>
                  </template>
                  <button v-else class="sapUiCalHeadB" type="button" :aria-label="yearHeaderAccessibleName" @click="calendarView = calendarView === 'months' ? 'years' : 'days'">
                    <template v-if="secondaryHeaderYearLabel">
                      <span class="sapUiCalHeadBText">{{ headerYearLabel }}</span>
                      <span class="sapUiCalHeadBAddText">{{ secondaryHeaderYearLabel }}</span>
                    </template>
                    <template v-else>
                      {{ headerYearLabel }}
                    </template>
                  </button>
                  <button v-if="showCurrentDateButton && calendarView === 'days'" class="sapUiCalHeadToday" type="button" :title="currentDateLabel()" :aria-label="currentDateLabel()" @click="goToToday">
                    <span class="sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.appointment.content" style="font-family: 'SAP-icons'" aria-hidden="true" />
                  </button>
                  <button class="sapUiCalHeadNext" :class="{ sapUiCalDsbl: !canNavigateCalendarNext }" :disabled="!canNavigateCalendarNext" :tabindex="canNavigateCalendarNext ? 0 : -1" type="button" :aria-label="calendarNavigationLabel('next')" :title="calendarNavigationLabel('next')" @click="changeCalendarPage(1)">
                    <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-right'].content" style="font-family: 'SAP-icons'" />
                  </button>
                </div>

                <div v-if="calendarView === 'days'" class="sapUiCalMonthView" :class="{ sapUiCalMonthSecType: effectiveSecondaryCalendarType }" role="grid" :aria-label="`${viewMonthLabel} ${viewYear}`">
                  <div class="sapUiCalWHRow" role="row">
                    <div class="sapUiCalWH sapUiCalDummy" role="columnheader" :title="weekHeaderLabel" :aria-label="weekHeaderLabel" style="visibility: hidden">
                      <span class="sapUiPseudoInvisibleText">{{ weekHeaderLabel }}</span>
                    </div>
                    <div v-for="(weekday, index) in weekdayLabels" :key="`${weekday}-${index}`" class="sapUiCalWH" role="columnheader">
                      <span aria-hidden="true">{{ weekday }}</span>
                      <span class="sapUiPseudoInvisibleText">{{ weekdayWideLabels[index] }}</span>
                    </div>
                  </div>
                  <div v-for="(week, weekIndex) in weekRows" :key="weekIndex" role="row">
                    <div class="sapUiCalWeekNum" role="rowheader" :aria-label="`${weekHeaderLabel} ${week.number}`">
                      {{ week.number }}
                    </div>
                    <div
                      v-for="day in week.days"
                      :key="day.value"
                      class="sapUiCalItem"
                      :class="{
                        [`sapUiCalWDay${day.date.getUTCDay()}`]: true,
                        sapUiCalFirstWDay: day.date.getUTCDay() === calendarWeekStart,
                        sapUiCalItemSel: day.selected,
                        sapUiCalItemNow: day.today,
                        sapUiCalItemOtherMonth: day.otherMonth,
                        sapUiCalItemDsbl: day.disabled,
                        sapUiCalItemWeekEnd: day.weekend,
                        [`sapUiCalItem${day.special?.type}`]: Boolean(day.special?.type),
                      }"
                      role="gridcell"
                      :data-date="day.value"
                      :aria-label="day.label"
                      :aria-selected="day.selected"
                      :aria-haspopup="calendarHasPopupAttribute(day.special?.ariaHasPopup)"
                      :aria-current="day.today ? 'date' : undefined"
                      :title="day.special?.tooltip"
                      :tabindex="day.active ? 0 : -1"
                      :aria-disabled="day.disabled || undefined"
                      @focus="activeDate = day.date"
                      @keydown="onDayKeydown"
                      @click="!day.disabled && selectDate(day.date)"
                    >
                      <span v-if="day.special?.type || day.special?.color" class="sapUiCalSpecialDate" :style="day.special?.color ? { backgroundColor: day.special.color } : undefined" />
                      <span class="sapUiCalItemText">{{ day.day }}</span>
                      <span v-if="day.secondaryDay" class="sapUiCalItemSecText" aria-hidden="true">{{ day.secondaryDay }}</span>
                    </div>
                  </div>
                </div>

                <div v-else-if="calendarView === 'months'" class="ui5-datepicker-months" role="grid" :aria-label="headerYearLabel" @keydown="onPickerGridKeydown">
                  <button v-for="item in monthOptions" :key="item.value" class="sapUiCalItem" :class="{ sapUiCalItemSel: item.selected, sapUiCalItemDsbl: item.disabled }" type="button" role="gridcell" :tabindex="item.selected && !item.disabled ? 0 : -1" :aria-selected="item.selected" :aria-disabled="item.disabled || undefined" :disabled="item.disabled" @click="chooseMonth(item.date)">
                    {{ item.label }}
                  </button>
                </div>

                <div v-else class="ui5-datepicker-years" role="grid" :aria-label="headerYearLabel" @keydown="onPickerGridKeydown">
                  <button v-for="year in yearOptions" :key="year.value" class="sapUiCalItem" :class="{ sapUiCalItemSel: year.selected, sapUiCalItemDsbl: year.disabled }" type="button" role="gridcell" :tabindex="year.selected && !year.disabled ? 0 : -1" :aria-selected="year.selected" :aria-disabled="year.disabled || undefined" :disabled="year.disabled" @click="chooseYear(year.date)">
                    {{ year.label }}
                  </button>
                </div>
              </div>
              <div v-if="dateTimeMode" class="sapMTimePickerSep" aria-hidden="true" />
              <Ui5DateTimePickerTimePanel
                v-if="dateTimeMode"
                v-show="(!phoneMode && !highZoomActive) || dateTimeTab === 'Clk'"
                :id="highZoomActive ? `${controlId}-dtpZoomTime` : `${controlId}-Clocks`"
                :model-value="draftTime"
                :format="boundValueTypePattern() || dateTimeFormat"
                :locale="locale"
                :minutes-step="dateTimeOptions?.minutesStep"
                :seconds-step="dateTimeOptions?.secondsStep"
                :show-current-time-button="dateTimeOptions?.showCurrentTimeButton"
                :mode="highZoomActive ? 'inputs' : 'clock'"
                @update:model-value="updateDraftTime"
              />
            </div>
            <div v-if="showPickerFooter && !phoneMode && !highZoomActive" class="ui5-vue-datepicker-footer sapMBar sapMIBar sapMFooter-CTX">
              <Ui5Button :text="footerLabels.confirm" type="Emphasized" :enabled="canConfirmDateSelection" @press="confirmDateSelection" />
              <Ui5Button :text="footerLabels.cancel" @press="cancelDateSelection" />
            </div>
          </div>
        </div>
      </div>
      <div v-if="highZoomActive && !phoneMode" class="sapMPopoverFooter">
        <div class="ui5-vue-datepicker-footer sapMBar sapMIBar sapMIBar-CTX sapMFooter-CTX sapContrast sapContrastPlus">
          <Ui5Button :text="footerLabels.confirm" type="Emphasized" :enabled="canConfirmDateSelection" @press="confirmDateSelection" />
          <Ui5Button :text="footerLabels.cancel" @press="cancelDateSelection" />
        </div>
      </div>
      <div v-if="phoneMode" class="sapMDialogFooter" role="region" :aria-label="getUi5DatePickerPopoverMessage(locale, 'DIALOG_REGION_FOOTER')">
        <div class="ui5-vue-datepicker-footer sapMBar sapMIBar sapMFooter-CTX">
          <Ui5Button :text="footerLabels.confirm" class="sapMDialogBeginButton" type="Emphasized" :enabled="canConfirmDateSelection" @press="confirmDateSelection" />
          <Ui5Button :text="footerLabels.cancel" class="sapMDialogEndButton" @press="cancelDateSelection" />
        </div>
      </div>
    </div>
    <div
      v-if="timezonePopupOpen && dateTimeTimeZoneLabel"
      :id="`${controlId}-timezonePopover`"
      ref="timezonePopupRef"
      class="ui5-vue-datepicker-timezone-popover sapMResponsivePopover"
      :class="phoneMode
        ? ['sapMDialog', 'sapMDialog-CTX', 'sapMDialogStretched', 'sapMDialogPhone', 'sapMPopup-CTX', 'sapUiPopupInitial', 'sapUiShd', 'sapMDialogOpen', 'sapUiUserSelectable', 'ui5-vue-datepicker-timezone-popover-phone']
        : ['sapMPopover', 'sapMPopoverWithoutBar', 'sapMPopoverWithoutSubHeader', 'sapMPopup-CTX', 'sapUiShd']"
      :style="timezonePopupStyle"
      role="dialog"
      :aria-labelledby="`${controlId}-timezonePopover-title`"
      @keydown="onTimezonePopupKeydown"
    >
      <div :class="phoneMode ? 'sapMDialogTitle sapMBar sapMHeader-CTX' : 'sapMPopoverHeader sapMBar sapMHeader-CTX'">
        <span :id="`${controlId}-timezonePopover-title`" class="sapMTitle">{{ dateTimeTimeZoneLabel }}</span>
        <button v-if="phoneMode" class="sapMBtnBase sapMBtn sapMBtnText sapMBtnTransparent" type="button" @click="closeTimezonePopupAndRestoreFocus">
          <span class="sapMBtnInner"><span class="sapMBtnContent">{{ getUi5ComboBoxCloseButtonText(locale) }}</span></span>
        </button>
      </div>
    </div>
    <div
      v-if="valueStateMessageOpen"
      :id="`${controlId}-message`"
      ref="valueStateMessageRef"
      class="ui5-vue-datepicker-value-state-message"
      :class="valueState === 'Success' ? 'sapUiInvisibleText' : ['sapMValueStateMessage', `sapMValueStateMessage${valueState}`, valueStateMessageIsBottom ? 'sapMValueStateMessageBottom' : 'sapMValueStateMessageTop']"
      :style="valueStateMessageStyle"
      role="presentation"
      aria-hidden="true"
    >
      <span :id="`${controlId}-message-text`"><slot name="formattedValueStateText">{{ valueStateMessageText }}</slot></span>
    </div>
  </Teleport>
</template>

<style scoped>
.ui5-datepicker-trigger {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
  font-size: 0.875rem;
  line-height: 2.875rem;
}

.sapMDTP.sapMDTPWithTimezone .sapMInputBaseContentWrapper > input {
  width: calc(100% - 8rem);
  min-width: 2rem;
  padding-right: 0;
}

.sapMDTP.sapMDTPWithTimezone .sapMInputBaseContentWrapper > .sapMDTPTimezoneLabel {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  box-sizing: border-box;
  padding: 0 0.25rem;
  color: var(--sapField_PlaceholderTextColor, #6a6d70);
  font-size: 0.875rem;
  font-style: italic;
  cursor: pointer;
}

.sapMDTP.sapMDTPWithTimezone .sapMInputBaseContentWrapper > .sapMDTPTimezoneLabel > span {
  overflow: hidden;
  padding-right: 0.125rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui5-vue-datepicker-popup {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  width: 20.125rem;
  max-width: 100%;
  padding: 0;
  border: 0;
  border-radius: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
  box-shadow: var(--sapContent_Shadow1, 0 0.25rem 0.5rem #0003);
}

.ui5-vue-datepicker-popup.sapMDateTimePopup {
  width: auto;
  min-width: 40.0625rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup.sapMDateTimePopup {
  min-width: 34.0625rem;
}

.ui5-vue-datepicker-timezone-popover {
  position: fixed;
  z-index: 10001;
  box-sizing: border-box;
  width: max-content;
  min-width: 12rem;
  max-width: calc(100vw - 0.5rem);
  padding: 0;
  border-radius: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
  box-shadow: var(--sapContent_Shadow1, 0 0.25rem 0.5rem #0003);
}

.ui5-vue-datepicker-timezone-backdrop {
  position: fixed;
  z-index: 10000;
  inset: 0;
  background: var(--sapBlockLayer_Background, rgb(0 0 0 / 40%));
}

.ui5-vue-datepicker-timezone-popover-phone {
  box-sizing: border-box;
  display: flex;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  min-width: 0;
  max-width: none;
  flex-direction: column;
  border-radius: 0;
}

.ui5-vue-datepicker-timezone-popover .sapMPopoverHeader {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 0.5rem 0 1rem;
}

.ui5-vue-datepicker-popup-high-zoom {
  width: auto;
  min-width: 6.25rem;
}

.ui5-vue-datepicker-popup-high-zoom > .sapMPopoverFooter .ui5-vue-datepicker-footer {
  box-sizing: border-box;
  padding: 0 0.5rem;
}

.ui5-vue-datepicker-popup-high-zoom > .sapMPopoverFooter .ui5-vue-datepicker-footer .sapMBtn {
  position: relative;
  top: -1px;
  min-width: 4rem;
}

:global(.ui5-vue-datepicker-phone-backdrop) {
  position: fixed;
  z-index: 9999;
  inset: 0;
  background: var(--sapBlockLayer_Background, rgb(0 0 0 / 40%));
}

:global(.sapMDialog.ui5-vue-datepicker-phone-dialog) {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  inset: 0;
  width: 100vw !important;
  min-width: 0 !important;
  max-width: none !important;
  height: 100vh !important;
  height: 100dvh !important;
  max-height: none !important;
  padding-bottom: env(safe-area-inset-bottom, 0);
  overflow: hidden;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  display: flex;
  flex-direction: column;
}

:global(.ui5-vue-datepicker-dialog-header) {
  display: flex;
  flex: 0 0 2.75rem;
  align-items: center;
  box-sizing: border-box;
  min-height: 2.75rem;
  padding: 0 1rem;
  border-bottom: 1px solid var(--sapToolbar_SeparatorColor, #d9d9d9);
  background: var(--sapPageHeader_Background, #fff);
  color: var(--sapTitleColor, #1d2d3e);
}

:global(.ui5-vue-datepicker-dialog-content) {
  box-sizing: border-box;
  width: 100% !important;
  max-width: none !important;
  max-height: none !important;
  min-height: 0 !important;
  padding: 0 !important;
  overflow: hidden;
}

:global(.sapMDialogSection.ui5-vue-datepicker-dialog-content) {
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: var(--sapGroup_ContentBackground, #fff) !important;
  box-shadow: none !important;
}

:global(.ui5-vue-datepicker-dialog-content > .sapMDialogScroll),
:global(.ui5-vue-datepicker-dialog-content .sapMDialogScrollCont) {
  width: 100%;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

:global(.sapMDialog.ui5-vue-datepicker-phone-dialog .sapUiCal) {
  box-sizing: border-box;
  width: 100% !important;
  min-width: 19.9rem !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 100% !important;
  padding: 1rem 0.5rem 0 !important;
  border: 0 !important;
  border-radius: 0.5rem !important;
  box-shadow: none !important;
}

:global(.sapUiSizeCompact .sapMDialog.ui5-vue-datepicker-phone-dialog .sapUiCal) {
  min-width: 17rem !important;
  padding: 0.5rem 0.25rem 0 !important;
}

:global(.sapUiSizeCompact .ui5-vue-datepicker-phone-dialog .sapUiCalMonthView) {
  width: 100% !important;
}

:global(.ui5-vue-datepicker-phone-dialog .sapUiCalMonthView) {
  padding-bottom: 1rem !important;
}

:global(.sapUiSizeCompact .ui5-vue-datepicker-phone-dialog .sapUiCalMonthView) {
  padding-bottom: 0.5rem !important;
}

:global(.sapMDialog.ui5-vue-datepicker-phone-dialog .sapUiCalContent) {
  flex: 1 1 auto;
  height: auto !important;
  min-height: 0 !important;
}

:global(.ui5-vue-datepicker-phone-dialog .ui5-vue-datepicker-footer) {
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  padding: 0 0.25rem !important;
}

:global(.sapUiSizeCompact .ui5-vue-datepicker-phone-dialog .ui5-vue-datepicker-dialog-header) {
  flex-basis: 2.5rem;
  min-height: 2.5rem;
}

:global(.sapUiSizeCompact .ui5-vue-datepicker-phone-dialog .ui5-vue-datepicker-footer) {
  flex: 0 0 2.5rem;
  height: 2.5rem;
}

:global(.ui5-vue-datepicker-phone-dialog .sapUiCalMonthView) {
  width: 100%;
}

:global(.ui5-vue-datepicker-phone-dialog .sapUiCalMonthView > [role='row']) {
  display: grid;
  grid-template-columns: 2rem repeat(7, minmax(0, 1fr));
}

:global(.ui5-vue-datepicker-phone-dialog .sapUiCalMonthView.sapUiCalNoWeekNum > [role='row']) {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

:global(.ui5-vue-datepicker-phone-dialog .sapUiCalItem),
:global(.ui5-vue-datepicker-phone-dialog .sapUiCalWH) {
  width: 100%;
  min-width: 0;
}

.ui5-vue-datepicker-value-state-message {
  position: fixed;
  z-index: 10001;
}

.ui5-vue-datepicker-popup .sapUiCal {
  box-sizing: border-box;
  width: 20rem;
  min-width: 20rem;
  height: 24rem;
  padding: 1rem 0.5rem;
  border-radius: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
  color: var(--sapTextColor, #1d2d3e);
  font: inherit;
}

.ui5-vue-datepicker-popup .sapUiCalHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.ui5-vue-datepicker-popup .sapUiCalHead button,
.ui5-vue-datepicker-popup .sapUiCalFoot button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 2.25rem;
  border-radius: 0.5rem;
  color: var(--sapButton_Lite_TextColor, #0064d9);
  background: transparent;
  cursor: pointer;
  font-size: 0.875rem;
}

.ui5-vue-datepicker-popup .sapUiCalHeadPrev,
.ui5-vue-datepicker-popup .sapUiCalHeadNext {
  flex: 0 0 2.5rem;
  width: 2.5rem;
}

.ui5-vue-datepicker-popup .sapUiCalHead.sapUiCalHeaderWithTodayButton .sapUiCalHeadPrev,
.ui5-vue-datepicker-popup .sapUiCalHead.sapUiCalHeaderWithTodayButton .sapUiCalHeadNext {
  flex-basis: 2rem;
  width: 2rem;
}

.ui5-vue-datepicker-popup .sapUiCalHeadToday {
  flex: 0 0 2rem;
  width: 2rem;
}

.ui5-vue-datepicker-popup .sapUiCalHeadB {
  flex: 0 1 5.75rem;
  flex-direction: column;
}

.ui5-vue-datepicker-popup .sapUiCalHeadBAddText {
  font-weight: 400;
}

.ui5-vue-datepicker-popup .sapUiCalHead button:hover,
.ui5-vue-datepicker-popup .sapUiCalFoot button:hover {
  background: var(--sapButton_Lite_Hover_Background, #f5f6f7);
}

.ui5-vue-datepicker-popup :deep(.sapUiCalWHRow),
.ui5-vue-datepicker-popup :deep(.sapUiCalMonthView > [role='row']) {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

.ui5-vue-datepicker-popup .sapUiCalWH {
  min-width: 0;
  height: 2rem;
  color: var(--sapContent_LabelColor, #556b82);
  font-size: var(--sapFontSmallSize, 0.75rem);
}

.ui5-vue-datepicker-popup .sapUiCalItem {
  position: relative;
  display: block;
  min-width: 0;
  width: 100%;
  height: 2.875rem;
  padding: 0;
  border: 1px solid var(--sapList_Background, #fff);
  border-radius: 0.5rem;
  color: var(--sapTextColor, #1d2d3e);
  background-color: var(--sapLegend_WorkingBackground, #fff);
  cursor: pointer;
  font-size: 0.875rem;
  line-height: 2.875rem;
}

.ui5-vue-datepicker-popup .sapUiCalItemText {
  display: inline-block;
  width: 100%;
  height: 100%;
  border-radius: 0.5rem;
}

.ui5-vue-datepicker-popup .sapUiCalItemWeekEnd {
  background-color: var(--sapLegend_NonWorkingBackground, #ebebeb);
}

.ui5-vue-datepicker-popup .sapUiCalItem:hover {
  background-color: var(--sapList_Hover_Background, #eaecee);
}

.ui5-vue-datepicker-popup .sapUiCalItemOtherMonth {
  background-color: var(--sapList_Background, #fff);
  color: var(--sapContent_LabelColor, #556b82);
}

.ui5-vue-datepicker-popup .sapUiCalItem.sapUiCalItemDsbl {
  color: rgba(19, 30, 41, 0.4);
  background-color: var(--sapList_Background, #fff);
}

.ui5-vue-datepicker-popup .sapUiCalItemOtherMonth.sapUiCalItemDsbl {
  opacity: var(--sapContent_DisabledOpacity, 0.48);
  background-color: var(--sapList_Background, #fff);
  color: var(--sapContent_LabelColor, #556b82);
}

.ui5-vue-datepicker-popup .sapUiCalItemWeekEnd.sapUiCalItemDsbl {
  background-color: rgba(239, 239, 239, 0.5);
}

.ui5-vue-datepicker-popup .sapUiCalItemOtherMonth.sapUiCalItemWeekEnd.sapUiCalItemDsbl {
  background-color: var(--sapList_Background, #fff);
}

.ui5-vue-datepicker-popup .sapUiCalItemNow::before {
  position: absolute;
  inset: 0;
  border: 0.125rem solid var(--sapLegend_CurrentDateTime, #a100c2);
  border-radius: 0.5rem;
  content: '';
  pointer-events: none;
}

.ui5-vue-datepicker-popup .sapUiCalItemSel:not(.sapUiCalItemNow) > .sapUiCalItemText::before {
  position: absolute;
  inset: 0.0625rem;
  border: 0.0625rem solid var(--sapList_SelectionBorderColor, #0064d9);
  border-radius: 0.5rem;
  content: '';
  pointer-events: none;
}

.ui5-vue-datepicker-popup .sapUiCalItemSel:not(:hover) {
  background-color: var(--sapContent_Selected_Background, #fff);
  color: var(--sapContent_Selected_TextColor, #0064d9);
}

.ui5-vue-datepicker-popup .sapUiCalItemSel:hover {
  background-color: var(--sapContent_Selected_Hover_Background, #eaecee);
}

.ui5-vue-datepicker-popup .sapUiCalItemSel .sapUiCalItemText {
  color: var(--sapContent_Selected_TextColor, #0064d9);
  font-weight: 700;
}

.ui5-vue-datepicker-popup .sapMDPHZYearPicker .sapUiCalItem {
  color: var(--sapButton_Lite_TextColor, #0064d9);
}

.ui5-vue-datepicker-popup .sapMDPHZYearPicker .sapUiCalItem.sapUiCalItemDsbl {
  color: var(--sapButton_Lite_TextColor, #0064d9);
  opacity: var(--sapContent_DisabledOpacity, 0.4);
}

.ui5-vue-datepicker-popup .sapMDPHZYearPicker .sapUiCalItem.sapUiCalItemSel {
  outline: 0;
  border-color: var(--sapList_Background, #fff);
  background: var(--sapList_Background, #fff);
  color: var(--sapContent_Selected_TextColor, #0064d9);
}

.ui5-vue-datepicker-popup .sapMDPHZYearPicker .sapUiCalItem:focus {
  outline: 0;
}

.ui5-datepicker-months,
.ui5-datepicker-years {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.25rem;
  padding: 0.5rem;
}

.ui5-datepicker-months .sapUiCalItem,
.ui5-datepicker-years .sapUiCalItem {
  min-height: 2.5rem;
  border-color: var(--sapButton_Lite_BorderColor, #d9dfe3);
  background: var(--sapButton_Lite_Background, #fff);
}

.ui5-datepicker-months .sapUiCalItemSel,
.ui5-datepicker-years .sapUiCalItemSel {
  outline: 0.0625rem solid var(--sapButton_Selected_BorderColor, #0057d2);
  outline-offset: -0.125rem;
  background: var(--sapButton_Selected_Background, #d1e8ff);
  color: var(--sapButton_Selected_TextColor, #0057d2);
}

.ui5-vue-datepicker-popup .sapUiCalFoot {
  display: flex;
  justify-content: flex-end;
  padding: 0.25rem 0.5rem;
}

.ui5-vue-datepicker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.5rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup {
  width: 17.125rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup-secondary {
  width: 19.125rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCal {
  width: 17rem;
  min-width: 17rem;
  height: 17.25rem;
  padding: 0.5rem 0.25rem 1rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup-secondary .sapUiCal {
  width: 19rem;
  min-width: 19rem;
  height: 18.75rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalHead {
  height: 2.25rem;
  min-height: 2.25rem;
  padding: 0;
  gap: 0.25rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalHead button {
  min-height: 2rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalHeadPrev,
.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalHeadNext {
  flex-basis: 2rem;
  width: 2rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalMonthView {
  width: 16.5rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalMonthView.sapUiCalMonthSecType {
  width: 18.5rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalItem {
  height: 2rem;
  line-height: 1.875rem;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalWeekNum {
  width: 100%;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalItemText {
  height: 100%;
}

.sapUiSizeCompact .ui5-vue-datepicker-popup .sapUiCalMonthView.sapUiCalMonthSecType .sapUiCalItem {
  height: 2.25rem;
}

:global([dir='rtl'] .ui5-vue-datepicker-value-state-message) {
  padding: 0.5rem 1.875rem 0.5rem 0.5rem;
}

:global([dir='rtl'] .ui5-vue-datepicker-value-state-message.sapMValueStateMessageError::before),
:global([dir='rtl'] .ui5-vue-datepicker-value-state-message.sapMValueStateMessageWarning::before),
:global([dir='rtl'] .ui5-vue-datepicker-value-state-message.sapMValueStateMessageInformation::before) {
  right: 0;
  left: auto;
  padding-right: 0.5rem;
  padding-left: 0.375rem;
}
</style>
