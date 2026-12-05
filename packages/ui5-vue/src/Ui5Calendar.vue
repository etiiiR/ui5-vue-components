<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { CSSProperties } from 'vue'
import type { Ui5CalendarAttachArguments, Ui5CalendarBusyIndicatorSize, Ui5CalendarDateRange, Ui5CalendarDateTypeRange, Ui5CalendarEvent, Ui5CalendarEventHandler, Ui5CalendarFocusInfo, Ui5CalendarLegendAssociation, Ui5CalendarProps, Ui5CalendarPublicApi, Ui5CalendarType, Ui5CalendarValue, Ui5CalendarWeekNumbering, Ui5Event, Ui5EventAttachArguments, Ui5EventHandler } from './ui5Calendar'
import type { Ui5CalendarLegendFilter } from './ui5CalendarLegend'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5LocaleWeekInfo } from './ui5Calendar'
import { getUi5CalendarAccessibilityMessage } from './ui5CalendarAccessibilityMessages'
import { getUi5CalendarLegendTranslation } from './ui5CalendarLegendMessages'
import { subscribeCalendarLegend } from './ui5CalendarLegendRegistry'
import { getUi5CalendarMessage } from './ui5CalendarMessages'
import { ui5CalendarMetadata } from './ui5CalendarMetadata'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import Ui5DatePicker from './Ui5DatePicker.vue'
import { Ui5DateRange } from './ui5DateRange'
import Ui5DateRangeSelection from './Ui5DateRangeSelection.vue'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import Ui5Toolbar from './Ui5Toolbar.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5CalendarProps>(), {
  _inCard: false,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
  fieldGroupIds: () => [],
  tooltip: null,
  fieldHelpDisplay: null,
  modelValue: null,
  selectedDates: () => [],
  disabledDates: () => [],
  specialDates: () => [],
  minDate: null,
  maxDate: null,
  locale: undefined,
  firstDayOfWeek: -1,
  months: 1,
  singleSelection: true,
  intervalSelection: false,
  selectionUnit: 'day',
  nonWorkingDays: null,
  showWeekNumbers: true,
  showWeekNumbersHeader: false,
  showCurrentDateButton: false,
  calendarWeekNumbering: null,
  primaryCalendarType: null,
  secondaryCalendarType: null,
  initialFocusedDate: null,
  width: null,
  ariaLabelledBy: () => [],
  legend: null,
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5CalendarBusyIndicatorSize]
  'update:customData': [value: Ui5CustomData[]]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5CalendarProps['tooltip']]
  'update:fieldHelpDisplay': [value: string | Ui5CalendarLegendAssociation | null]
  'update:modelValue': [date: Date | null]
  'update:selectedDates': [ranges: Ui5CalendarDateRange[]]
  'select': [event: Ui5CalendarEvent]
  'cancel': [event: Ui5CalendarEvent]
  'startDateChange': [event: Ui5CalendarEvent]
  'weekNumberSelect': [event: Ui5CalendarEvent]
  'validateFieldGroup': [event: Ui5CalendarEvent]
  'update:ariaLabelledBy': [value: string[]]
  'update:minDate': [value: Date | null]
  'update:maxDate': [value: Date | null]
  'update:legend': [value: string | Ui5CalendarLegendAssociation | null]
  'update:width': [value: string | null]
  'update:nonWorkingDays': [value: number[] | null]
  'update:firstDayOfWeek': [value: number]
  'update:months': [value: number]
  'update:singleSelection': [value: boolean]
  'update:intervalSelection': [value: boolean]
  'update:showWeekNumbers': [value: boolean]
  'update:showWeekNumbersHeader': [value: boolean]
  'update:showCurrentDateButton': [value: boolean]
  'update:calendarWeekNumbering': [value: Ui5CalendarWeekNumbering | null]
  'update:initialFocusedDate': [value: Date | null]
  'update:primaryCalendarType': [value: Ui5CalendarType | null]
  'update:secondaryCalendarType': [value: Ui5CalendarType | null]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const attrs = useAttrs()
const vueInstance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const emitCalendarEvent = emit as unknown as (name: Ui5CalendarEvent['type'], event: Ui5CalendarEvent) => void

const id = useId()
const controlId = computed(() => props.id || `ui5-calendar-${id}`)
const ui5CssSizePattern = /^(?:auto|inherit|[-+]?(?:0*|(?:\d+|\d*\.\d+)(?:[rR][eE][mM]|[eE][mM]|[eE][xX]|[pP][xX]|[cC][mM]|[mM][mM]|[iI][nN]|[pP][tT]|[pP][cC]|[vV][wW]|[vV][hH]|[vV][mM][iI][nN]|[vV][mM][aA][xX]|%))|calc\(\s*(?:\(\s*)*[-+]?(?:\d+|\d*\.\d+)(?:[rR][eE][mM]|[eE][mM]|[eE][xX]|[pP][xX]|[cC][mM]|[mM][mM]|[iI][nN]|[pP][tT]|[pP][cC]|[vV][wW]|[vV][hH]|[vV][mM][iI][nN]|[vV][mM][aA][xX]|%)?(?:\s*(?:\)\s*)*(?:\s[-+]\s|[*/])\s*(?:\(\s*)*[-+]?(?:\d+|\d*\.\d+)(?:[rR][eE][mM]|[eE][mM]|[eE][xX]|[pP][xX]|[cC][mM]|[mM][mM]|[iI][nN]|[pP][tT]|[pP][cC]|[vV][wW]|[vV][hH]|[vV][mM][iI][nN]|[vV][mM][aA][xX]|%)?)*\s*(?:\)\s*)*\))$/
const root = ref<HTMLElement | null>(null)
const highZoomActive = ref(false)
const viewportWidth = ref(typeof window === 'undefined' ? 1024 : (window.visualViewport?.width ?? window.innerWidth))
const calendarWidth = ref(viewportWidth.value)
let calendarResizeObserver: ResizeObserver | null = null
interface CalendarBrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  proxy: EventListener
}
interface CalendarEventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
const browserEventRegistrations: CalendarBrowserEventRegistration[] = []
const eventDelegateRegistrations: CalendarEventDelegateRegistration[] = []
const destroyed = ref(false)
let resourcesDestroyed = false
const nullBindingContexts = new Set<string>()
const ownBindingContexts = new Map<string, Ui5ModelBindingContext>()
interface CalendarObjectBindingInfo extends Ui5BindingInfo { path: string, model?: string }
interface ActiveCalendarObjectBinding {
  info: CalendarObjectBindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext
  resolvedPath?: string
  context?: Ui5ModelBindingContext
  staticContext?: Ui5ModelBindingContext
  nativeBinding?: Ui5BindingHandle
  adapter?: Ui5BindingHandle
  onChange: () => void
  stopModelWatch?: () => void
}
const objectBindings = new Map<string, ActiveCalendarObjectBinding>()
interface ActiveCalendarPropertyBinding {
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
const propertyBindings = new Map<string, ActiveCalendarPropertyBinding>()
interface CalendarListBinding extends Ui5BindingHandle {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getLength?: () => number
  getPath?: () => string
}
interface ActiveCalendarAggregationBinding {
  aggregationName: string
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  nativeBinding?: CalendarListBinding
  items: unknown[]
  stopModelWatch?: () => void
  onChange: () => void
  rebind?: () => void
}
const aggregationBindings = new Map<string, ActiveCalendarAggregationBinding>()
const textSelectionAllowed = ref(true)
const visible = ref(props.visible)
const blocked = ref(props.blocked)
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5CalendarBusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
const customDataItems = shallowRef<Ui5CustomData[]>([])
const genericAggregationInitialized = new Set<string>()
const genericAssociationInitialized = new Set<string>()
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const specialDateCustomDataRevision = ref(0)
const specialDateCustomDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const specialDateExplicitPopupValues = new WeakMap<object, boolean>()
const layoutData = shallowRef<unknown | null>(props.layoutData && typeof props.layoutData === 'object' ? toRaw(props.layoutData) : props.layoutData ?? null)
const dependents = shallowRef<unknown[]>(props.dependents.map(normalizeDependent))
const dragDropConfigs = shallowRef<unknown[]>(props.dragDropConfig.map(normalizeDependent))
let busyIndicatorDelayTimeout: ReturnType<typeof setTimeout> | undefined
let focusBeforeBusy: HTMLElement | null = null
let restoreBusyFocus = false
const fieldGroupIds = ref([...props.fieldGroupIds])
const tooltip = shallowRef(props.tooltip ?? null)
const styleClasses = ref<string[]>([])
const initialDate = asDate(props.initialFocusedDate) ?? asDate(props.modelValue) ?? new Date()
assertSupportedCalendarDate(initialDate)
const currentMonth = ref(initialDate)
const focusedDate = ref(initialDate)
const pickerMode = ref<'month' | 'monthPicker' | 'yearPicker' | 'yearRangePicker'>(
  props.selectionUnit === 'month' ? 'monthPicker' : props.selectionUnit === 'year' ? 'yearPicker' : 'month',
)
const pickerBaseYear = ref(initialDate.getFullYear())
const pickerAnchorDate = ref(initialDate)
const pickerFocusedValue = ref('')
const intervalStart = ref<Date | null>(null)
interface CalendarIntervalDrag {
  anchor: Date
  extent: Date
  pendingStart: boolean
  moved: boolean
}
const intervalDrag = ref<CalendarIntervalDrag | null>(null)
let intervalDragDocument: Document | null = null
let suppressedIntervalClickDate: string | null = null
let suppressedIntervalClickTimeout: ReturnType<typeof setTimeout> | undefined
let pointerOtherMonthFocus: { key: string, restoreDate: Date } | null = null
let pointerOtherMonthFocusTimeout: ReturnType<typeof setTimeout> | undefined
const selectedDateUnsubscribes = new Map<Ui5DateRange, () => void>()
type Ui5SelectedDateRange = Ui5DateRange & Ui5CalendarDateRange
const selectedDates = shallowRef<Ui5SelectedDateRange[]>(normalizeSelectedDateItems(props.selectedDates.length
  ? props.selectedDates
  : asDate(props.modelValue) ? [{ startDate: asDate(props.modelValue)! }] : []))
const disabledDates = ref(normalizeRanges(props.disabledDates))
const specialDates = shallowRef<Ui5CalendarDateTypeRange[]>([])
const minDate = ref(asDate(props.minDate))
const maxDate = ref(asDate(props.maxDate))
const minDateProperty = ref(cloneDateValue(props.minDate))
const maxDateProperty = ref(cloneDateValue(props.maxDate))
if (minDate.value)
  assertSupportedCalendarDate(minDate.value)
if (maxDate.value)
  assertSupportedCalendarDate(maxDate.value)
const firstDayOfWeek = ref(props.firstDayOfWeek)
const months = ref(normalizeMonths(props.months))
const singleSelection = ref(props.singleSelection)
const intervalSelection = ref(props.intervalSelection)
intervalStart.value = getPendingIntervalStart(selectedDates.value)
const showWeekNumbers = ref(props.showWeekNumbers)
const showWeekNumbersHeader = ref(props.showWeekNumbersHeader)
const showCurrentDateButton = ref(props.showCurrentDateButton)
const nonWorkingDaysProperty = ref(props.nonWorkingDays ? [...props.nonWorkingDays] : null)
const width = ref(props.width)
const calendarWeekNumbering = ref<Ui5CalendarWeekNumbering | null>(props.calendarWeekNumbering)
const primaryCalendarType = ref<Ui5CalendarType | null>(props.primaryCalendarType ?? null)
const secondaryCalendarType = ref<Ui5CalendarType | null>(props.secondaryCalendarType ?? null)
const initialFocusedDate = ref(asDate(props.initialFocusedDate))
const ariaLabelledBy = ref(Array.isArray(props.ariaLabelledBy) ? [...props.ariaLabelledBy] : props.ariaLabelledBy ? [props.ariaLabelledBy] : [])
const legend = shallowRef<string | Ui5CalendarLegendAssociation | null>(props.legend ?? null)
const fieldHelpDisplay = shallowRef<string | Ui5CalendarLegendAssociation | null>(props.fieldHelpDisplay)
const legendFilter = shallowRef<Ui5CalendarLegendFilter | null>(null)
const legendTypeLabels = shallowRef<Record<string, string>>({})
let unsubscribeLegend: (() => void) | undefined
let api!: Ui5CalendarPublicApi
interface CalendarEventRegistration {
  handler: Ui5EventHandler
  data?: unknown
  listener?: unknown
  once: boolean
  originalHandler: Ui5EventHandler
  originalListener?: unknown
}
const eventProviderHandlers = new Map<string, CalendarEventRegistration[]>()
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)
const locale = computed(() => props.locale || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const widthStyle = computed<CSSProperties>(() => width.value ? { width: width.value } : {})
const labelledBy = computed(() => ariaLabelledBy.value.filter(Boolean).join(' ') || undefined)
const tooltipTitle = computed(() => getTooltipText(tooltip.value) ?? undefined)
const widthClass = computed(() => Boolean(width.value))
const highZoomDateValue = computed(() => selectedDates.value[0]?.startDate ?? null)
const highZoomRangeValue = computed(() => {
  const selected = selectedDates.value[0]
  return selected ? `${dateKey(selected.startDate)} - ${dateKey(selected.endDate ?? selected.startDate)}` : ''
})
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  return serializeCustomDataAttributes(customDataItems.value)
})
const rootAttributes = computed(() => ({ ...attrs, ...customDataDomAttributes.value }))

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
    if (api)
      item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}

function serializeCustomDataAttributes(items: Ui5CustomData[], reservedKeys: ReadonlySet<string> = new Set()) {
  const attributes: Record<string, string> = {}
  for (const item of items) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string' || reservedKeys.has(key))
      continue
    const isFastNavigationData = key === 'sap-ui-fastnavgroup'
    if ((!/^[-\w.]+$/.test(key) || key.includes(':')) && !isFastNavigationData)
      continue
    if (key.startsWith('sap-ui') && !isFastNavigationData)
      continue
    attributes[`data-${key}`] = isFastNavigationData ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
}

function specialDateCustomDataAttributes(items: Array<Ui5CustomData | Ui5CustomDataSettings> = []) {
  void specialDateCustomDataRevision.value
  return serializeCustomDataAttributes(items.map(normalizeCustomData), new Set(['date', 'sap-day']))
}

function setManagedChildParent(value: unknown, parent: Ui5CalendarPublicApi | null, aggregation = 'layoutData') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregation === 'layoutData' ? 'LayoutData' : aggregation === 'dragDropConfig' ? 'DragDropConfig' : 'Dependent'} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}

function setLayoutDataValue(value: unknown | null) {
  if (value !== null && (typeof value !== 'object' || value === null))
    throw new TypeError(`LayoutData for Calendar#${controlId.value} must be an object or null`)
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === layoutData.value)
    return
  setManagedChildParent(layoutData.value, null)
  layoutData.value = next
  if (api)
    setManagedChildParent(next, api)
}

function setDependentsValue(values: unknown[]) {
  const next = values.map((value) => {
    if (!value || typeof value !== 'object')
      throw new TypeError(`Dependent for Calendar#${controlId.value} must be an object`)
    return toRaw(value)
  })
  for (const child of next) {
    const getParent = (child as { getParent?: () => unknown }).getParent
    const parent = getParent?.call(child)
    if (parent && parent !== api && !dependents.value.includes(child))
      throw new Error('Dependent already belongs to another parent')
  }
  for (const child of dependents.value)
    setManagedChildParent(child, null, 'dependents')
  dependents.value = [...new Set(next)]
  if (api) {
    for (const child of dependents.value)
      setManagedChildParent(child, api, 'dependents')
  }
}

watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null))
watch(() => props.dependents, value => setDependentsValue(value ?? []))
watch(() => props.dragDropConfig, value => setDragDropConfigValue(value ?? []))
watch([busy, busyIndicatorDelay], ([isBusy, delay]) => {
  if (busyIndicatorDelayTimeout) {
    clearTimeout(busyIndicatorDelayTimeout)
    busyIndicatorDelayTimeout = undefined
  }
  if (!isBusy) {
    const indicator = root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')
    restoreBusyFocus = Boolean(indicator && root.value?.ownerDocument.activeElement === indicator)
    busyIndicatorVisible.value = false
    return
  }
  const calendarRoot = root.value
  const activeElement = calendarRoot?.ownerDocument.activeElement
  focusBeforeBusy = activeElement instanceof HTMLElement && calendarRoot?.contains(activeElement) ? activeElement : null
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorDelayTimeout = setTimeout(() => {
    busyIndicatorDelayTimeout = undefined
    if (busy.value)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(busyIndicatorVisible, async (shown) => {
  await nextTick()
  const calendarRoot = root.value
  if (shown) {
    calendarRoot?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus({ preventScroll: true })
  }
  else if (restoreBusyFocus && !blocked.value) {
    const target = focusBeforeBusy?.isConnected ? focusBeforeBusy : getFocusDomRef()
    target?.focus({ preventScroll: true })
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
  else if (!shown) {
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
})
const intlCalendarNames: Record<Ui5CalendarType, string> = {
  Gregorian: 'gregory',
  Islamic: 'islamic',
  Japanese: 'japanese',
  Persian: 'persian',
  Buddhist: 'buddhist',
}
const primaryCalendarName = computed(() => primaryCalendarType.value
  ? intlCalendarNames[primaryCalendarType.value]
  : new Intl.DateTimeFormat(locale.value).resolvedOptions().calendar)
const usesIslamicCalendar = computed(() => primaryCalendarName.value.startsWith('islamic'))
const visibleMonthCount = computed(() => viewportWidth.value < 600 ? 1 : Number.isNaN(months.value) ? 0 : Math.max(0, months.value))
const monthColumns = computed(() => {
  const width = calendarWidth.value
  const count = visibleMonthCount.value
  const firstColumnBreakpoint = 600
  let columns = Math.min(count, width < firstColumnBreakpoint ? 1 : width < 1024 ? 2 : width < 1440 ? 3 : 4)
  if (columns > 2 && count > columns) {
    let bestUsage = 0
    let bestColumns = columns
    for (let candidate = columns; candidate >= 2; candidate--) {
      const remainder = count % candidate
      if (remainder === 0) {
        bestColumns = candidate
        break
      }
      const usage = remainder / candidate
      if (usage > bestUsage) {
        bestUsage = usage
        bestColumns = candidate
      }
    }
    columns = bestColumns
  }
  return columns
})
const twoMonthColumns = computed(() => visibleMonthCount.value === 2 && monthColumns.value === 2)
const effectiveSecondaryCalendarType = computed(() => {
  if (!secondaryCalendarType.value)
    return null
  const secondaryName = intlCalendarNames[secondaryCalendarType.value]
  return secondaryName === primaryCalendarName.value || (secondaryName.startsWith('islamic') && primaryCalendarName.value.startsWith('islamic'))
    ? null
    : secondaryCalendarType.value
})
const nonWorkingDays = computed(() => {
  if (nonWorkingDaysProperty.value !== null)
    return nonWorkingDaysProperty.value
  const weekend = getUi5LocaleWeekInfo(locale.value)?.weekend
  return weekend?.map(day => day % 7) ?? [0, 6]
})

watch(() => props.modelValue, (value) => {
  const date = asDate(value)
  if (date) {
    assertSupportedCalendarDate(date)
    if (pointerOtherMonthFocus?.key === dateKey(date)) {
      pointerOtherMonthFocus = null
      if (pointerOtherMonthFocusTimeout)
        clearTimeout(pointerOtherMonthFocusTimeout)
      pointerOtherMonthFocusTimeout = undefined
    }
    else {
      focusedDate.value = date
      currentMonth.value = startOfCalendarMonth(date)
    }
    setSelectedDateItems([{ startDate: date, endDate: null }])
    intervalStart.value = getPendingIntervalStart(selectedDates.value)
  }
  else if (value === null) {
    setSelectedDateItems([])
    intervalStart.value = null
  }
})
watch(() => props.selectedDates, (value) => {
  setSelectedDateItems(value)
  intervalStart.value = getPendingIntervalStart(selectedDates.value)
}, { deep: true })
watch(() => props.disabledDates, value => disabledDates.value = normalizeRanges(value), { deep: true })
watch(() => props.specialDates, value => setSpecialDateItems(value), { deep: true })
watch(() => props.minDate, (value) => {
  const date = asDate(value)
  if (date)
    assertSupportedCalendarDate(date)
  const previousMaxDate = maxDate.value
  applyMinDate(date, cloneDateValue(value))
  if (date && previousMaxDate && date > previousMaxDate)
    emit('update:maxDate', cloneDateValue(maxDateProperty.value))
})
watch(() => props.maxDate, (value) => {
  const date = asDate(value)
  if (date)
    assertSupportedCalendarDate(date)
  const previousMinDate = minDate.value
  applyMaxDate(date, cloneDateValue(value))
  if (date && previousMinDate && date < previousMinDate)
    emit('update:minDate', cloneDateValue(minDateProperty.value))
})
watch(() => props.firstDayOfWeek, value => firstDayOfWeek.value = value)
watch(() => props.visible, value => visible.value = value)
watch(() => props.blocked, value => blocked.value = value)
watch(() => props.busy, value => busy.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...value])
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.months, value => months.value = normalizeMonths(value))
watch(() => props.singleSelection, (value) => {
  singleSelection.value = value
  intervalStart.value = getPendingIntervalStart(selectedDates.value)
})
watch(() => props.intervalSelection, (value) => {
  intervalSelection.value = value
  intervalStart.value = getPendingIntervalStart(selectedDates.value)
})
watch(() => props.selectionUnit, (value) => {
  pickerMode.value = value === 'month' ? 'monthPicker' : value === 'year' ? 'yearPicker' : 'month'
})
watch(() => props.showWeekNumbers, value => showWeekNumbers.value = value)
watch(() => props.showWeekNumbersHeader, value => showWeekNumbersHeader.value = value)
watch(() => props.showCurrentDateButton, value => showCurrentDateButton.value = value)
watch(() => props.nonWorkingDays, value => nonWorkingDaysProperty.value = value ? [...value] : null, { deep: true })
watch(() => props.width, value => width.value = value)
watch(() => props.calendarWeekNumbering, value => calendarWeekNumbering.value = value)
watch(locale, () => {
  currentMonth.value = startOfCalendarMonth(focusedDate.value)
  pickerAnchorDate.value = startOfCalendarYear(focusedDate.value)
})
watch(() => props.primaryCalendarType, (value) => {
  primaryCalendarType.value = value ?? null
  currentMonth.value = startOfCalendarMonth(focusedDate.value)
  pickerAnchorDate.value = startOfCalendarYear(focusedDate.value)
})
watch(() => props.secondaryCalendarType, value => secondaryCalendarType.value = value ?? null)
watch(() => props.initialFocusedDate, (value) => {
  const date = asDate(value)
  if (date)
    assertSupportedCalendarDate(date)
  initialFocusedDate.value = date
  if (date) {
    currentMonth.value = startOfCalendarMonth(date)
    focusedDate.value = date
  }
})
watch(() => props.ariaLabelledBy, (value) => {
  ariaLabelledBy.value = (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean)
})
watch(() => props.legend, value => legend.value = value ?? null)
watch(legend, (value) => {
  unsubscribeLegend?.()
  unsubscribeLegend = undefined
  legendFilter.value = null
  legendTypeLabels.value = {}
  const legendId = typeof value === 'string' ? value : value?.getId()
  if (legendId) {
    unsubscribeLegend = subscribeCalendarLegend(legendId, (state) => {
      legendFilter.value = state.filter
      legendTypeLabels.value = state.typeLabels
    })
  }
}, { immediate: true })

function assertSupportedCalendarDate(date: Date) {
  const year = date.getFullYear()
  if (year < 1 || year > 9999)
    throw new Error('Year must be in valid range (between year 0001 and year 9999 in Gregorian calendar type).')
}
function isDateObject(value: unknown): value is Date {
  return value !== null && typeof value === 'object' && Object.prototype.toString.call(value) === '[object Date]'
}
function asDate(value: Ui5CalendarValue | undefined): Date | null {
  if (isDateObject(value))
    return Number.isNaN(value.getTime()) ? null : localCalendarDate(value.getFullYear(), value.getMonth(), value.getDate())
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (match) {
      const date = localCalendarDate(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      if (date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]))
        return date
    }
  }
  return null
}
function normalizeRanges(ranges: Ui5CalendarDateRange[]) {
  return ranges.filter(range => isDateObject(range?.startDate) && !Number.isNaN(range.startDate.getTime())).map(range => ({
    startDate: localCalendarDate(range.startDate.getFullYear(), range.startDate.getMonth(), range.startDate.getDate()),
    endDate: range.endDate ? localCalendarDate(range.endDate.getFullYear(), range.endDate.getMonth(), range.endDate.getDate()) : null,
  }))
}
function normalizeSelectedDateItems(ranges: Array<Ui5CalendarDateRange | Ui5DateRange>): Ui5SelectedDateRange[] {
  return ranges.flatMap((range) => {
    const value = toRaw(range)
    if (value instanceof Ui5DateRange)
      return [value as Ui5SelectedDateRange]
    const normalized = normalizeRanges([value as Ui5CalendarDateRange])[0]
    return normalized ? [new Ui5DateRange(normalized) as Ui5SelectedDateRange] : []
  })
}
function setSelectedDateItems(ranges: Array<Ui5CalendarDateRange | Ui5DateRange>) {
  const next = normalizeSelectedDateItems(ranges)
  const nextSet = new Set(next)
  for (const item of selectedDates.value) {
    if (nextSet.has(item))
      continue
    selectedDateUnsubscribes.get(item)?.()
    selectedDateUnsubscribes.delete(item)
    if (item.getParent() === api)
      item.setParent(null)
  }
  for (const item of next) {
    const parent = item.getParent()
    if (parent && parent !== api)
      throw new Error(`DateRange#${item.getId()} already belongs to another parent`)
    if (api && !parent)
      item.setParent(api)
    if (!selectedDateUnsubscribes.has(item)) {
      selectedDateUnsubscribes.set(item, item.onChange(() => {
        if (!selectedDates.value.includes(item))
          return
        selectedDates.value = [...selectedDates.value]
        intervalStart.value = getPendingIntervalStart(selectedDates.value)
        publishSelection(0)
      }))
    }
  }
  selectedDates.value = next
}
function normalizeSpecialDates(ranges: Ui5CalendarDateTypeRange[]) {
  return ranges.filter(range => isDateObject(range?.startDate) && !Number.isNaN(range.startDate.getTime())).map((range) => {
    const normalized = {
      ...normalizeRanges([range])[0]!,
      type: range.type ?? 'Type01',
      secondaryType: range.secondaryType ?? 'None',
      color: range.color ?? null,
      ariaHasPopup: range.ariaHasPopup ?? 'None',
      tooltip: range.tooltip,
      customData: range.customData?.map(normalizeCustomData),
    }
    specialDateExplicitPopupValues.set(normalized, specialDateExplicitPopupValues.get(range) ?? range.ariaHasPopup !== undefined)
    return normalized
  })
}
function setSpecialDateItems(ranges: Ui5CalendarDateTypeRange[]) {
  for (const unsubscribe of specialDateCustomDataUnsubscribes.values())
    unsubscribe()
  specialDateCustomDataUnsubscribes.clear()
  const next = normalizeSpecialDates(ranges)
  specialDates.value = next
  for (const range of next) {
    for (const item of range.customData ?? []) {
      if (!specialDateCustomDataUnsubscribes.has(item)) {
        specialDateCustomDataUnsubscribes.set(item, item.onChange(() => specialDateCustomDataRevision.value++))
      }
    }
  }
  specialDateCustomDataRevision.value++
}
function explicitSpecialDatePopup(date: Date) {
  let firstType: Ui5CalendarDateTypeRange | undefined
  let firstNonWorking: Ui5CalendarDateTypeRange | undefined
  const selectedTypes: Ui5CalendarDateTypeRange[] = []
  for (const range of specialDates.value) {
    if (!dateInRange(date, range))
      continue
    if (range.type === 'NonWorking' && !firstNonWorking) {
      firstNonWorking ??= range
      selectedTypes.push(range)
    }
    else if (range.type !== 'NonWorking' && !firstType) {
      firstType ??= range
      selectedTypes.push(range)
    }
    if (firstType && firstNonWorking)
      break
  }
  const firstExplicit = selectedTypes.find(range => specialDateExplicitPopupValues.get(range as object) === true)
  return firstExplicit?.ariaHasPopup
}
function cloneRange<T extends Ui5CalendarDateRange>(range: T): T {
  const clone = { ...range, startDate: new Date(range.startDate), endDate: range.endDate ? new Date(range.endDate) : null }
  if (specialDateExplicitPopupValues.has(range))
    specialDateExplicitPopupValues.set(clone, specialDateExplicitPopupValues.get(range)!)
  return clone
}
if (minDate.value && maxDate.value && minDate.value > maxDate.value)
  minDate.value = startOfCalendarMonth(maxDate.value)
if (minDate.value && minDateProperty.value && minDate.value.getTime() !== asDate(minDateProperty.value)?.getTime())
  minDateProperty.value = new Date(minDate.value)
const boundedInitialDate = minDate.value && initialDate < minDate.value
  ? minDate.value
  : maxDate.value && initialDate > maxDate.value
    ? maxDate.value
    : initialDate
currentMonth.value = startOfCalendarMonth(boundedInitialDate)
focusedDate.value = new Date(boundedInitialDate)
pickerAnchorDate.value = new Date(boundedInitialDate)
pickerBaseYear.value = boundedInitialDate.getFullYear()
function dateFormatter(options: Intl.DateTimeFormatOptions = {}, calendarType = primaryCalendarType.value) {
  return new Intl.DateTimeFormat(locale.value, {
    ...options,
    ...(calendarType ? { calendar: intlCalendarNames[calendarType] } : {}),
  })
}
function calendarParts(date: Date, calendarType = primaryCalendarType.value) {
  const parts = dateFormatter({ day: 'numeric', month: 'numeric', year: 'numeric', era: 'short' }, calendarType).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? ''
  return { day: get('day'), month: get('month'), year: get('year'), era: get('era') }
}
function calendarMonthIndex(date: Date, calendarType = primaryCalendarType.value) {
  const parts = dateFormatter({ month: 'numeric', numberingSystem: 'latn' }, calendarType).formatToParts(date)
  return Number(parts.find(part => part.type === 'month')?.value ?? '1') - 1
}
function calendarMonthKey(date: Date, calendarType = primaryCalendarType.value) {
  const parts = calendarParts(date, calendarType)
  return `${parts.era}:${parts.year}:${parts.month}`
}
function calendarYearKey(date: Date, calendarType = primaryCalendarType.value) {
  const parts = calendarParts(date, calendarType)
  return `${parts.era}:${parts.year}`
}
function startOfCalendarMonth(date: Date, calendarType = primaryCalendarType.value) {
  const start = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate())
  const key = calendarMonthKey(start, calendarType)
  for (let offset = 0; offset < 40; offset++) {
    const previous = localCalendarDate(start.getFullYear(), start.getMonth(), start.getDate() - 1)
    if (calendarMonthKey(previous, calendarType) !== key)
      break
    start.setTime(previous.getTime())
  }
  return start
}
function startOfCalendarYear(date: Date) {
  const key = calendarYearKey(date)
  let previousOffset = -400
  let sameYearOffset = 0
  while (sameYearOffset - previousOffset > 1) {
    const offset = Math.floor((previousOffset + sameYearOffset) / 2)
    const candidate = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + offset)
    if (calendarYearKey(candidate) === key)
      sameYearOffset = offset
    else
      previousOffset = offset
  }
  return localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + sameYearOffset)
}
function endOfCalendarMonth(date: Date) {
  const next = addCalendarMonths(startOfCalendarMonth(date), 1)
  return localCalendarDate(next.getFullYear(), next.getMonth(), next.getDate() - 1)
}
function addCalendarMonths(date: Date, amount: number) {
  let start = startOfCalendarMonth(date)
  const direction = amount < 0 ? -1 : 1
  for (let index = 0; index < Math.abs(Math.trunc(amount)); index++) {
    const adjacent = localCalendarDate(start.getFullYear(), start.getMonth(), start.getDate() + (direction < 0 ? -1 : 35))
    start = startOfCalendarMonth(adjacent)
  }
  return start
}
function addCalendarYears(date: Date, amount: number) {
  let start = startOfCalendarYear(date)
  const direction = amount < 0 ? -1 : 1
  for (let index = 0; index < Math.abs(Math.trunc(amount)); index++) {
    const adjacent = localCalendarDate(start.getFullYear(), start.getMonth(), start.getDate() + (direction < 0 ? -1 : 200))
    if (direction > 0 && calendarYearKey(adjacent) === calendarYearKey(start))
      adjacent.setDate(adjacent.getDate() + 200)
    start = startOfCalendarYear(adjacent)
  }
  return start
}
function dayOffsetInCalendarMonth(date: Date) {
  const start = startOfCalendarMonth(date)
  let offset = 0
  while (offset < 40 && dateKey(localCalendarDate(start.getFullYear(), start.getMonth(), start.getDate() + offset)) !== dateKey(date))
    offset++
  return offset
}
function dateAtCalendarMonthOffset(monthStart: Date, offset: number) {
  const monthAfter = addCalendarMonths(monthStart, 1)
  const lastDay = localCalendarDate(monthAfter.getFullYear(), monthAfter.getMonth(), monthAfter.getDate() - 1)
  return localCalendarDate(monthStart.getFullYear(), monthStart.getMonth(), monthStart.getDate() + Math.min(offset, dayOffsetInCalendarMonth(lastDay)))
}
function clampToDateBounds(date: Date) {
  if (minDate.value && date < minDate.value)
    return new Date(minDate.value)
  if (maxDate.value && date > maxDate.value)
    return new Date(maxDate.value)
  return new Date(date)
}
function firstDisplayedMonthForDate(date: Date) {
  const count = visibleMonthCount.value
  const monthIndex = calendarMonthIndex(date)
  if (count <= 12 && 12 % count !== 0 && monthIndex + count > 11)
    return calendarMonthsInYear(date)[12 - count] ?? startOfCalendarMonth(date)
  return startOfCalendarMonth(date)
}
function displayCalendarDate(value: Date | null | undefined, shouldFocus: boolean) {
  if (value == null)
    return api
  const date = asDate(value)
  if (!date)
    throw new TypeError('sap.ui.unified.Calendar date must be a valid Date')
  assertSupportedCalendarDate(date)
  if ((minDate.value && date < minDate.value) || (maxDate.value && date > maxDate.value))
    throw new Error(`Date must be within minDate and maxDate bounds for ${api}`)
  focusedDate.value = date
  if (pickerMode.value === 'month')
    currentMonth.value = firstDisplayedMonthForDate(date)
  if (shouldFocus && pickerMode.value === 'month')
    nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(date)}"]`)?.focus())
  return api
}
function dateKey(date: Date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
function sapDayKey(date: Date) {
  return `${String(date.getFullYear()).padStart(4, '0')}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}
function sameDate(a: Date | null | undefined, b: Date) {
  return Boolean(a && dateKey(a) === dateKey(b))
}
function isOutsideDateBounds(startDate: Date, endDate: Date) {
  return Boolean((minDate.value && endDate < minDate.value) || (maxDate.value && startDate > maxDate.value))
}
function normalizeMonths(value: number) {
  if (typeof value !== 'number' || !Number.isInteger(value))
    throw new TypeError('sap.ui.unified.Calendar months must be an integer.')
  return value
}
function validateCalendarEnumProperty<T extends string>(name: string, value: T | null, allowedValues: readonly T[], typeName: string): T | null {
  if (value == null)
    return (ui5CalendarMetadata.getProperty(name)?.defaultValue ?? null) as T | null
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected ${typeName} for property "${name}" of Element sap.ui.unified.Calendar#${controlId.value}`)
  }
  return value
}
function validateCalendarManagedProperty(name: string, value: unknown) {
  const property = ui5CalendarMetadata.getProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in Element sap.ui.unified.Calendar#${controlId.value}`)
  const type = property.type
  let normalizedValue = value
  if (normalizedValue == null) {
    normalizedValue = property.defaultValue
    if (normalizedValue == null)
      return normalizedValue
  }
  if (type === 'string') {
    if (typeof normalizedValue !== 'string' && !(normalizedValue instanceof String))
      normalizedValue = String(normalizedValue)
    else if (normalizedValue instanceof String)
      normalizedValue = normalizedValue.valueOf()
  }
  else if (type === 'string[]') {
    if (typeof normalizedValue === 'string')
      normalizedValue = [normalizedValue]
    if (!Array.isArray(normalizedValue))
      throw new Error(`"${String(normalizedValue)}" is of type ${typeof normalizedValue}, expected string[] for property "${name}" of Element sap.ui.unified.Calendar#${controlId.value}`)
    normalizedValue = normalizedValue.map(value => String(value))
  }
  else if (type === 'int[]') {
    if (Array.isArray(normalizedValue))
      normalizedValue = [...normalizedValue]
  }
  const valid = type === 'boolean'
    ? typeof normalizedValue === 'boolean'
    : type === 'int'
      ? Number.isInteger(normalizedValue)
      : type === 'float'
        ? typeof normalizedValue === 'number' && Number.isFinite(normalizedValue)
        : type === 'int[]'
          ? Array.isArray(normalizedValue) && normalizedValue.every(Number.isInteger)
          : type === 'object'
            ? normalizedValue === null || typeof normalizedValue === 'object'
            : type === 'sap.ui.core.CSSSize'
              ? typeof normalizedValue === 'string' && ui5CssSizePattern.test(normalizedValue)
              : type === 'sap.ui.core.ID' || type === 'sap.ui.core.URI'
                ? typeof normalizedValue === 'string'
                : type === 'sap.ui.core.BusyIndicatorSize'
                  ? normalizedValue === null || ['Auto', 'Small', 'Medium', 'Large', 'Section'].includes(String(normalizedValue))
                  : type === 'sap.base.i18n.date.CalendarType'
                    ? normalizedValue === null || ['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'].includes(String(normalizedValue))
                    : type === 'sap.base.i18n.date.CalendarWeekNumbering'
                      ? normalizedValue === null || ['Default', 'ISO_8601', 'MiddleEastern', 'WesternTraditional'].includes(String(normalizedValue))
                      : true
  if (!valid)
    throw new Error(`"${String(normalizedValue)}" is of type ${typeof normalizedValue}, expected ${type} for property "${name}" of Element sap.ui.unified.Calendar#${controlId.value}`)
  return normalizedValue
}
function defaultFirstDay() {
  return /^(?:en-US|en-CA|ja|zh|ko)/i.test(locale.value) ? 0 : 1
}
function localeWeekConfiguration() {
  const info = getUi5LocaleWeekInfo(locale.value)
  if (info)
    return { firstDayOfWeek: info.firstDay % 7, minimalDaysInFirstWeek: info.minimalDays ?? 1 }
  return { firstDayOfWeek: defaultFirstDay(), minimalDaysInFirstWeek: defaultFirstDay() === 0 ? 1 : 4 }
}
function weekConfiguration() {
  switch (calendarWeekNumbering.value) {
    case 'ISO_8601': return { firstDayOfWeek: 1, minimalDaysInFirstWeek: 4 }
    case 'MiddleEastern': return { firstDayOfWeek: 6, minimalDaysInFirstWeek: 1 }
    case 'WesternTraditional': return { firstDayOfWeek: 0, minimalDaysInFirstWeek: 1 }
    default: return localeWeekConfiguration()
  }
}
const weekStart = computed(() => firstDayOfWeek.value >= 0 && firstDayOfWeek.value <= 6 ? firstDayOfWeek.value : weekConfiguration().firstDayOfWeek)
function monthLabel(date: Date) {
  return dateFormatter({ month: 'long', year: 'numeric' }).format(date)
}
function monthName(date: Date, calendarType = primaryCalendarType.value, width: 'long' | 'short' = 'long') {
  return dateFormatter({ month: width }, calendarType).format(date)
}
function normalizeCalendarRangeLabel(value: string) {
  return value.replace(/\s*–\s*/g, '\u2009–\u2009')
}
function monthRangeName(startDate: Date, endDate: Date, calendarType = primaryCalendarType.value, width: 'long' | 'short' = 'long') {
  const formatter = dateFormatter({ month: width }, calendarType)
  if (typeof formatter.formatRange === 'function')
    return normalizeCalendarRangeLabel(formatter.formatRange(startDate, endDate))
  return `${monthName(startDate, calendarType, width)}\u2009–\u2009${monthName(endDate, calendarType, width)}`
}
function yearName(date: Date, calendarType = primaryCalendarType.value) {
  const calendarName = calendarType ? intlCalendarNames[calendarType] : primaryCalendarName.value
  return dateFormatter({ year: 'numeric', ...(calendarName === 'japanese' ? { era: 'short' } : {}) }, calendarType).format(date)
}
function yearRangeName(startDate: Date, endDate: Date, calendarType: Ui5CalendarType) {
  const calendarName = intlCalendarNames[calendarType]
  const formatter = dateFormatter({ year: 'numeric', ...(calendarName === 'japanese' ? { era: 'short' } : {}) }, calendarType)
  const startYear = formatter.format(startDate)
  const endYear = formatter.format(endDate)
  return startYear === endYear ? `${startYear}\u2009–\u2009${endYear}` : normalizeCalendarRangeLabel(formatter.formatRange(startDate, endDate))
}
function pickerYearValue(date: Date) {
  return primaryCalendarName.value === 'gregory' ? calendarParts(date).year : calendarYearKey(date)
}
function localCalendarDate(year: number, month = 0, day = 1) {
  const date = new Date(0)
  date.setFullYear(year, month, day)
  date.setHours(0, 0, 0, 0)
  return date
}
function calendarMonthsInYear(date: Date) {
  const start = startOfCalendarYear(date)
  const yearKey = calendarYearKey(start)
  const result: Date[] = []
  let month = startOfCalendarMonth(start)
  for (let index = 0; index < 13 && calendarYearKey(month) === yearKey; index++) {
    result.push(month)
    month = addCalendarMonths(month, 1)
  }
  return result
}
function pickerIntervalIncludes(startDate: Date, endDate: Date) {
  const selected = selectedDates.value[0]
  if (!selected?.startDate)
    return false
  const selectedEnd = selected.endDate ?? selected.startDate
  return startDate <= selectedEnd && endDate >= selected.startDate
}
const pickerMonths = computed(() => calendarMonthsInYear(pickerAnchorDate.value).map((date, index) => ({
  value: String(index),
  date,
  label: monthName(date),
  secondaryLabel: (() => {
    const secondaryType = effectiveSecondaryCalendarType.value
    if (!secondaryType)
      return null
    const endDate = endOfCalendarMonth(date)
    return calendarMonthKey(date, secondaryType) === calendarMonthKey(endDate, secondaryType)
      ? monthName(date, secondaryType, 'short')
      : monthRangeName(date, endDate, secondaryType, 'short')
  })(),
  ariaLabel: (() => {
    const primaryLabel = `${monthName(date)} ${yearName(pickerAnchorDate.value)}`
    const secondaryType = effectiveSecondaryCalendarType.value
    if (!secondaryType)
      return primaryLabel
    const endDate = endOfCalendarMonth(date)
    const secondaryMonthStart = calendarParts(date, secondaryType)
    const secondaryMonthEnd = calendarParts(endDate, secondaryType)
    const secondaryMonthInfo = secondaryMonthStart.month === secondaryMonthEnd.month
      ? monthName(date, secondaryType, 'short')
      : monthRangeName(date, endDate, secondaryType, 'short')
    const secondaryYearInfo = secondaryMonthStart.month === secondaryMonthEnd.month
      ? yearName(date, secondaryType)
      : yearRangeName(date, endDate, secondaryType)
    return `${primaryLabel} ${secondaryMonthInfo} ${secondaryYearInfo}`
  })(),
  selected: pickerIntervalIncludes(date, endOfCalendarMonth(date)),
  focused: calendarMonthKey(focusedDate.value) === calendarMonthKey(date),
  disabled: isOutsideDateBounds(date, endOfCalendarMonth(date)),
})))
const pickerMonthColumns = computed(() => effectiveSecondaryCalendarType.value ? 2 : 3)
const pickerYears = computed(() => Array.from({ length: 20 }, (_, index) => {
  const year = startOfCalendarYear(localCalendarDate(pickerAnchorDate.value.getFullYear() - 10 + index, pickerAnchorDate.value.getMonth(), pickerAnchorDate.value.getDate()))
  const endDate = addCalendarYears(year, 1)
  endDate.setDate(endDate.getDate() - 1)
  return { value: pickerYearValue(year), date: year, label: yearName(year), selected: pickerIntervalIncludes(year, endDate), focused: calendarYearKey(focusedDate.value) === calendarYearKey(year), disabled: isOutsideDateBounds(year, endDate) }
}))
const pickerYearRanges = computed(() => Array.from({ length: 8 }, (_, index) => {
  const startDate = addCalendarYears(pickerAnchorDate.value, -90 + index * 20)
  const endDate = addCalendarYears(startDate, 20)
  endDate.setDate(endDate.getDate() - 1)
  return { value: pickerYearValue(startDate), startDate, endDate, label: `${yearName(startDate)}\u2009–\u2009${yearName(endDate)}`, selected: pickerIntervalIncludes(startDate, endDate), focused: focusedDate.value >= startDate && focusedDate.value <= endDate, disabled: isOutsideDateBounds(startDate, endDate) }
}))
function pickerHeaderYearLabel() {
  if (pickerMode.value === 'yearRangePicker') {
    const range = pickerYearRanges.value.find(item => item.focused) ?? pickerYearRanges.value.find(item => item.selected)
    return range?.label ?? yearName(focusedDate.value)
  }
  if (pickerMode.value === 'yearPicker' && pickerYears.value.length) {
    return `${pickerYears.value[0]!.label} - ${pickerYears.value.at(-1)!.label}`
  }
  if (pickerMode.value === 'monthPicker')
    return yearName(pickerAnchorDate.value)
  return yearName(focusedDate.value)
}
function pickerHeaderSecondaryYearLabel() {
  const secondaryType = effectiveSecondaryCalendarType.value
  if (!secondaryType)
    return ''
  if (pickerMode.value !== 'monthPicker')
    return yearName(pickerAnchorDate.value, secondaryType)
  const startDate = startOfCalendarYear(pickerAnchorDate.value)
  const endDate = addCalendarYears(startDate, 1)
  endDate.setDate(endDate.getDate() - 1)
  return calendarYearKey(startDate, secondaryType) === calendarYearKey(endDate, secondaryType)
    ? yearName(startDate, secondaryType)
    : yearRangeName(startDate, endDate, secondaryType)
}
function weekStartDate(date: Date, firstDay: number) {
  return localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() - firstDay + 7) % 7))
}
function firstWeekStart(year: number, firstDay: number, minimalDays: number) {
  const jan1 = localCalendarDate(year, 0, 1)
  const start = weekStartDate(jan1, firstDay)
  const daysInYear = 7 - ((jan1.getDay() - firstDay + 7) % 7)
  return daysInYear < minimalDays ? localCalendarDate(start.getFullYear(), start.getMonth(), start.getDate() + 7) : start
}
function weekNumber(date: Date) {
  const { firstDayOfWeek, minimalDaysInFirstWeek } = weekConfiguration()
  const start = weekStartDate(date, firstDayOfWeek)
  let year = date.getFullYear()
  let first = firstWeekStart(year, firstDayOfWeek, minimalDaysInFirstWeek)
  if (start < first) {
    year--
    first = firstWeekStart(year, firstDayOfWeek, minimalDaysInFirstWeek)
  }
  else {
    const next = firstWeekStart(year + 1, firstDayOfWeek, minimalDaysInFirstWeek)
    if (start >= next) {
      year++
      first = next
    }
  }
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
  const firstDay = Date.UTC(first.getFullYear(), first.getMonth(), first.getDate())
  return Math.floor((startDay - firstDay) / 604_800_000) + 1
}
function weekHeaderLabel() {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_WEEK_NUMBERS')
}
function weekHeaderAccessibleLabel() {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_WEEK')
}
function currentDateLabel() {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_BTN_TODAY')
}
function calendarRoleDescription() {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_DIALOG')
}
function previousNavigationLabel() {
  const key = pickerMode.value === 'month'
    ? 'CALENDAR_BTN_PREV_MONTH_TITLE'
    : pickerMode.value === 'monthPicker'
      ? 'CALENDAR_BTN_PREV_YEAR_TITLE'
      : 'CALENDAR_BTN_PREV_YEAR_RANGE_TITLE'
  return getUi5CalendarMessage(locale.value, key)
}
function nextNavigationLabel() {
  const key = pickerMode.value === 'month'
    ? 'CALENDAR_BTN_NEXT_MONTH_TITLE'
    : pickerMode.value === 'monthPicker'
      ? 'CALENDAR_BTN_NEXT_YEAR_TITLE'
      : 'CALENDAR_BTN_NEXT_YEAR_RANGE_TITLE'
  return getUi5CalendarMessage(locale.value, key)
}
function monthHeaderAriaLabel(text: string) {
  return getUi5CalendarMessage(locale.value, 'CALENDAR_HEADER_MONTH_BUTTON', text)
}
function monthHeaderTooltip(text: string) {
  return `${monthHeaderAriaLabel(text)} (${getUi5CalendarMessage(locale.value, 'CALENDAR_HEADER_MONTH_BUTTON_SHORTCUT')})`
}
function yearHeaderAriaLabel(date: Date) {
  const primary = pickerMode.value === 'yearPicker'
    ? pickerHeaderYearLabel()
    : pickerMode.value === 'month'
      ? yearName(date)
      : pickerHeaderYearLabel()
  const secondary = effectiveSecondaryCalendarType.value
    ? pickerMode.value === 'month' ? yearName(date, effectiveSecondaryCalendarType.value) : pickerHeaderSecondaryYearLabel()
    : ''
  const text = [primary, secondary].filter(Boolean).join(', ')
  return pickerMode.value === 'yearPicker'
    ? text
    : getUi5CalendarMessage(locale.value, 'CALENDAR_HEADER_YEAR_BUTTON', text)
}
function yearHeaderTooltip(date: Date) {
  const shortcut = getUi5CalendarMessage(locale.value, pickerMode.value === 'yearPicker' ? 'CALENDAR_HEADER_YEAR_RANGE_BUTTON_SHORTCUT' : 'CALENDAR_HEADER_YEAR_BUTTON_SHORTCUT')
  if (pickerMode.value === 'yearPicker') {
    const first = pickerYears.value[0]?.label ?? ''
    const last = pickerYears.value.at(-1)?.label ?? ''
    return `${getUi5CalendarMessage(locale.value, 'CALENDAR_HEADER_YEAR_RANGE_BUTTON', first, last)} (${shortcut})`
  }
  return `${yearHeaderAriaLabel(date)} (${shortcut})`
}
function isPickerExpanded(...modes: Array<typeof pickerMode.value>) {
  return modes.includes(pickerMode.value)
}
function formatDate(date: Date) {
  return dateFormatter({ dateStyle: 'full' }).format(date)
}
function dayAriaLabel(day: { date: Date, specialType?: string }) {
  const selectedRange = selectedDates.value.find(range => range.startDate && range.endDate)
  let label = formatDate(day.date)
  if (selectedRange && sameDate(day.date, selectedRange.startDate!)) {
    label = getUi5CalendarMessage(locale.value, 'CALENDAR_RANGE_SELECTION_START_DATE', formatDate(selectedRange.startDate!))
  }
  else if (selectedRange && sameDate(day.date, selectedRange.endDate!)) {
    label = getUi5CalendarMessage(locale.value, 'CALENDAR_RANGE_SELECTION_END_DATE', formatDate(selectedRange.endDate!))
  }
  else if (selectedRange && day.date > selectedRange.startDate! && day.date < selectedRange.endDate!) {
    label = getUi5CalendarMessage(locale.value, 'CALENDAR_RANGE_SELECTION_PART_OF_RANGE', formatDate(day.date))
  }
  if (effectiveSecondaryCalendarType.value) {
    label += ` ${dateFormatter({ dateStyle: 'full' }, effectiveSecondaryCalendarType.value).format(day.date)}`
  }
  const type = day.specialType ?? 'None'
  const specialTypeLabel = legendTypeLabels.value[type]
  if (specialTypeLabel) {
    label += `; ${specialTypeLabel}`
  }
  else if (/^Type\d{2}$/.test(type)) {
    label += `; ${getUi5CalendarMessage(locale.value, 'LEGEND_UNNAMED_TYPE', Number(type.slice(4)))}`
  }
  return label
}
function dayTooltip(day: { tooltips?: string[], today: boolean, nonWorking: boolean }) {
  const labels = getUi5CalendarLegendTranslation(locale.value).items
  return [...new Set([day.today ? labels.Today : '', day.nonWorking ? labels.NonWorkingDay : '', ...(day.tooltips ?? [])].filter(Boolean))].join(' ')
}
function dayAriaDescribedBy(day: { rangeStart: boolean, rangeEnd: boolean }) {
  const ids = [
    day.rangeStart ? `${controlId.value}-rangeStartDescription` : '',
    day.rangeEnd ? `${controlId.value}-rangeEndDescription` : '',
  ].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

const weekdayLabels = computed(() => Array.from({ length: 7 }, (_, index) => {
  const date = localCalendarDate(2023, 0, 1 + (weekStart.value + index) % 7)
  return new Intl.DateTimeFormat(locale.value, { weekday: 'short' }).format(date)
}))
// MonthRenderer#renderDayNames: the invisible text holds the wide stand-alone day name (aWeekDaysWide).
const weekdayWideLabels = computed(() => Array.from({ length: 7 }, (_, index) => {
  const date = localCalendarDate(2023, 0, 1 + (weekStart.value + index) % 7)
  return new Intl.DateTimeFormat(locale.value, { weekday: 'long' }).format(date)
}))
const visibleMonths = computed(() => Array.from({ length: visibleMonthCount.value }, (_, index) => {
  const monthDate = addCalendarMonths(currentMonth.value, index)
  const offset = (monthDate.getDay() - weekStart.value + 7) % 7
  const gridStart = localCalendarDate(monthDate.getFullYear(), monthDate.getMonth(), monthDate.getDate() - offset)
  const daysInMonth = endOfCalendarMonth(monthDate).getDate()
  const dayCount = visibleMonthCount.value > 1 ? Math.ceil((offset + daysInMonth) / 7) * 7 : 42
  const drag = intervalDrag.value
  const dragRange = drag
    ? drag.pendingStart || drag.moved
      ? { startDate: drag.anchor < drag.extent ? drag.anchor : drag.extent, endDate: drag.anchor > drag.extent ? drag.anchor : drag.extent }
      : { startDate: drag.anchor, endDate: null }
    : null
  const days = Array.from({ length: dayCount }, (_unused, dayIndex) => {
    const date = localCalendarDate(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + dayIndex)
    const range = (dragRange ? [dragRange] : selectedDates.value).find(item => dateInRange(date, item))
    const matchingSpecialDates = specialDates.value.filter(item => dateInRange(date, item))
    let firstSpecialDateType: Ui5CalendarDateTypeRange | undefined
    let firstNonWorkingSpecialDateType: Ui5CalendarDateTypeRange | undefined
    for (const item of matchingSpecialDates) {
      if (item.type === 'NonWorking')
        firstNonWorkingSpecialDateType ??= item
      else
        firstSpecialDateType ??= item
      if (firstSpecialDateType && firstNonWorkingSpecialDateType)
        break
    }
    const specialDateTypes = matchingSpecialDates.filter(item => item === firstSpecialDateType || item === firstNonWorkingSpecialDateType)
    const special = specialDateTypes[0]
    const specialType = special?.type ?? 'None'
    const secondarySpecialType = special?.secondaryType ?? 'None'
    const specialDatePopup = explicitSpecialDatePopup(date)
    const activeLegendFilter = legendFilter.value
    const specialDateTypeFilter = activeLegendFilter?.type ?? ''
    const specialDateColorFilter = activeLegendFilter?.color?.toLowerCase() ?? ''
    const filteredBySpecialDateTypeOrColor = Boolean(specialDateTypeFilter || specialDateColorFilter)
      && (specialDateTypeFilter !== 'None' || Boolean(specialDateColorFilter))
    const isSpecialDateTypeRequired = (item: Ui5CalendarDateTypeRange) => {
      if (item.type === 'None')
        return false
      const color = item.type === 'NonWorking' ? '' : item.color?.toLowerCase() ?? ''
      return filteredBySpecialDateTypeOrColor
        ? specialDateColorFilter === color && specialDateTypeFilter === item.type
        : !specialDateTypeFilter || specialDateTypeFilter === 'None' || specialDateTypeFilter === item.type
    }
    const specialDateMarkerEnabled = Boolean(special && calendarMonthKey(date) === calendarMonthKey(monthDate))
    const specialTypeClass = specialDateMarkerEnabled && special && isSpecialDateTypeRequired(special) ? special.type : undefined
    const ariaSpecialType = specialDateMarkerEnabled
      ? [...specialDateTypes].reverse().find(isSpecialDateTypeRequired)?.type
      : undefined
    const specialDateColor = special?.type === 'NonWorking' ? '' : special?.color?.toLowerCase() ?? ''
    const specialDateColorRequired = Boolean(specialDateColor) && (
      !filteredBySpecialDateTypeOrColor
      || (specialDateColor === specialDateColorFilter && specialDateTypeFilter === specialType)
      || (specialDateColor === specialDateColorFilter && (!specialDateTypeFilter || specialDateTypeFilter === 'None'))
    )
    const specialDateTooltips = specialDateMarkerEnabled
      ? specialDateTypes.filter(isSpecialDateTypeRequired).map(item => item.tooltip).filter((tooltip): tooltip is string => Boolean(tooltip))
      : []
    return {
      date,
      key: dateKey(date),
      day: calendarParts(date).day,
      secondaryDay: effectiveSecondaryCalendarType.value ? calendarParts(date, effectiveSecondaryCalendarType.value).day : null,
      otherMonth: calendarMonthKey(date) !== calendarMonthKey(monthDate),
      selected: Boolean(range),
      rangeStart: Boolean(range?.endDate && sameDate(range.startDate, date)),
      rangeEnd: Boolean(range?.endDate && sameDate(range.endDate, date)),
      rangeBetween: Boolean(range?.endDate && date > range.startDate && date < range.endDate),
      specialType: ariaSpecialType && ariaSpecialType !== 'None' ? ariaSpecialType : undefined,
      specialTypeClass: specialTypeClass && specialTypeClass !== 'None' ? specialTypeClass : undefined,
      specialColor: specialDateColorRequired ? special?.color : undefined,
      specialHasCustomColor: Boolean(specialDateColor),
      hasSpecialDateMarker: specialDateMarkerEnabled && Boolean(special && (specialType !== 'None' || specialDateColor)),
      customDataAttributes: specialDateMarkerEnabled && special?.customData ? specialDateCustomDataAttributes(special.customData) : undefined,
      ariaHasPopup: specialDatePopup && specialDatePopup !== 'None'
        ? specialDatePopup.toLowerCase() as Exclude<Lowercase<NonNullable<Ui5CalendarDateTypeRange['ariaHasPopup']>>, 'none'>
        : undefined,
      tooltips: specialDateTooltips,
      today: sameDate(new Date(), date),
      focused: sameDate(focusedDate.value, date),
      disabled: isDisabled(date),
      nonWorking: specialType === 'Working' || secondarySpecialType === 'Working'
        ? false
        : specialType === 'NonWorking' || secondarySpecialType === 'NonWorking' || nonWorkingDays.value.includes(date.getDay()),
    }
  })
  const weeks = Array.from({ length: days.length / 7 }, (_, index) => {
    const startDate = days[index * 7]!.date
    return { number: weekNumber(startDate), startDate, endDate: days[index * 7 + 6]!.date }
  })
  return { date: monthDate, key: calendarMonthKey(monthDate), label: monthLabel(monthDate), days, weeks }
}))
const monthHeaderText = computed(() => {
  const firstMonth = visibleMonths.value[0]
  const lastMonth = visibleMonths.value.at(-1)
  if (visibleMonthCount.value > 2 && firstMonth && lastMonth)
    return monthRangeName(firstMonth.date, lastMonth.date)
  return firstMonth ? monthName(firstMonth.date) : ''
})
function dateInRange(date: Date, range: Ui5CalendarDateRange) {
  const key = dateKey(date)
  return key >= dateKey(range.startDate) && key <= dateKey(range.endDate ?? range.startDate)
}
function getPendingIntervalStart(ranges: Ui5CalendarDateRange[]) {
  const firstRange = ranges[0]
  return intervalSelection.value && singleSelection.value && firstRange && !firstRange.endDate
    ? new Date(firstRange.startDate)
    : null
}
function fire(type: Ui5CalendarEvent['type'], parameters: Record<string, unknown> = {}) {
  const frozen = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event: Ui5CalendarEvent = {
    type,
    target: api,
    parameters: frozen,
    getId: () => type,
    getSource: () => api,
    getParameter: name => frozen[name],
    getParameters: () => frozen,
    cancelBubble: () => { bubblingCancelled = true },
    get defaultPrevented() { return defaultPrevented },
    preventDefault: () => {
      defaultPrevented = true
    },
  }
  emitCalendarEvent(type, event)
  dispatchEventProviderHandlers(type, event)
  void bubblingCancelled
  return event
}
function triggerValidateFieldGroup(ids: string[]) {
  fire('validateFieldGroup', { fieldGroupIds: [...ids] })
  return api
}
function attach<TListener>(type: Ui5CalendarEvent['type'], ...args: Ui5CalendarAttachArguments<TListener>) {
  return registerEventProviderHandler(type, args as unknown as Ui5EventAttachArguments<TListener>, false)
}
function detach<TListener>(type: Ui5CalendarEvent['type'], handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) {
  return detachEvent(type, handler as unknown as Ui5EventHandler<TListener>, listener)
}

function normalizeEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event id must be a non-empty string')
  return eventId
}

function normalizeEventRegistration<TListener>(args: Ui5EventAttachArguments<TListener>) {
  const [first, second, third] = args
  const handler = (typeof first === 'function' ? first : second) as Ui5EventHandler
  const data = typeof first === 'function' ? undefined : first
  const listener = (typeof first === 'function' ? second : third) as unknown
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  return { handler, data, listener: listener === api ? undefined : listener }
}

function registerEventProviderHandler<TListener>(eventId: string, args: Ui5EventAttachArguments<TListener>, once: boolean) {
  normalizeEventId(eventId)
  const registration = normalizeEventRegistration(args)
  const entry: CalendarEventRegistration = { ...registration, once, originalHandler: registration.handler, originalListener: registration.listener }
  const handlers = eventProviderHandlers.get(eventId) ?? []
  handlers.push(entry)
  eventProviderHandlers.set(eventId, handlers)
  return api
}

function attachEvent<TListener>(eventId: string, ...args: Ui5EventAttachArguments<TListener>) {
  return registerEventProviderHandler(eventId, args, false)
}

function attachEventOnce<TListener>(eventId: string, ...args: Ui5EventAttachArguments<TListener>) {
  return registerEventProviderHandler(eventId, args, true)
}

function detachEvent<TListener>(eventId: string, handler: Ui5EventHandler<TListener>, listener?: TListener) {
  normalizeEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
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

function dispatchEventProviderHandlers(eventId: string, event: Ui5Event) {
  const handlers = eventProviderHandlers.get(eventId)
  if (!handlers)
    return
  for (const entry of [...handlers]) {
    if (entry.once) {
      const current = eventProviderHandlers.get(eventId)
      const index = current?.indexOf(entry) ?? -1
      if (current && index >= 0) {
        current.splice(index, 1)
        if (!current.length)
          eventProviderHandlers.delete(eventId)
      }
    }
    const result: unknown = entry.handler.call(entry.listener || api, event, entry.data)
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
}

function createEvent(eventId: string, parameters: Record<string, unknown>) {
  const frozen = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event: Ui5Event = {
    type: eventId,
    target: api,
    parameters: frozen,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => frozen[name],
    getParameters: () => frozen,
    get defaultPrevented() { return defaultPrevented },
    preventDefault: () => defaultPrevented = true,
    cancelBubble: () => { bubblingCancelled = true },
  }
  return { event, isBubblingCancelled: () => bubblingCancelled }
}

const calendarEventIds = new Set<Ui5CalendarEvent['type']>(['select', 'cancel', 'startDateChange', 'weekNumberSelect', 'validateFieldGroup'])
function fireEvent(eventId: string, parametersOrAllowPreventDefault?: Record<string, unknown> | boolean, allowPreventDefaultOrBubbling = false, enableEventBubbling = false): Ui5CalendarPublicApi | boolean {
  normalizeEventId(eventId)
  const parameters = typeof parametersOrAllowPreventDefault === 'boolean' || parametersOrAllowPreventDefault == null ? {} : parametersOrAllowPreventDefault
  if (typeof parameters !== 'object' || Array.isArray(parameters))
    throw new TypeError('EventProvider parameters must be an object')
  const allowPreventDefault = typeof parametersOrAllowPreventDefault === 'boolean' ? parametersOrAllowPreventDefault : allowPreventDefaultOrBubbling
  const bubbling = typeof parametersOrAllowPreventDefault === 'boolean' ? allowPreventDefaultOrBubbling : enableEventBubbling
  if (calendarEventIds.has(eventId as Ui5CalendarEvent['type'])) {
    const event = fire(eventId as Ui5CalendarEvent['type'], parameters)
    return allowPreventDefault ? !event.defaultPrevented : api
  }
  const { event, isBubblingCancelled } = createEvent(eventId, parameters)
  dispatchEventProviderHandlers(eventId, event)
  // Calendar has no eventing parent unless one is supplied by a ManagedObject wrapper.
  const parent = (api as Ui5CalendarPublicApi & { getEventingParent?: () => Ui5EventProviderParent | null }).getEventingParent?.()
  if (bubbling && !isBubblingCancelled() && parent?.fireEvent)
    parent.fireEvent(eventId, parameters, allowPreventDefault, true)
  return allowPreventDefault ? !event.defaultPrevented : api
}

interface Ui5EventProviderParent {
  fireEvent?: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => unknown
  getEventingParent?: () => Ui5EventProviderParent | null
}
function publishSelection(selectEventCount = 1, selectionChanged = true) {
  if (selectionChanged) {
    const value = selectedDates.value.map(range => ({ startDate: new Date(range.startDate), endDate: range.endDate ? new Date(range.endDate) : null }))
    emit('update:selectedDates', value)
    emit('update:modelValue', value[0]?.startDate ?? null)
  }
  for (let index = 0; index < selectEventCount; index++)
    fire('select')
}
function setHighZoomActive() {
  if (typeof window === 'undefined')
    return
  viewportWidth.value = window.visualViewport?.width ?? window.innerWidth
  highZoomActive.value = viewportWidth.value <= 320
  updateCalendarWidth()
}
function updateCalendarWidth() {
  const width = root.value?.getBoundingClientRect().width ?? 0
  if (width > 0)
    calendarWidth.value = width
}
function parseDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match)
    return null
  const date = new Date(0)
  date.setFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  date.setHours(0, 0, 0, 0)
  return date
}
function parseHighZoomRangeDate(value: string) {
  const isoDate = parseDateKey(value)
  if (isoDate)
    return isoDate
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
  if (!match)
    return null
  const date = localCalendarDate(Number(match[3]), Number(match[2]) - 1, Number(match[1]))
  return date.getDate() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getFullYear() === Number(match[3]) ? date : null
}
function onHighZoomDateValue(value: Date | null) {
  if (!value || isDisabled(value))
    return
  const date = localCalendarDate(value.getFullYear(), value.getMonth(), value.getDate())
  setSelectedDateItems([{ startDate: date, endDate: null }])
  intervalStart.value = null
  focusedDate.value = date
  currentMonth.value = startOfCalendarMonth(date)
  publishSelection()
}
function onHighZoomRangeValue(value: string) {
  const [startValue, endValue] = value.split(' - ')
  const startDate = parseHighZoomRangeDate(startValue ?? '')
  const endDate = parseHighZoomRangeDate(endValue ?? '')
  if (!startDate || isDisabled(startDate) || (endDate && isDisabled(endDate)))
    return
  setSelectedDateItems([{ startDate, endDate: endDate ?? null }])
  intervalStart.value = null
  focusedDate.value = endDate ?? startDate
  currentMonth.value = startOfCalendarMonth(focusedDate.value)
  publishSelection()
}
function selectDate(date: Date, updateFocusedDate = true) {
  if (isDisabled(date))
    return
  if (intervalSelection.value && !singleSelection.value)
    throw new Error('Calender don\'t support multiple interval selection')
  if (updateFocusedDate)
    focusedDate.value = new Date(date)
  if (intervalSelection.value) {
    if (!intervalStart.value) {
      intervalStart.value = new Date(date)
      setSelectedDateItems([{ startDate: new Date(date), endDate: null }])
      publishSelection()
    }
    else {
      const [startDate, endDate] = date < intervalStart.value ? [date, intervalStart.value] : [intervalStart.value, date]
      setSelectedDateItems([{ startDate: new Date(startDate), endDate: new Date(endDate) }])
      intervalStart.value = null
      publishSelection()
      return
    }
    return
  }
  const existing = selectedDates.value.findIndex(range => sameDate(range.startDate, date))
  if (!singleSelection.value && existing >= 0)
    setSelectedDateItems(selectedDates.value.filter((_, index) => index !== existing))
  else if (singleSelection.value)
    setSelectedDateItems([{ startDate: new Date(date), endDate: null }])
  else
    setSelectedDateItems([...selectedDates.value, { startDate: new Date(date), endDate: null }])
  publishSelection()
}
function rememberOtherMonthPointerFocus(event: MouseEvent | PointerEvent) {
  if (pointerOtherMonthFocusTimeout)
    clearTimeout(pointerOtherMonthFocusTimeout)
  pointerOtherMonthFocusTimeout = undefined
  pointerOtherMonthFocus = null
  if (event.button === 0 && !intervalSelection.value) {
    const dayTarget = (event.target as Element | null)?.closest<HTMLElement>('.sapUiCalItem[data-date]')
    const date = dayTarget?.dataset.date ? parseDateKey(dayTarget.dataset.date) : null
    if (dayTarget?.classList.contains('sapUiCalItemOtherMonth') && date && !isDisabled(date)) {
      pointerOtherMonthFocus = { key: dateKey(date), restoreDate: new Date(focusedDate.value) }
    }
  }
}
function onCalendarMouseDown(event: MouseEvent) {
  rememberOtherMonthPointerFocus(event)
  if (pointerOtherMonthFocus)
    event.preventDefault()
}
function onCalendarPointerDown(event: PointerEvent) {
  rememberOtherMonthPointerFocus(event)
  if (event.pointerType !== 'mouse' || event.button !== 0 || pickerMode.value !== 'month' || !singleSelection.value || !intervalSelection.value)
    return
  const target = (event.target as Element | null)?.closest<HTMLElement>('.sapUiCalItem[data-date]')
  if (!target || !root.value?.contains(target))
    return
  const date = parseDateKey(target.dataset.date ?? '')
  if (!date || isDisabled(date))
    return

  event.preventDefault()
  const pendingStart = Boolean(intervalStart.value)
  intervalDrag.value = {
    anchor: pendingStart ? new Date(intervalStart.value!) : date,
    extent: date,
    pendingStart,
    moved: false,
  }
  focusedDate.value = date
  target.focus()
  intervalDragDocument = target.ownerDocument
  intervalDragDocument.addEventListener('pointermove', onCalendarPointerMove)
  intervalDragDocument.addEventListener('pointerup', onCalendarPointerUp)
  intervalDragDocument.addEventListener('pointercancel', onCalendarPointerUp)
}
function updateIntervalDragFromEvent(event: PointerEvent) {
  const drag = intervalDrag.value
  if (!drag)
    return
  const target = (event.target as Element | null)?.closest<HTMLElement>('.sapUiCalItem[data-date]')
  if (!target || !root.value?.contains(target))
    return
  const date = parseDateKey(target.dataset.date ?? '')
  if (!date || isDisabled(date) || sameDate(drag.extent, date))
    return
  intervalDrag.value = { ...drag, extent: date, moved: true }
}
function removeIntervalDragListeners() {
  intervalDragDocument?.removeEventListener('pointermove', onCalendarPointerMove)
  intervalDragDocument?.removeEventListener('pointerup', onCalendarPointerUp)
  intervalDragDocument?.removeEventListener('pointercancel', onCalendarPointerUp)
  intervalDragDocument = null
}
function onCalendarPointerMove(event: PointerEvent) {
  updateIntervalDragFromEvent(event)
}
function onCalendarPointerUp(event: PointerEvent) {
  updateIntervalDragFromEvent(event)
  const drag = intervalDrag.value
  removeIntervalDragListeners()
  intervalDrag.value = null
  if (!drag)
    return

  const endDate = drag.moved || drag.pendingStart ? drag.extent : null
  const startDate = endDate && drag.extent < drag.anchor ? drag.extent : drag.anchor
  const normalizedEnd = endDate && drag.extent < drag.anchor ? drag.anchor : endDate
  setSelectedDateItems([{ startDate: new Date(startDate), endDate: normalizedEnd ? new Date(normalizedEnd) : null }])
  intervalStart.value = normalizedEnd ? null : new Date(startDate)
  focusedDate.value = new Date(drag.extent)
  publishSelection()
  suppressedIntervalClickDate = dateKey(drag.extent)
  if (suppressedIntervalClickTimeout)
    clearTimeout(suppressedIntervalClickTimeout)
  suppressedIntervalClickTimeout = setTimeout(() => {
    suppressedIntervalClickDate = null
    suppressedIntervalClickTimeout = undefined
  }, 0)
}
function onDayClick(event: MouseEvent, date: Date) {
  if (event.detail > 0 && suppressedIntervalClickDate === dateKey(date)) {
    event.preventDefault()
    suppressedIntervalClickDate = null
    if (suppressedIntervalClickTimeout)
      clearTimeout(suppressedIntervalClickTimeout)
    suppressedIntervalClickTimeout = undefined
    return
  }
  const preserveFocus = pointerOtherMonthFocus?.key === dateKey(date)
  if (preserveFocus) {
    pointerOtherMonthFocusTimeout = setTimeout(() => {
      pointerOtherMonthFocus = null
      pointerOtherMonthFocusTimeout = undefined
    }, 0)
  }
  else {
    pointerOtherMonthFocus = null
  }
  if (!isDisabled(date))
    selectDate(date, !preserveFocus)
}
function toggleConsecutiveDays(endDate: Date) {
  const lastSelected = selectedDates.value.at(-1)?.startDate
  const startDate = lastSelected ? new Date(lastSelected) : new Date(endDate)
  const firstDate = startDate <= endDate ? startDate : endDate
  const lastDate = startDate <= endDate ? endDate : startDate
  const dates: Date[] = []
  for (let date = new Date(firstDate); date <= lastDate; date = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + 1))
    dates.push(new Date(date))
  const allSelected = dates.every(date => selectedDates.value.some(range => dateInRange(date, range)))
  let changed = 0
  let selectEventCount = 0
  for (const date of dates) {
    const index = selectedDates.value.findIndex(range => sameDate(range.startDate, date))
    if (!allSelected && index < 0) {
      selectEventCount++
      if (!isDisabled(date)) {
        setSelectedDateItems([...selectedDates.value, { startDate: date, endDate: null }])
        changed++
      }
    }
    else if (allSelected && index >= 0) {
      selectEventCount++
      if (!isDisabled(date)) {
        setSelectedDateItems(selectedDates.value.filter((_, itemIndex) => itemIndex !== index))
        changed++
      }
    }
  }
  if (selectEventCount)
    publishSelection(selectEventCount, changed > 0)
}
function selectWeek(week: { number: number, startDate: Date, endDate: Date }, monthDate: Date, moveFocusToWeekStart = true) {
  const singleIntervalSelection = singleSelection.value && intervalSelection.value
  const multipleDateSelection = !singleSelection.value && !intervalSelection.value
  if (primaryCalendarName.value !== 'gregory' || firstDayOfWeek.value !== -1 || (!singleIntervalSelection && !multipleDateSelection))
    return
  const startDate = new Date(week.startDate)
  const endDate = new Date(week.endDate)
  const focusStartDate = moveFocusToWeekStart && calendarMonthKey(startDate) === calendarMonthKey(monthDate)
  const boundedStart = minDate.value && minDate.value > startDate ? new Date(minDate.value) : startDate
  const boundedEnd = maxDate.value && maxDate.value < endDate ? new Date(maxDate.value) : endDate
  if (boundedStart > endDate || boundedEnd < startDate)
    return

  if (singleIntervalSelection) {
    const selected = selectedDates.value.some(range => range.endDate
      && sameDate(range.startDate, boundedStart)
      && sameDate(range.endDate, boundedEnd))
    const weekDays = selected ? null : new Ui5DateRange({ startDate: boundedStart, endDate: boundedEnd })
    if (focusStartDate)
      focusDay(boundedStart)
    const event = fire('weekNumberSelect', { weekNumber: week.number, weekDays })
    if (event.defaultPrevented)
      return
    const selectedRangeStart = weekDays?.getStartDate()
    setSelectedDateItems(selectedRangeStart && weekDays
      ? [weekDays as unknown as Ui5CalendarDateRange]
      : [])
    intervalStart.value = null
    publishSelection()
    return
  }

  const weekDates: Date[] = []
  let date = new Date(boundedStart)
  while (date <= boundedEnd) {
    weekDates.push(new Date(date))
    date = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + 1)
  }
  if (!weekDates.length)
    return
  const allDaysSelected = weekDates.every(date => selectedDates.value.some(range => sameDate(range.startDate, date)))
  const weekDays = new Ui5DateRange(allDaysSelected
    ? { startDate: new Date(boundedStart) }
    : { startDate: new Date(boundedStart), endDate: new Date(boundedEnd) })
  if (focusStartDate)
    focusDay(boundedStart)
  const event = fire('weekNumberSelect', { weekNumber: week.number, weekDays })
  if (event.defaultPrevented)
    return
  let changed = 0
  const selectDays = Boolean(weekDays.getEndDate())
  for (const date of weekDates) {
    if (isDisabled(date))
      continue
    const selectedIndex = selectedDates.value.findIndex(range => sameDate(range.startDate, date))
    if (!selectDays) {
      if (selectedIndex >= 0) {
        setSelectedDateItems(selectedDates.value.filter((_, index) => index !== selectedIndex))
        changed++
      }
    }
    else if (selectedIndex < 0) {
      setSelectedDateItems([...selectedDates.value, { startDate: date, endDate: null }])
      changed++
    }
  }
  if (changed) {
    publishSelection(changed)
  }
}
function isDisabled(date: Date) {
  return Boolean((minDate.value && date < minDate.value) || (maxDate.value && date > maxDate.value) || disabledDates.value.some(range => isDateDisabledByRange(date, range)))
}
function isDateDisabledByRange(date: Date, range: Ui5CalendarDateRange) {
  const dateValue = dateKey(date)
  const startValue = dateKey(range.startDate)
  if (!range.endDate)
    return dateValue === startValue
  return dateValue > startValue && dateValue < dateKey(range.endDate)
}
function removeRange<T extends Ui5CalendarDateRange>(ranges: T[], value: T | number): T | null {
  const index = typeof value === 'number'
    ? value
    : indexOfRange(ranges, value)
  if (index < 0 || index >= ranges.length)
    return null
  return ranges.splice(index, 1)[0] ?? null
}

function cloneDateValue(value: Ui5CalendarValue | undefined) {
  if (isDateObject(value))
    return new Date(value.getTime())
  return typeof value === 'string' ? asDate(value) : null
}

function applyMinDate(value: Date | null, propertyValue: Date | null = value) {
  minDate.value = value ? new Date(value) : null
  minDateProperty.value = cloneDateValue(propertyValue)
  if (value && maxDate.value && maxDate.value < value) {
    maxDate.value = endOfCalendarMonth(value)
    maxDateProperty.value = new Date(maxDate.value)
  }
  if (minDate.value && focusedDate.value < minDate.value)
    focusDay(minDate.value)
}

function applyMaxDate(value: Date | null, propertyValue: Date | null = value) {
  maxDate.value = value ? new Date(value) : null
  maxDateProperty.value = cloneDateValue(propertyValue)
  if (value && minDate.value && minDate.value > value) {
    minDate.value = startOfCalendarMonth(value)
    minDateProperty.value = new Date(minDate.value)
  }
  if (maxDate.value && focusedDate.value > maxDate.value)
    focusDay(maxDate.value)
}

function setMinDate(value: Date | null) {
  const date = value ? asDate(value) : null
  if (value && !date)
    throw new TypeError('sap.ui.unified.Calendar minDate must be a valid Date')
  if (date)
    assertSupportedCalendarDate(date)
  const propertyValue = cloneDateValue(value)
  if (propertyValue?.getTime() === minDateProperty.value?.getTime())
    return api
  const previousMaxDate = maxDate.value
  applyMinDate(date, propertyValue)
  emit('update:minDate', cloneDateValue(minDateProperty.value))
  if (date && previousMaxDate && date > previousMaxDate)
    emit('update:maxDate', cloneDateValue(maxDateProperty.value))
  return api
}

function setMaxDate(value: Date | null) {
  const date = value ? asDate(value) : null
  if (value && !date)
    throw new TypeError('sap.ui.unified.Calendar maxDate must be a valid Date')
  if (date)
    assertSupportedCalendarDate(date)
  const propertyValue = cloneDateValue(value)
  if (propertyValue?.getTime() === maxDateProperty.value?.getTime())
    return api
  const previousMinDate = minDate.value
  applyMaxDate(date, propertyValue)
  emit('update:maxDate', cloneDateValue(maxDateProperty.value))
  if (date && previousMinDate && date < previousMinDate)
    emit('update:minDate', cloneDateValue(minDateProperty.value))
  return api
}

function setAriaLabelledBy(value: string[]) {
  genericAssociationInitialized.add('ariaLabelledBy')
  if (value.length === ariaLabelledBy.value.length && value.every((id, index) => id === ariaLabelledBy.value[index]))
    return api
  ariaLabelledBy.value = [...value]
  emit('update:ariaLabelledBy', [...ariaLabelledBy.value])
  return api
}
function setLegend(value: string | Ui5CalendarLegendAssociation | null) {
  genericAssociationInitialized.add('legend')
  const nextId = typeof value === 'string' ? value : value?.getId() ?? null
  const currentId = typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
  if (nextId === currentId)
    return api
  legend.value = value
  emit('update:legend', value)
  return api
}

function getFieldHelpDisplay() {
  genericAssociationInitialized.add('fieldHelpDisplay')
  return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
}

function setFieldHelpDisplay(value: string | Ui5CalendarLegendAssociation | null) {
  genericAssociationInitialized.add('fieldHelpDisplay')
  if (value != null && typeof value !== 'string' && typeof value.getId !== 'function')
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  const nextId = typeof value === 'string' ? value : value?.getId() ?? null
  if (nextId === getFieldHelpDisplay())
    return api
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}
function setPrimaryCalendarType(value: Ui5CalendarType | null) {
  const next = validateCalendarEnumProperty('primaryCalendarType', value, ['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'], 'sap.base.i18n.date.CalendarType')
  if (next === primaryCalendarType.value)
    return api
  primaryCalendarType.value = next
  currentMonth.value = startOfCalendarMonth(focusedDate.value)
  pickerAnchorDate.value = startOfCalendarYear(focusedDate.value)
  emit('update:primaryCalendarType', next)
  return api
}
function setSecondaryCalendarType(value: Ui5CalendarType | null) {
  const next = validateCalendarEnumProperty('secondaryCalendarType', value, ['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'], 'sap.base.i18n.date.CalendarType')
  if (next === secondaryCalendarType.value)
    return api
  secondaryCalendarType.value = next
  emit('update:secondaryCalendarType', next)
  return api
}
function indexOfRange<T extends Ui5CalendarDateRange>(ranges: T[], value: Ui5CalendarDateRange) {
  return ranges.findIndex(range => range === value || (
    sameDate(range.startDate, value.startDate)
    && sameDate(range.endDate ?? range.startDate, value.endDate ?? value.startDate)
  ))
}
function navigate(direction: number) {
  if (pickerMode.value === 'monthPicker') {
    pickerAnchorDate.value = addCalendarYears(pickerAnchorDate.value, direction)
    pickerBaseYear.value = pickerAnchorDate.value.getFullYear()
    return
  }
  if (pickerMode.value === 'yearPicker') {
    pickerAnchorDate.value = addCalendarYears(pickerAnchorDate.value, direction * 20)
    pickerBaseYear.value = pickerAnchorDate.value.getFullYear()
    return
  }
  if (pickerMode.value === 'yearRangePicker') {
    pickerAnchorDate.value = addCalendarYears(pickerAnchorDate.value, direction * pickerYearRanges.value.length * 20)
    pickerBaseYear.value = pickerAnchorDate.value.getFullYear()
    return
  }
  currentMonth.value = addCalendarMonths(currentMonth.value, direction * visibleMonthCount.value)
  focusedDate.value = new Date(currentMonth.value)
  fire('startDateChange')
}
function focusPickerItem(value: string) {
  pickerFocusedValue.value = value
  nextTick(() => root.value?.querySelector<HTMLElement>(`[data-picker-value="${value}"]`)?.focus())
}
function openMonthPicker(date = focusedDate.value) {
  if (pickerMode.value === 'monthPicker') {
    pickerMode.value = 'month'
    focusDay(focusedDate.value)
    return
  }
  pickerAnchorDate.value = startOfCalendarYear(date)
  pickerBaseYear.value = date.getFullYear()
  pickerMode.value = 'monthPicker'
  focusPickerItem(pickerMonths.value.find(month => month.focused)?.value ?? '0')
}
function openYearPicker(date = focusedDate.value) {
  pickerAnchorDate.value = startOfCalendarYear(date)
  pickerBaseYear.value = date.getFullYear()
  pickerMode.value = pickerMode.value === 'month' || pickerMode.value === 'monthPicker' ? 'yearPicker' : 'yearRangePicker'
  if (pickerMode.value === 'yearPicker') {
    focusPickerItem(pickerYears.value.find(year => year.focused)?.value ?? pickerYears.value[10]!.value)
  }
  else {
    const range = pickerYearRanges.value.find(item => item.focused)
    focusPickerItem(range?.value ?? pickerYearRanges.value[4]!.value)
  }
}
function selectPickerInterval(startDate: Date, endDate: Date, focusDate = startDate) {
  if (props.intervalSelection && intervalStart.value) {
    const pendingStart = new Date(intervalStart.value)
    const pendingEnd = props.selectionUnit === 'month'
      ? endOfCalendarMonth(pendingStart)
      : (() => {
          const end = addCalendarYears(startOfCalendarYear(pendingStart), 1)
          end.setDate(end.getDate() - 1)
          return end
        })()
    const earlier = startDate < pendingStart
    startDate = earlier ? startDate : pendingStart
    endDate = earlier ? pendingEnd : endDate
    intervalStart.value = null
  }
  else if (props.intervalSelection) {
    intervalStart.value = new Date(startDate)
    setSelectedDateItems([{ startDate, endDate: null }])
    focusedDate.value = focusDate
    currentMonth.value = startOfCalendarMonth(focusDate)
    publishSelection()
    return
  }

  if (minDate.value && startDate < minDate.value)
    startDate = new Date(minDate.value)
  if (maxDate.value && endDate > maxDate.value)
    endDate = new Date(maxDate.value)
  setSelectedDateItems([{ startDate, endDate }])
  focusedDate.value = new Date(focusDate)
  currentMonth.value = startOfCalendarMonth(focusDate)
  publishSelection()
}
function selectPickerMonth(month: number) {
  const targetMonth = pickerMonths.value[month]?.date
  if (!targetMonth || pickerMonths.value[month]?.disabled)
    return
  if (props.selectionUnit === 'month') {
    selectPickerInterval(startOfCalendarMonth(targetMonth), endOfCalendarMonth(targetMonth), targetMonth)
    return
  }
  const dayOffset = dayOffsetInCalendarMonth(focusedDate.value)
  const date = clampToDateBounds(dateAtCalendarMonthOffset(targetMonth, dayOffset))
  currentMonth.value = startOfCalendarMonth(date)
  focusedDate.value = date
  pickerMode.value = 'month'
  fire('startDateChange')
  nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(date)}"]`)?.focus())
}
function selectPickerYear(yearKey: string) {
  const year = pickerYears.value.find(item => item.value === yearKey)
  if (!year || year.disabled)
    return
  if (props.selectionUnit === 'year') {
    const endDate = addCalendarYears(year.date, 1)
    endDate.setDate(endDate.getDate() - 1)
    selectPickerInterval(startOfCalendarYear(year.date), endDate, year.date)
    return
  }
  const targetMonths = calendarMonthsInYear(year.date)
  const currentMonthNumber = calendarParts(focusedDate.value).month
  const targetMonth = targetMonths.find(date => calendarParts(date).month === currentMonthNumber) ?? targetMonths[0]!
  const dayOffset = dayOffsetInCalendarMonth(focusedDate.value)
  const date = clampToDateBounds(dateAtCalendarMonthOffset(targetMonth, dayOffset))
  currentMonth.value = startOfCalendarMonth(date)
  focusedDate.value = date
  pickerMode.value = 'month'
  fire('startDateChange')
  nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(date)}"]`)?.focus())
}
function selectPickerYearRange(startDate: Date) {
  const selectedRange = pickerYearRanges.value.find(range => sameDate(range.startDate, startDate))
  if (selectedRange?.disabled)
    return
  if (props.selectionUnit === 'year' && selectedRange) {
    selectPickerInterval(selectedRange.startDate, selectedRange.endDate, selectedRange.startDate)
    return
  }
  const middleYear = addCalendarYears(startDate, 10)
  const targetMonth = calendarMonthsInYear(middleYear).find(date => calendarParts(date).month === calendarParts(focusedDate.value).month) ?? startOfCalendarYear(middleYear)
  const date = clampToDateBounds(dateAtCalendarMonthOffset(targetMonth, dayOffsetInCalendarMonth(focusedDate.value)))
  pickerAnchorDate.value = date
  pickerBaseYear.value = pickerAnchorDate.value.getFullYear()
  focusedDate.value = date
  pickerMode.value = 'yearPicker'
  focusPickerItem(pickerYears.value.find(year => year.focused)?.value ?? pickerYears.value[10]!.value)
}
function onPickerKeydown(event: KeyboardEvent, index: number, count: number, columns: number, values: string[]) {
  const isYearRangePicker = pickerMode.value === 'yearRangePicker'
  const isRtl = root.value
    ? getComputedStyle(root.value).direction === 'rtl' || root.value.closest<HTMLElement>('[dir]')?.dir.toLowerCase() === 'rtl'
    : false
  const moves: Record<string, number> = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1, ArrowUp: -columns, ArrowDown: columns }
  if (moves[event.key] !== undefined && (isYearRangePicker ? event.altKey : event.altKey || event.metaKey))
    return
  if (event.key === 'Home' || event.key === 'End') {
    if (isYearRangePicker ? event.altKey : event.metaKey || (event.key === 'Home' && event.altKey))
      return
    const firstInRow = Math.floor(index / columns) * columns
    const lastInRow = Math.min(count - 1, firstInRow + columns - 1)
    const next = event.ctrlKey ? (event.key === 'Home' ? 0 : count - 1) : (event.key === 'Home' ? firstInRow : lastInRow)
    event.preventDefault()
    focusPickerItem(values[next]!)
  }
  else if (moves[event.key] !== undefined) {
    event.preventDefault()
    const next = Math.max(0, Math.min(count - 1, index + moves[event.key]!))
    focusPickerItem(values[next]!)
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    ;(event.currentTarget as HTMLElement).click()
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    navigate(event.key === 'PageDown' ? 1 : -1)
    const nextValues = pickerMode.value === 'monthPicker'
      ? pickerMonths.value.map(item => item.value)
      : pickerMode.value === 'yearPicker'
        ? pickerYears.value.map(item => item.value)
        : pickerYearRanges.value.map(item => item.value)
    const nextValue = nextValues[Math.min(index, nextValues.length - 1)]
    if (nextValue)
      focusPickerItem(nextValue)
  }
}
function onCalendarKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    fire('cancel')
    pickerMode.value = 'month'
    focusDay(focusedDate.value)
    return
  }
  if (event.key !== 'F4')
    return
  event.preventDefault()
  if (pickerMode.value === 'month') {
    if (event.shiftKey)
      openYearPicker()
    else
      openMonthPicker()
  }
  else if (event.shiftKey && (pickerMode.value === 'monthPicker' || pickerMode.value === 'yearPicker')) {
    openYearPicker()
  }
}
function onCalendarKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.ctrlKey && !event.altKey && !event.shiftKey && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function onCalendarFocusout(event: FocusEvent) {
  if (!fieldGroupIds.value.length)
    return
  const relatedTarget = event.relatedTarget as HTMLElement | null
  const nextTarget = relatedTarget && typeof relatedTarget.closest === 'function'
    ? relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const nextFieldGroupIds = nextTarget?.dataset.ui5FieldGroupIds?.split(',').filter(Boolean) ?? []
  const leavingFieldGroupIds = fieldGroupIds.value.filter(id => !nextFieldGroupIds.includes(id))
  if (leavingFieldGroupIds.length)
    triggerValidateFieldGroup(leavingFieldGroupIds)
}
function onDayFocus(day: { date: Date, disabled: boolean, otherMonth: boolean }) {
  if (day.disabled) {
    const restore = new Date(focusedDate.value)
    nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(restore)}"]`)?.focus())
    return
  }
  if (day.otherMonth && pointerOtherMonthFocus?.key === dateKey(day.date)) {
    const restoreDate = new Date(pointerOtherMonthFocus.restoreDate)
    nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(restoreDate)}"]`)?.focus())
    return
  }
  focusedDate.value = new Date(day.date)
  if (day.otherMonth) {
    currentMonth.value = startOfCalendarMonth(day.date)
    fire('startDateChange')
  }
}
function focusDay(date: Date, fireDateChange = false) {
  if (isDisabled(date))
    return
  const previousMonthKey = calendarMonthKey(currentMonth.value)
  focusedDate.value = new Date(date)
  if (fireDateChange && previousMonthKey !== calendarMonthKey(date))
    currentMonth.value = startOfCalendarMonth(date)
  else if (date < currentMonth.value)
    currentMonth.value = startOfCalendarMonth(date)
  else if (date >= addCalendarMonths(currentMonth.value, visibleMonthCount.value))
    currentMonth.value = addCalendarMonths(date, -visibleMonthCount.value + 1)
  if (fireDateChange && previousMonthKey !== calendarMonthKey(currentMonth.value))
    fire('startDateChange')
  nextTick(() => root.value?.querySelector<HTMLElement>(`[data-date="${dateKey(date)}"]`)?.focus())
}
function onDayKeydown(event: KeyboardEvent, date: Date) {
  if (pointerOtherMonthFocusTimeout)
    clearTimeout(pointerOtherMonthFocusTimeout)
  pointerOtherMonthFocusTimeout = undefined
  pointerOtherMonthFocus = null
  let next: Date | null = null
  const isRtl = root.value
    ? getComputedStyle(root.value).direction === 'rtl' || root.value.closest<HTMLElement>('[dir]')?.dir.toLowerCase() === 'rtl'
    : false
  const days: Record<string, number> = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1, ArrowUp: -7, ArrowDown: 7 }
  if (event.altKey && (days[event.key] !== undefined || event.key === 'Home' || event.key === 'End'))
    return
  if (event.shiftKey && event.key === 'Enter') {
    event.preventDefault()
    if (!singleSelection.value && !intervalSelection.value)
      toggleConsecutiveDays(date)
    return
  }
  if (event.shiftKey && event.key === ' ') {
    event.preventDefault()
    const weekSelectionAllowed = primaryCalendarName.value === 'gregory'
      && firstDayOfWeek.value === -1
      && ((!singleSelection.value && !intervalSelection.value) || (singleSelection.value && intervalSelection.value))
    if (weekSelectionAllowed) {
      for (const month of visibleMonths.value) {
        const week = month.weeks.find(item => date >= item.startDate && date <= item.endDate)
        if (week) {
          selectWeek(week, month.date, false)
          break
        }
      }
    }
    return
  }
  if (days[event.key] !== undefined) {
    next = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + days[event.key]!)
  }
  else if ((event.ctrlKey || event.metaKey) && (event.key === 'Home' || event.key === 'End')) {
    const monthViews = root.value ? [...root.value.querySelectorAll('.sapUiCalMonthView')] : []
    const monthView = (event.currentTarget as HTMLElement).closest('.sapUiCalMonthView')
    const monthIndex = monthView ? monthViews.indexOf(monthView) : -1
    const month = visibleMonths.value[monthIndex]
    const candidates = month?.days.filter(day => !day.otherMonth && !day.disabled) ?? []
    next = event.key === 'Home' ? candidates[0]?.date ?? null : candidates.at(-1)?.date ?? null
  }
  else if (event.key === 'Home') {
    next = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() - weekStart.value + 7) % 7))
  }
  else if (event.key === 'End') {
    next = localCalendarDate(date.getFullYear(), date.getMonth(), date.getDate() + (6 - (date.getDay() - weekStart.value + 7) % 7))
  }
  else if ((event.key === 'PageUp' || event.key === 'PageDown') && (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey)) {
    const direction = event.key === 'PageDown' ? 1 : -1
    const years = event.ctrlKey || event.metaKey ? 10 : 1
    const targetYear = addCalendarYears(date, direction * years)
    const targetMonth = addCalendarMonths(targetYear, calendarMonthIndex(date))
    next = dateAtCalendarMonthOffset(targetMonth, dayOffsetInCalendarMonth(date))
  }
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    const targetMonth = addCalendarMonths(date, event.key === 'PageDown' ? 1 : -1)
    next = dateAtCalendarMonthOffset(targetMonth, dayOffsetInCalendarMonth(date))
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectDate(date)
    return
  }
  if (next) {
    event.preventDefault()
    if (!isDisabled(next))
      focusDay(next, true)
  }
}

function publishCustomData(values: Ui5CustomData[]) {
  syncCustomData(values)
  for (const item of customDataItems.value)
    item.setParent(api)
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
  if (current && typeof current === 'object') {
    const destroy = (toRaw(current) as { destroy?: () => unknown }).destroy
    destroy?.call(toRaw(current))
  }
  return api
}

function getDependents() {
  genericAggregationInitialized.add('dependents')
  return [...dependents.value]
}

function addDependent(value: unknown) {
  const item = normalizeDependent(value)
  if (dependents.value.includes(item))
    return api
  setManagedChildParent(item, api, 'dependents')
  setDependentsValue([...dependents.value, item])
  return api
}

function insertDependent(value: unknown, index: number) {
  const item = normalizeDependent(value)
  const next = dependents.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setManagedChildParent(item, api, 'dependents')
  setDependentsValue(next)
  return api
}

function normalizeDependent(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : null
  if (!item)
    throw new TypeError(`Dependent for Calendar#${controlId.value} must be an object`)
  return item
}

function indexOfDependent(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return dependents.value.findIndex(dependent => dependent === item)
}

function removeDependent(value: unknown | number) {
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
  for (const dependent of removeAllDependents()) {
    const destroy = (dependent as { destroy?: () => unknown }).destroy
    destroy?.call(dependent)
  }
  return api
}

function setDragDropConfigValue(values: unknown[]) {
  const next = values.map((value) => {
    if (!value || typeof value !== 'object')
      throw new TypeError(`DragDropConfig for Calendar#${controlId.value} must be an object`)
    return toRaw(value)
  })
  for (const config of dragDropConfigs.value)
    setManagedChildParent(config, null, 'dragDropConfig')
  dragDropConfigs.value = [...new Set(next)]
  for (const config of dragDropConfigs.value)
    setManagedChildParent(config, api, 'dragDropConfig')
}

function getDragDropConfig() {
  genericAggregationInitialized.add('dragDropConfig')
  return [...dragDropConfigs.value]
}

function addDragDropConfig(value: unknown) {
  const config = normalizeDependent(value)
  if (dragDropConfigs.value.includes(config))
    return api
  setManagedChildParent(config, api, 'dragDropConfig')
  setDragDropConfigValue([...dragDropConfigs.value, config])
  return api
}

function insertDragDropConfig(value: unknown, index: number) {
  const config = normalizeDependent(value)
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

function removeDragDropConfig(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfigs.value.length)
    return null
  const next = [...dragDropConfigs.value]
  const [removed] = next.splice(index, 1)
  setDragDropConfigValue(next)
  setManagedChildParent(removed, null, 'dragDropConfig')
  return removed ?? null
}

function removeAllDragDropConfig() {
  const removed = [...dragDropConfigs.value]
  setDragDropConfigValue([])
  return removed
}

function destroyDragDropConfig() {
  for (const config of removeAllDragDropConfig()) {
    const destroy = (config as { destroy?: () => unknown }).destroy
    destroy?.call(config)
  }
  return api
}

function getCalendarAggregation(name: string): unknown {
  switch (name) {
    case 'customData': return [...customDataItems.value]
    case 'layoutData': return layoutData.value
    case 'dependents': return [...dependents.value]
    case 'dragDropConfig': return [...dragDropConfigs.value]
    case 'selectedDates': return selectedDates.value
    case 'disabledDates': return disabledDates.value
    case 'specialDates': return specialDates.value
    case 'tooltip': return tooltip.value
    default: return undefined
  }
}

function getAggregation(aggregationName: string, defaultForCreation?: unknown): unknown {
  const metadata = ui5CalendarMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  const current = getCalendarAggregation(aggregationName)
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
  const metadata = ui5CalendarMetadata.getManagedAggregation(aggregationName)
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
    const existingIndex = indexOfAggregation(aggregationName, value)
    if (existingIndex >= 0)
      removeAggregation(aggregationName, existingIndex)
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
    return getCalendarAggregation(aggregationName) == null ? -1 : -2
  const values = getCalendarAggregation(aggregationName)
  return Array.isArray(values) ? values.findIndex(item => toRaw(item) === toRaw(value)) : -1
}

function removeAggregation(aggregationName: string, valueOrIndex: unknown, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  let target = valueOrIndex
  if (typeof target === 'string') {
    const values = getCalendarAggregation(aggregationName)
    const index = Array.isArray(values)
      ? values.findIndex(item => (item as { getId?: () => string } | null)?.getId?.() === target)
      : -1
    if (index < 0)
      return null
    target = index
  }
  return call(`remove${suffix}`, target)
}

function removeAllAggregation(aggregationName: string, _suppressInvalidate = false) {
  const { metadata, suffix, call } = aggregationMethods(aggregationName)
  if (!metadata.multiple)
    throw new Error(`Aggregation '${aggregationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const values = getCalendarAggregation(aggregationName)
  call(`removeAll${suffix}`)
  genericAggregationInitialized.add(aggregationName)
  return Array.isArray(values) ? [...values] : []
}

function destroyAggregation(aggregationName: string, _suppressInvalidate = false) {
  const { metadata } = aggregationMethods(aggregationName)
  const values = getCalendarAggregation(aggregationName)
  const children = (Array.isArray(values) ? values : [values]).filter(value => value != null)
  if (metadata.multiple)
    removeAllAggregation(aggregationName)
  else
    setAggregation(aggregationName, null)
  genericAggregationInitialized.add(aggregationName)
  for (const child of children) {
    const destroy = (child as { destroy?: unknown } | null)?.destroy
    if (typeof destroy === 'function')
      destroy.call(child)
  }
  return api
}

function getCalendarAssociation(name: string): unknown {
  switch (name) {
    case 'ariaLabelledBy': return ariaLabelledBy.value
    case 'legend': return typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
    case 'fieldHelpDisplay': return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
    default: return null
  }
}

function getAssociation(associationName: string, defaultForCreation?: null | string[]) {
  const metadata = ui5CalendarMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  const current = getCalendarAssociation(associationName)
  const empty = current == null || (Array.isArray(current) && current.length === 0)
  if (empty && defaultForCreation !== undefined) {
    genericAssociationInitialized.add(associationName)
    if (associationName === 'ariaLabelledBy')
      ariaLabelledBy.value = defaultForCreation ?? []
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
  const metadata = ui5CalendarMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  const methods = api as unknown as Record<string, unknown>
  const setter = methods[`set${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (associationName === 'ariaLabelledBy') {
    const id = value == null ? [] : [typeof value === 'string' ? value : value.getId()]
    setAriaLabelledBy(id)
    genericAssociationInitialized.add(associationName)
    return api
  }
  if (typeof setter !== 'function') {
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  }
  ;(setter as (id: string | { getId: () => string } | null) => unknown).call(api, value)
  genericAssociationInitialized.add(associationName)
  return api
}

function addAssociation(associationName: string, value: string | { getId: () => string }, _suppressInvalidate = false) {
  const metadata = ui5CalendarMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const methods = api as unknown as Record<string, unknown>
  const adder = methods[`add${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof adder !== 'function') {
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  }
  ;(adder as (id: string) => unknown).call(api, typeof value === 'string' ? value : value.getId())
  genericAssociationInitialized.add(associationName)
  return api
}

function removeAssociation(associationName: string, valueOrIndex: unknown, _suppressInvalidate = false) {
  const metadata = ui5CalendarMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const methods = api as unknown as Record<string, unknown>
  const remover = methods[`remove${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof remover !== 'function') {
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  }
  const value = typeof valueOrIndex === 'object' && valueOrIndex !== null && 'getId' in valueOrIndex
    ? (valueOrIndex as { getId: () => string }).getId()
    : valueOrIndex
  return (remover as (value: unknown) => unknown).call(api, value)
}

function removeAllAssociation(associationName: string, _suppressInvalidate = false) {
  const metadata = ui5CalendarMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Association "${associationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${associationName}' of ${api} used with wrong cardinality (declared as 0..1).`)
  const methods = api as unknown as Record<string, unknown>
  const remover = methods[`removeAll${associationName[0]!.toUpperCase()}${associationName.slice(1)}`]
  if (typeof remover !== 'function')
    throw new Error(`Association "${associationName}" is not supported by ${api}.`)
  return (remover as () => unknown).call(api)
}

function updateAggregation(_aggregationName: string, _reason?: string, _eventInfo?: unknown) {}
function refreshAggregation(_aggregationName: string) {}

function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  interface AggregationOwner {
    getId?: () => string
    getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean, singularName?: string }> }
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
        ? getCalendarAggregation(name)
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

function getControlsByFieldGroupId(ids?: string | string[]) {
  return findAggregatedObjects(true, (value) => {
    const control = value as { checkFieldGroupIds?: (fieldGroupIds?: string | string[]) => boolean }
    return typeof control.checkFieldGroupIds === 'function' && control.checkFieldGroupIds(ids)
  }) as Ui5FieldGroupControlHandle[]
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
function data(data: Record<string, unknown> | null): Ui5CalendarPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5CalendarPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5CalendarPublicApi {
  if (args.length === 0) {
    const result: Record<string, unknown> = {}
    for (const item of customDataItems.value) {
      const key = item.getKey()
      result[String(key)] = item.getValue()
    }
    return result
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      destroyCustomData()
      return api
    }
    if (typeof argument === 'string') {
      const item = customDataItems.value.find(item => item.getKey() === argument)
      return item ? item.getValue() : null
    }
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`data() with one argument expects a string, object or null for Calendar#${controlId.value}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const writeToDom = args.length === 3 ? args[2] : false
    if (typeof writeToDom !== 'boolean')
      throw new TypeError('data() writeToDom argument must be boolean')
    return setData(args[0], args[1], writeToDom)
  }
  throw new TypeError(`data() accepts zero to three arguments for Calendar#${controlId.value}`)
}

function getFocusDomRef() {
  const calendarRoot = root.value
  if (!calendarRoot)
    return null
  if (pickerMode.value === 'month')
    return calendarRoot.querySelector<HTMLElement>(`[data-date="${dateKey(focusedDate.value)}"]`)
  const focusedPickerValue = pickerFocusedValue.value
  if (focusedPickerValue) {
    for (const item of calendarRoot.querySelectorAll<HTMLElement>('[data-picker-value]')) {
      if (item.dataset.pickerValue === focusedPickerValue)
        return item
    }
  }
  return calendarRoot.querySelector<HTMLElement>('[data-picker-value][tabindex="0"]')
}

function focus(options?: Ui5CalendarFocusInfo) {
  getFocusDomRef()?.focus(options)
}

function isFocusable() {
  const focusTarget = getFocusDomRef()
  if (!focusTarget || !focusTarget.isConnected || focusTarget.closest('.sapUiHidden,[hidden]') || focusTarget.getAttribute('aria-disabled') === 'true' || focusTarget.tabIndex < 0)
    return false
  const view = focusTarget.ownerDocument.defaultView
  if (!view)
    return false
  for (let element: HTMLElement | null = focusTarget; element; element = element.parentElement) {
    const style = view.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
      return false
  }
  const intersect = (start: number, end: number, elementStart: number, elementEnd: number) => {
    if (elementStart > end || start > elementEnd)
      return undefined
    return [Math.max(start, elementStart), Math.min(end, elementEnd)] as const
  }
  let current: HTMLElement | null = focusTarget
  let intersectionX: readonly [number, number] | undefined
  let intersectionY: readonly [number, number] | undefined
  while (current && (!intersectionX || !intersectionY)) {
    const rect = current.getBoundingClientRect()
    intersectionX ??= intersect(0, view.innerWidth, rect.left, rect.right)
    intersectionY ??= intersect(0, view.innerHeight, rect.top, rect.bottom)
    current = current.parentElement
  }
  if (!intersectionX || !intersectionY)
    return false
  const elements = focusTarget.ownerDocument.elementsFromPoint?.(
    Math.floor((intersectionX[0] + intersectionX[1]) / 2),
    Math.floor((intersectionY[0] + intersectionY[1]) / 2),
  )
  if (!elements?.length)
    return true
  const focusIndex = elements.findIndex(element => element.contains(focusTarget))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return focusIndex !== -1 && (blockLayerIndex === -1 || focusIndex < blockLayerIndex)
}

function getParent() {
  return vueInstance?.parent?.exposed ?? null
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
  if (model != null && (typeof model !== 'object' && typeof model !== 'function'))
    throw new TypeError('ManagedObject model must be an object, null, or undefined')
  const ownModels = modelContext.getOwnModels()
  if ((model == null && !ownModels.has(key)) || (model != null && model === ownModels.get(key)))
    return api
  modelContext.setModel(model, key)
  fireEvent('modelContextChange', { modelName: key || undefined })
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
  const key = modelNameKey(modelName)
  if (nullBindingContexts.has(key))
    return null
  return ownBindingContexts.get(key) ?? modelContext.getBindingContext(key)
}

function getBindingContextPath(modelName?: string) {
  return getBindingContext(modelName)?.getPath()
}

function normalizeCalendarPropertyBindingInfo(bindingInfo: Ui5BindingInput) {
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
    throw new TypeError('A property binding requires a path or a static value.')
  return info
}

function calendarPropertyAccessors(propertyName: string) {
  const property = ui5CalendarMetadata.getProperty(propertyName)
  const suffix = propertyName[0]?.toUpperCase() + propertyName.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (!property || typeof getter !== 'function' || typeof setter !== 'function')
    throw new Error(`Property "${propertyName}" does not exist in sap.ui.unified.Calendar.`)
  return {
    get: () => (getter as () => unknown).call(api),
    set: (value: unknown) => (setter as (value: unknown) => unknown).call(api, value),
  }
}

function disposePropertyBinding(active: ActiveCalendarPropertyBinding) {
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

function calendarPropertyBindingMode(active: ActiveCalendarPropertyBinding) {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}

function readCalendarModelPath(model: unknown, path: string) {
  if (!model || typeof model !== 'object')
    return undefined
  const valueModel = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (valueModel.getProperty)
    return valueModel.getProperty(path)
  if (valueModel.getObject)
    return valueModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}

function writeCalendarModelPath(model: unknown, path: string, value: unknown) {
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

function bindProperty(propertyName: string, bindingInfo: Ui5BindingInput) {
  const accessors = calendarPropertyAccessors(propertyName)
  const info = normalizeCalendarPropertyBindingInfo(bindingInfo)
  const modelName = modelNameKey(info.model)
  unbindProperty(propertyName, true)
  const active: ActiveCalendarPropertyBinding = {
    propertyName,
    info,
    modelName,
    applying: false,
    onChange: () => {},
  }
  const apply = (value: unknown) => {
    active.applying = true
    try {
      accessors.set(info.formatter ? info.formatter.call(api, value) : value)
    }
    finally {
      active.applying = false
    }
  }
  const syncFromModel = () => {
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath ? readCalendarModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value)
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
      active.resolvedPath = path.startsWith('/') ? path : `${getBindingContext(modelName)?.getPath()?.replace(/\/$/, '') ?? ''}/${path}`
      const bindableModel = model as {
        bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      }
      if (bindableModel.bindProperty) {
        const context = objectBindings.get(modelName)?.nativeBinding?.getBoundContext?.() ?? getBindingContext(modelName)
        const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
        active.nativeBinding = bindableModel.bindProperty(path, context, Object.keys(parameters).length ? parameters : undefined)
        active.nativeBinding?.attachChange?.(active.onChange)
      }
      active.stopModelValueWatch?.()
      if (calendarPropertyBindingMode(active) !== 'OneTime') {
        active.stopModelValueWatch = watch(
          () => active.nativeBinding?.getValue?.() ?? readCalendarModelPath(model, active.resolvedPath!),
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
    if (active.applying || calendarPropertyBindingMode(active) !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    const binding = active.nativeBinding
    if (binding?.setExternalValue)
      void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    else if (binding?.setValue)
      void Promise.resolve(binding.setValue(value)).catch(() => undefined)
    else
      writeCalendarModelPath(modelContext.getModel(modelName), active.resolvedPath, value)
  }, { deep: true, flush: 'sync' })
  propertyBindings.set(propertyName, active)
  return api
}

function unbindProperty(propertyName: string, suppressReset = false) {
  const active = propertyBindings.get(propertyName)
  if (active) {
    disposePropertyBinding(active)
    propertyBindings.delete(propertyName)
    if (!suppressReset) {
      const property = ui5CalendarMetadata.getProperty(propertyName)
      if (property)
        calendarPropertyAccessors(propertyName).set(property.defaultValue)
    }
  }
  return api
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
    case 'selectedDates':
      setSelectedDateItems(items as Ui5CalendarDateRange[])
      break
    case 'disabledDates':
      disabledDates.value = normalizeRanges(items as Ui5CalendarDateRange[])
      break
    case 'specialDates':
      setSpecialDateItems(items as Ui5CalendarDateTypeRange[])
      break
    case 'customData':
      syncCustomData(items as Array<Ui5CustomData | Ui5CustomDataSettings>)
      break
    case 'dependents':
      setDependentsValue(items)
      break
    case 'dragDropConfig':
      setDragDropConfigValue(items)
      break
    default:
      throw new Error(`Aggregation "${aggregationName}" cannot be bound on sap.ui.unified.Calendar.`)
  }
}

function materializeBoundAggregationItem(active: ActiveCalendarAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const id = `${controlId.value}-${active.aggregationName}-${index}`
  if (active.info.factory)
    return active.info.factory.call(api, id, context)
  const template = active.info.template
  const modelObject = context.getObject?.()
  const values = modelObject && typeof modelObject === 'object' ? modelObject as Record<string, unknown> : {}
  if (template && typeof template === 'object') {
    const clone = (template as { clone?: (suffix?: string) => unknown }).clone
    if (clone) {
      const item = clone.call(template, `-${index}`)
      if (item && typeof item === 'object') {
        const settings = item as Record<string, unknown> & { setProperty?: (name: string, value: unknown) => unknown }
        for (const [name, value] of Object.entries(values)) {
          const setter = settings[`set${name[0]?.toUpperCase()}${name.slice(1)}`]
          if (typeof setter === 'function')
            (setter as (value: unknown) => unknown).call(item, value)
          else
            settings[name] = value
        }
      }
      return item
    }
    return { ...(template as Record<string, unknown>), ...values }
  }
  return values
}

function disposeAggregationBinding(active: ActiveCalendarAggregationBinding, destroyItems = true): unknown[] {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const items = active.items
  active.items = []
  if (!destroyItems)
    return []
  return items
}

function bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5CalendarMetadata.getManagedAggregation(aggregationName)
  if (!aggregation)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${aggregationName}" of ${api} is not supported.`)
  const info = normalizeCalendarPropertyBindingInfo(bindingInfo)
  if (template !== undefined)
    info.template = template
  if (!info.path)
    throw new TypeError(`Aggregation binding "${aggregationName}" requires a path.`)
  if (typeof info.factory !== 'function' && (info.template == null || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation "${aggregationName}" of ${api}.`)
  if (!['selectedDates', 'disabledDates', 'specialDates', 'customData', 'dependents', 'dragDropConfig'].includes(aggregationName))
    throw new Error(`Aggregation "${aggregationName}" cannot be bound on sap.ui.unified.Calendar.`)
  unbindAggregation(aggregationName)
  const active: ActiveCalendarAggregationBinding = {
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
    const listModel = model as {
      bindList?: (path: string, context?: unknown, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => CalendarListBinding
    }
    if (!listModel.bindList)
      throw new TypeError(`Model for aggregation "${aggregationName}" does not support list binding.`)
    const context = objectBindings.get(active.modelName)?.nativeBinding?.getBoundContext?.() ?? getBindingContext(active.modelName)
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

function getBinding(propertyName: string) {
  const active = propertyBindings.get(propertyName)
  if (!active)
    return aggregationBindings.get(propertyName)?.nativeBinding
  if (active.nativeBinding)
    return active.nativeBinding
  const accessors = calendarPropertyAccessors(propertyName)
  return {
    getValue: accessors.get,
    setValue: accessors.set,
    getPath: () => active.info.path ?? '',
  }
}

function isBound(propertyName?: string) {
  return propertyName !== undefined && (propertyBindings.has(propertyName) || aggregationBindings.has(propertyName))
}

function normalizeObjectBindingInfo(bindingInfo: Ui5BindingInput): CalendarObjectBindingInfo {
  const info: CalendarObjectBindingInfo = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo, path: bindingInfo.path ?? '' }
  const separator = info.path.indexOf('>')
  if (separator >= 0) {
    if (info.model === undefined)
      info.model = info.path.slice(0, separator)
    info.path = info.path.slice(separator + 1)
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  return info
}

function resolveObjectBindingPath(info: CalendarObjectBindingInfo, parentContext?: Ui5ModelBindingContext) {
  if (info.path.startsWith('/'))
    return info.path
  const parentPath = parentContext?.getPath()
  return parentPath ? `${parentPath.replace(/\/$/, '')}/${info.path}` : undefined
}

function disposeObjectBinding(active: ActiveCalendarObjectBinding, clearContext = true) {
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

function updateObjectBindingContext(active: ActiveCalendarObjectBinding, context: Ui5ModelBindingContext | undefined) {
  const key = active.modelName
  const previousPath = active.context?.getPath()
  const nextPath = context?.getPath()
  active.context = context
  if (context) {
    nullBindingContexts.delete(key)
    ownBindingContexts.set(key, context)
    modelContext.setBindingContext(context, key)
  }
  else if (ownBindingContexts.has(key)) {
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  if (previousPath !== nextPath) {
    fireEvent('modelContextChange', { modelName: key || undefined })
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

function bindObjectToModel(active: ActiveCalendarObjectBinding, model: Ui5ModelInstance | undefined) {
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.staticContext = undefined
  active.resolvedPath = resolveObjectBindingPath(active.info, active.parentContext)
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

function createObjectBindingAdapter(active: ActiveCalendarObjectBinding): Ui5BindingHandle {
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
  const active = {
    info,
    modelName,
    parentContext: modelContext.getBindingContext(modelName),
    onChange: () => {},
  } as ActiveCalendarObjectBinding
  active.adapter = createObjectBindingAdapter(active)
  active.onChange = () => {
    const context = active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.staticContext
    updateObjectBindingContext(active, context)
  }
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), model => bindObjectToModel(active, model), { immediate: true, flush: 'sync' })
  return api
}

function unbindObject(modelName?: string) {
  const key = modelNameKey(modelName)
  const active = objectBindings.get(key)
  if (!active)
    return api
  const previousContext = getBindingContext(key)
  disposeObjectBinding(active)
  objectBindings.delete(key)
  if (previousContext !== getBindingContext(key)) {
    fireEvent('modelContextChange', { modelName: key || undefined })
    for (const binding of propertyBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
    for (const binding of aggregationBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
  }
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

function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelNameKey(modelName)
  if (context != null && (typeof context !== 'object' || typeof context.getPath !== 'function'))
    throw new TypeError('ManagedObject binding context must provide getPath(), null, or undefined')
  const previous = getBindingContext(key)
  const objectBinding = objectBindings.get(key)
  if (objectBinding) {
    disposeObjectBinding(objectBinding)
    objectBindings.delete(key)
  }
  if (context === null) {
    nullBindingContexts.add(key)
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  else if (context === undefined) {
    nullBindingContexts.delete(key)
    ownBindingContexts.delete(key)
    modelContext.setBindingContext(undefined, key)
  }
  else {
    nullBindingContexts.delete(key)
    ownBindingContexts.set(key, context)
    modelContext.setBindingContext(context, key)
  }
  if (previous !== getBindingContext(key)) {
    fireEvent('modelContextChange', { modelName: key || undefined })
    for (const binding of propertyBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
    for (const binding of aggregationBindings.values()) {
      if (binding.modelName === key)
        binding.rebind?.()
    }
  }
  return api
}

function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const context = listener || api
  const registration: CalendarBrowserEventRegistration = {
    eventType,
    handler,
    listener: context,
    proxy: event => handler.call(context, event),
  }
  browserEventRegistrations.push(registration)
  for (const eventName of eventType.trim().split(/\s+/).filter(Boolean))
    root.value?.addEventListener(eventName, registration.proxy)
  return api
}

function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const context = listener || api
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.eventType !== eventType || registration.handler !== handler || registration.listener !== context)
      continue
    for (const eventName of eventType.trim().split(/\s+/).filter(Boolean))
      root.value?.removeEventListener(eventName, registration.proxy)
    browserEventRegistrations.splice(index, 1)
  }
  return api
}

function attachEventDelegate(registration: CalendarEventDelegateRegistration) {
  const element = root.value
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
}

function detachEventDelegate(registration: CalendarEventDelegateRegistration) {
  for (const { type, handler } of registration.nativeListeners)
    root.value?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}

function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration: CalendarEventDelegateRegistration = { delegate, listener: listener || delegate, nativeListeners: [] }
  eventDelegateRegistrations.push(registration)
  attachEventDelegate(registration)
  return api
}

function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachEventDelegate(registration)
    eventDelegateRegistrations.splice(index, 1)
  }
  return api
}

function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}

function isDestroyed() {
  return destroyed.value
}

function destroy(_suppressInvalidate = false) {
  if (destroyed.value)
    return
  destroyed.value = true
  destroyOwnedResources()
  for (const name of modelContext.getOwnModels().keys())
    modelContext.setModel(undefined, name)
  for (const name of nullBindingContexts)
    modelContext.setBindingContext(undefined, name)
  nullBindingContexts.clear()
  ownBindingContexts.clear()
  const domRef = root.value
  if (domRef) {
    if (typeof document !== 'undefined')
      document.createDocumentFragment().appendChild(domRef)
    root.value = null
  }
}

function destroyOwnedResources() {
  if (resourcesDestroyed)
    return
  resourcesDestroyed = true
  if (busyIndicatorDelayTimeout)
    clearTimeout(busyIndicatorDelayTimeout)
  for (const aggregationName of [...aggregationBindings.keys()])
    unbindAggregation(aggregationName)
  destroyLayoutData()
  destroyDependents()
  destroyDragDropConfig()
  for (const active of objectBindings.values())
    disposeObjectBinding(active, false)
  objectBindings.clear()
  for (const active of propertyBindings.values())
    disposePropertyBinding(active)
  propertyBindings.clear()
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null).destroy()
  }
  customDataUnsubscribes.clear()
  for (const unsubscribe of specialDateCustomDataUnsubscribes.values())
    unsubscribe()
  specialDateCustomDataUnsubscribes.clear()
  const selectedDateItems = [...selectedDates.value]
  setSelectedDateItems([])
  selectedDateItems.forEach(item => item.destroy())
  eventProviderHandlers.clear()
  for (const registration of browserEventRegistrations) {
    for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
      root.value?.removeEventListener(eventName, registration.proxy)
  }
  browserEventRegistrations.length = 0
  for (const registration of eventDelegateRegistrations)
    detachEventDelegate(registration)
  eventDelegateRegistrations.length = 0
  unsubscribeLegend?.()
  unsubscribeLegend = undefined
}

function prop(name: string): unknown
function prop(name: string, value: unknown): Ui5CalendarPublicApi
function prop(name: string, value?: unknown): unknown {
  if (!ui5CalendarMetadata.getAllProperties()[name])
    return undefined
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? (getter as () => unknown).call(api) : undefined
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (typeof setter !== 'function')
    return undefined
  void (setter as (value: unknown) => unknown).call(api, value)
  return api
}

function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null || Object.keys(settings).length === 0)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value as Record<string, Ui5ModelInstance | null>))
        setModel(model, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext | null>))
        setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (typeof value === 'object' && value !== null && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value as Record<string, Ui5BindingInput>))
          bindObject({ ...(typeof binding === 'string' ? { path: binding } : binding), model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a string or simple object')
      }
      continue
    }
    if (ui5CalendarMetadata.getAllProperties()[name]) {
      const suffix = name[0]!.toUpperCase() + name.slice(1)
      const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
      if (typeof setter === 'function') {
        (setter as (value: unknown) => unknown).call(api, value)
      }
      continue
    }
    const aggregation = ui5CalendarMetadata.getAllAggregations()[name]
    if (aggregation) {
      const suffix = (aggregation.singularName ?? name)[0]!.toUpperCase() + (aggregation.singularName ?? name).slice(1)
      if (aggregation.multiple) {
        const add = (api as unknown as Record<string, unknown>)[`add${suffix}`]
        const addAll = (entries: unknown[]) => entries.forEach(entry => Array.isArray(entry) ? addAll(entry) : typeof add === 'function' && (add as (item: unknown) => unknown).call(api, entry))
        if (Array.isArray(value))
          addAll(value)
        else if (value != null)
          addAll([value])
      }
      else {
        const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
        if (typeof setter === 'function')
          (setter as (item: unknown) => unknown).call(api, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    const association = ui5CalendarMetadata.getAllAssociations()[name]
    if (association) {
      if (name === 'fieldHelpDisplay') {
        setFieldHelpDisplay(value as string | Ui5CalendarLegendAssociation | null)
      }
      else if (association.multiple) {
        const suffix = (association.singularName ?? name)[0]!.toUpperCase() + (association.singularName ?? name).slice(1)
        const clear = (api as unknown as Record<string, unknown>)[`removeAll${suffix}`]
        const add = (api as unknown as Record<string, unknown>)[`add${suffix}`]
        if (typeof clear === 'function')
          (clear as () => unknown).call(api)
        const values = Array.isArray(value) ? value : value == null ? [] : [value]
        if (typeof add === 'function') {
          for (const entry of values)
            (add as (item: unknown) => unknown).call(api, entry)
        }
      }
      else {
        const suffix = name[0]!.toUpperCase() + name.slice(1)
        const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
        if (typeof setter === 'function')
          (setter as (item: unknown) => unknown).call(api, value)
      }
      continue
    }
    if (ui5CalendarMetadata.getAllEvents()[name]) {
      const handlers = typeof value === 'function' ? [[value]] : Array.isArray(value) && Array.isArray(value[0]) ? value : [value]
      for (const entry of handlers) {
        const args = Array.isArray(entry) ? entry : [entry]
        attachEvent(name, ...(args as Ui5EventAttachArguments))
      }
      continue
    }
    if (!ui5CalendarMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5CalendarMetadata.getName()}'`)
  }
  return api
}

let calendarCloneSequence = 0
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneChildren = options.cloneChildren !== false
  const clonedProps: Record<string, unknown> = { id: `${controlId.value}-${idSuffix || `clone-${++calendarCloneSequence}`}` }
  for (const name of Object.keys(ui5CalendarMetadata.getAllProperties())) {
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      clonedProps[name] = (getter as () => unknown).call(api)
  }
  if (cloneChildren) {
    clonedProps.selectedDates = api.getSelectedDates().map(cloneRange)
    clonedProps.disabledDates = api.getDisabledDates().map(cloneRange)
    clonedProps.specialDates = api.getSpecialDates().map(range => ({ ...cloneRange(range) }))
    clonedProps.customData = getCustomData().map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.layoutData = cloneManagedChild(getLayoutData(), idSuffix)
    clonedProps.dependents = getDependents().map(item => cloneManagedChild(item, idSuffix))
    clonedProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, idSuffix))
    clonedProps.ariaLabelledBy = api.getAriaLabelledBy()
    clonedProps.legend = api.getLegend()
    clonedProps.fieldHelpDisplay = api.getFieldHelpDisplay()
  }
  else {
    clonedProps.selectedDates = []
    clonedProps.disabledDates = []
    clonedProps.specialDates = []
    clonedProps.customData = []
    clonedProps.layoutData = null
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.legend = null
    clonedProps.ariaLabelledBy = []
  }
  return h(vueInstance.type, { ...clonedProps, ...Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings')) })
}

function cloneManagedChild(value: unknown, suffix?: string) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix || `clone-${++calendarCloneSequence}`) : value
}

function getOriginInfo(propertyName?: string) {
  if (!propertyName || !ui5CalendarMetadata.getAllProperties()[propertyName])
    return null
  const value = prop(propertyName)
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== String.prototype)
    return null
  const originInfo = (value as { originInfo?: unknown }).originInfo
  return originInfo && typeof originInfo === 'object' ? originInfo as { source: string, locale: string } : null
}

function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string') {
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  }
  else if (typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function') {
    target = reference.getDomRef()
  }
  else {
    target = reference as Element
  }
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted calendar and an existing DOM target for Element sap.ui.unified.Calendar#${controlId.value}`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the calendar or its descendant for Element sap.ui.unified.Calendar#${controlId.value}`)
  void nextTick(() => {
    const placed = root.value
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

api = {
  getId: () => controlId.value,
  applySettings,
  prop,
  clone,
  getOriginInfo,
  placeAt,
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
  getAssociation: getAssociation as Ui5CalendarPublicApi['getAssociation'],
  setAssociation,
  addAssociation,
  removeAssociation: removeAssociation as Ui5CalendarPublicApi['removeAssociation'],
  removeAllAssociation: removeAllAssociation as Ui5CalendarPublicApi['removeAllAssociation'],
  getParent,
  isDestroyed,
  destroy,
  getModel,
  setModel,
  hasModel,
  getOwnModels,
  getBindingContext,
  getBindingContextPath,
  setBindingContext,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getElementBinding,
  bindProperty,
  unbindProperty,
  getBinding,
  isBound,
  bindAggregation,
  unbindAggregation,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  getIdForLabel: () => controlId.value,
  getInterface: () => api,
  toString: () => `Element ${ui5CalendarMetadata.getName()}#${controlId.value}`,
  getDomRef: () => root.value,
  getFocusDomRef,
  focus,
  isFocusable,
  allowTextSelection: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError('Control.allowTextSelection expects a boolean')
    textSelectionAllowed.value = value
    return api
  },
  getBlocked: () => blocked.value,
  setBlocked: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "blocked" of Element sap.ui.unified.Calendar#${controlId.value}`)
    if (blocked.value === value)
      return api
    blocked.value = value
    emit('update:blocked', blocked.value)
    return api
  },
  getBusy: () => busy.value,
  setBusy: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "busy" of Element sap.ui.unified.Calendar#${controlId.value}`)
    if (busy.value === value)
      return api
    busy.value = value
    emit('update:busy', busy.value)
    return api
  },
  isBusy: () => busy.value,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay: (value) => {
    if (!Number.isInteger(value))
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected int for property "busyIndicatorDelay" of Element sap.ui.unified.Calendar#${controlId.value}`)
    if (busyIndicatorDelay.value === value)
      return api
    busyIndicatorDelay.value = value
    emit('update:busyIndicatorDelay', value)
    return api
  },
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize: (value) => {
    if (value !== 'Auto' && value !== 'Small' && value !== 'Medium' && value !== 'Large' && value !== 'Section')
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.BusyIndicatorSize for property "busyIndicatorSize" of Element sap.ui.unified.Calendar#${controlId.value}`)
    if (busyIndicatorSize.value === value)
      return api
    busyIndicatorSize.value = value
    emit('update:busyIndicatorSize', value)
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
  findAggregatedObjects,
  findElements,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  _removeChild: (child, aggregationName) => {
    if (aggregationName === 'layoutData' && layoutData.value && toRaw(layoutData.value) === toRaw(child))
      setLayoutDataValue(null)
    else if (aggregationName === 'dependents')
      removeDependent(child)
    else if (aggregationName === 'dragDropConfig')
      removeDragDropConfig(child)
    else if (aggregationName === 'customData')
      removeCustomData(child as Ui5CustomData)
    return api
  },
  getMetadata: () => ui5CalendarMetadata,
  isA: name => ui5CalendarMetadata.isA(name),
  getVisible: () => visible.value,
  setVisible: (value) => {
    if (typeof value !== 'boolean')
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "visible" of Element sap.ui.unified.Calendar#${controlId.value}`)
    if (visible.value === value)
      return api
    visible.value = value
    emit('update:visible', visible.value)
    return api
  },
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds: (value) => {
    if (!Array.isArray(value) || value.some(id => typeof id !== 'string'))
      throw new TypeError('sap.ui.core.Control fieldGroupIds must be an array of strings')
    fieldGroupIds.value = [...value]
    emit('update:fieldGroupIds', [...fieldGroupIds.value])
    return api
  },
  getTooltip: () => {
    genericAggregationInitialized.add('tooltip')
    return tooltip.value
  },
  setTooltip: (value) => {
    tooltip.value = value ?? null
    emit('update:tooltip', tooltip.value)
    return api
  },
  getTooltip_AsString: () => getTooltipAsString(tooltip.value),
  getTooltip_Text: () => getTooltipText(tooltip.value),
  destroyTooltip: () => {
    if (tooltip.value && typeof tooltip.value !== 'string')
      tooltip.value.destroy?.()
    tooltip.value = null
    emit('update:tooltip', null)
    return api
  },
  ...styleClassApi,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getStartDate: () => new Date(currentMonth.value),
  getMinDate: () => cloneDateValue(minDateProperty.value),
  setMinDate,
  getMaxDate: () => cloneDateValue(maxDateProperty.value),
  setMaxDate,
  getFirstDayOfWeek: () => firstDayOfWeek.value,
  setFirstDayOfWeek: (value) => {
    if (firstDayOfWeek.value === value)
      return api
    firstDayOfWeek.value = value
    emit('update:firstDayOfWeek', value)
    return api
  },
  getMonths: () => months.value,
  setMonths: (value) => {
    const nextValue = normalizeMonths(value)
    if (months.value === nextValue)
      return api
    months.value = nextValue
    emit('update:months', months.value)
    return api
  },
  getSingleSelection: () => singleSelection.value,
  setSingleSelection: (value) => {
    if (singleSelection.value === value)
      return api
    singleSelection.value = value
    intervalStart.value = getPendingIntervalStart(selectedDates.value)
    emit('update:singleSelection', value)
    return api
  },
  getIntervalSelection: () => intervalSelection.value,
  setIntervalSelection: (value) => {
    if (intervalSelection.value === value)
      return api
    intervalSelection.value = value
    intervalStart.value = getPendingIntervalStart(selectedDates.value)
    emit('update:intervalSelection', value)
    return api
  },
  getShowWeekNumbers: () => showWeekNumbers.value,
  setShowWeekNumbers: (value) => {
    if (showWeekNumbers.value === value)
      return api
    showWeekNumbers.value = value
    emit('update:showWeekNumbers', value)
    return api
  },
  getShowWeekNumbersHeader: () => showWeekNumbersHeader.value,
  setShowWeekNumbersHeader: (value) => {
    if (showWeekNumbersHeader.value === value)
      return api
    showWeekNumbersHeader.value = value
    emit('update:showWeekNumbersHeader', value)
    return api
  },
  getShowCurrentDateButton: () => showCurrentDateButton.value,
  setShowCurrentDateButton: (value) => {
    if (showCurrentDateButton.value === value)
      return api
    showCurrentDateButton.value = value
    emit('update:showCurrentDateButton', value)
    return api
  },
  getNonWorkingDays: () => nonWorkingDaysProperty.value ? [...nonWorkingDaysProperty.value] : null,
  setNonWorkingDays: (value) => {
    const current = nonWorkingDaysProperty.value
    if ((!value && current === null) || (value && current && value.length === current.length && value.every((day, index) => day === current[index])))
      return api
    nonWorkingDaysProperty.value = value ? [...value] : null
    emit('update:nonWorkingDays', value ? [...value] : null)
    return api
  },
  getWidth: () => width.value ?? null,
  setWidth: (value) => {
    if (width.value === value)
      return api
    width.value = value
    emit('update:width', value)
    return api
  },
  getCalendarWeekNumbering: () => calendarWeekNumbering.value,
  setCalendarWeekNumbering: (value) => {
    const validatedValue = validateCalendarEnumProperty('calendarWeekNumbering', value, ['Default', 'ISO_8601', 'MiddleEastern', 'WesternTraditional'], 'sap.base.i18n.date.CalendarWeekNumbering')
    if (calendarWeekNumbering.value === validatedValue)
      return api
    calendarWeekNumbering.value = validatedValue
    emit('update:calendarWeekNumbering', validatedValue)
    return api
  },
  getPrimaryCalendarType: () => primaryCalendarType.value,
  setPrimaryCalendarType,
  getSecondaryCalendarType: () => secondaryCalendarType.value,
  setSecondaryCalendarType,
  getInitialFocusedDate: () => initialFocusedDate.value ? new Date(initialFocusedDate.value) : null,
  setInitialFocusedDate: (value) => {
    const date = value ? asDate(value) : null
    if (value && !date)
      throw new TypeError('sap.ui.unified.Calendar initialFocusedDate must be a valid Date')
    if (initialFocusedDate.value?.getTime() === date?.getTime() || (!initialFocusedDate.value && !date))
      return api
    initialFocusedDate.value = date
    if (date) {
      currentMonth.value = startOfCalendarMonth(date)
      focusedDate.value = date
    }
    emit('update:initialFocusedDate', date ? new Date(date) : null)
    return api
  },
  setAriaLabelledBy,
  getAriaLabelledBy: () => {
    genericAssociationInitialized.add('ariaLabelledBy')
    return [...ariaLabelledBy.value]
  },
  addAriaLabelledBy: (value) => {
    if (value)
      setAriaLabelledBy([...ariaLabelledBy.value, value])
    return api
  },
  removeAriaLabelledBy: (value) => {
    const index = typeof value === 'number' ? value : ariaLabelledBy.value.indexOf(value)
    if (index < 0 || index >= ariaLabelledBy.value.length)
      return null
    const next = [...ariaLabelledBy.value]
    const [removed] = next.splice(index, 1)
    setAriaLabelledBy(next)
    return removed ?? null
  },
  removeAllAriaLabelledBy: () => {
    const removed = [...ariaLabelledBy.value]
    setAriaLabelledBy([])
    return removed
  },
  getLegend: () => {
    genericAssociationInitialized.add('legend')
    return typeof legend.value === 'string' ? legend.value : legend.value?.getId() ?? null
  },
  setLegend,
  getSelectedDates: () => {
    genericAggregationInitialized.add('selectedDates')
    return [...selectedDates.value]
  },
  addSelectedDate: (value) => {
    setSelectedDateItems([...selectedDates.value, value])
    intervalStart.value = getPendingIntervalStart(selectedDates.value)
    publishSelection(0)
    return api
  },
  insertSelectedDate: (value, index) => {
    const normalized = normalizeSelectedDateItems([value])[0]
    if (normalized) {
      const next = [...selectedDates.value]
      next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, normalized)
      setSelectedDateItems(next)
    }
    intervalStart.value = getPendingIntervalStart(selectedDates.value)
    publishSelection(0)
    return api
  },
  indexOfSelectedDate: value => selectedDates.value.findIndex(range => toRaw(range) === toRaw(value)),
  removeSelectedDate: (value) => {
    const index = typeof value === 'number'
      ? value
      : selectedDates.value.findIndex(range => toRaw(range) === toRaw(value))
    const removed = index >= 0 && index < selectedDates.value.length ? selectedDates.value[index]! : null
    if (removed) {
      setSelectedDateItems(selectedDates.value.filter((_, itemIndex) => itemIndex !== index))
      intervalStart.value = getPendingIntervalStart(selectedDates.value)
      publishSelection(0)
    }
    return removed
  },
  removeAllSelectedDates: () => {
    const removed = [...selectedDates.value]
    setSelectedDateItems([])
    intervalStart.value = null
    publishSelection(0)
    return removed
  },
  destroySelectedDates: () => {
    const removed = [...selectedDates.value]
    setSelectedDateItems([])
    removed.forEach(item => item.destroy())
    intervalStart.value = null
    publishSelection(0)
    return api
  },
  getDisabledDates: () => {
    genericAggregationInitialized.add('disabledDates')
    return disabledDates.value.map(range => cloneRange(range))
  },
  addDisabledDate: (range) => {
    disabledDates.value = [...disabledDates.value, ...normalizeRanges([range])]
    return api
  },
  insertDisabledDate: (range, index) => {
    const normalized = normalizeRanges([range])[0]
    if (normalized)
      disabledDates.value.splice(Math.max(0, Math.min(disabledDates.value.length, Math.trunc(index) || 0)), 0, normalized)
    return api
  },
  indexOfDisabledDate: range => indexOfRange(disabledDates.value, range),
  removeDisabledDate: value => removeRange(disabledDates.value, value),
  removeAllDisabledDates: () => {
    const removed = disabledDates.value.map(range => cloneRange(range))
    disabledDates.value = []
    return removed
  },
  destroyDisabledDates: () => {
    disabledDates.value = []
    return api
  },
  getSpecialDates: () => {
    genericAggregationInitialized.add('specialDates')
    return specialDates.value.map(range => cloneRange(range))
  },
  addSpecialDate: (range) => {
    setSpecialDateItems([...specialDates.value, range])
    return api
  },
  insertSpecialDate: (range, index) => {
    const next = [...specialDates.value]
    next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, range)
    setSpecialDateItems(next)
    return api
  },
  indexOfSpecialDate: range => indexOfRange(specialDates.value, range),
  removeSpecialDate: (value) => {
    const next = [...specialDates.value]
    const removed = removeRange(next, value)
    if (removed)
      setSpecialDateItems(next)
    return removed
  },
  removeAllSpecialDates: () => {
    const removed = specialDates.value.map(range => cloneRange(range))
    setSpecialDateItems([])
    return removed
  },
  destroySpecialDates: () => {
    setSpecialDateItems([])
    return api
  },
  displayDate: value => displayCalendarDate(value, false),
  focusDate: value => displayCalendarDate(value, true),
  fireSelect: () => {
    fire('select')
    return api
  },
  fireCancel: () => {
    fire('cancel')
    return api
  },
  fireStartDateChange: () => {
    fire('startDateChange')
    return api
  },
  fireWeekNumberSelect: parameters => !fire('weekNumberSelect', parameters).defaultPrevented,
  fireValidateFieldGroup: parameters => triggerValidateFieldGroup(parameters.fieldGroupIds),
  checkFieldGroupIds: (ids) => {
    const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
    return Array.isArray(expected) ? expected.every(id => fieldGroupIds.value.includes(id)) : fieldGroupIds.value.length > 0
  },
  triggerValidateFieldGroup: ids => triggerValidateFieldGroup(typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids ?? fieldGroupIds.value),
  attachValidateFieldGroup: (...args) => attach('validateFieldGroup', ...args),
  detachValidateFieldGroup: (handler, listener) => detach('validateFieldGroup', handler, listener),
  attachSelect: (...args) => attach('select', ...args),
  detachSelect: (handler, listener) => detach('select', handler, listener),
  attachCancel: (...args) => attach('cancel', ...args),
  detachCancel: (handler, listener) => detach('cancel', handler, listener),
  attachStartDateChange: (...args) => attach('startDateChange', ...args),
  detachStartDateChange: (handler, listener) => detach('startDateChange', handler, listener),
  attachWeekNumberSelect: (...args) => attach('weekNumberSelect', ...args),
  detachWeekNumberSelect: (handler, listener) => detach('weekNumberSelect', handler, listener),
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  attachFormatError: (...args) => attachEvent('formatError', ...args),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: (parameters = {}) => {
    fireEvent('formatError', parameters)
    return api
  },
  attachModelContextChange: (...args) => attachEvent('modelContextChange', ...args),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: (parameters = {}) => {
    fireEvent('modelContextChange', parameters)
    return api
  },
  attachParseError: (...args) => attachEvent('parseError', ...args),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: (parameters = {}) => {
    fireEvent('parseError', parameters)
    return api
  },
  attachValidationError: (...args) => attachEvent('validationError', ...args),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: (parameters = {}) => {
    fireEvent('validationError', parameters)
    return api
  },
  attachValidationSuccess: (...args) => attachEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters = {}) => {
    fireEvent('validationSuccess', parameters)
    return api
  },
}

for (const name of Object.keys(ui5CalendarMetadata.getAllProperties())) {
  const setterName = `set${name[0]!.toUpperCase()}${name.slice(1)}`
  const setters = api as unknown as Record<string, unknown>
  const setter = setters[setterName]
  if (typeof setter === 'function') {
    setters[setterName] = (value: unknown) => (setter as (value: unknown) => unknown).call(api, validateCalendarManagedProperty(name, value))
  }
}

/** sap.f.CalendarInCard: the picker button text (month and year, then the picker range) and its press (day -> month -> year -> year range). */
const inCardNavigationTextId = computed(() => ensureUi5StaticInvisibleText('ui5-f-calendar-navigation', getUi5FioriFMessage('CALENDAR_NAVIGATION')))
function inCardPickerText() {
  return pickerMode.value === 'month' ? `${monthHeaderText.value} ${pickerHeaderYearLabel()}` : pickerHeaderYearLabel()
}
function onInCardPickerPress() {
  if (pickerMode.value === 'month')
    openMonthPicker(visibleMonths.value[0]?.date)
  else if (pickerMode.value === 'monthPicker' || pickerMode.value === 'yearPicker')
    openYearPicker(visibleMonths.value[0]?.date)
}
function goPrevious() {
  navigate(-1)
}
function goNext() {
  navigate(1)
}
function goToToday() {
  const today = new Date()
  const target = maxDate.value && today > maxDate.value
    ? maxDate.value
    : minDate.value && today < minDate.value
      ? minDate.value
      : today
  pickerMode.value = 'month'
  currentMonth.value = startOfCalendarMonth(target)
  focusDay(target)
}
withUi5ManagedObjectFallbacks(api, ui5CalendarMetadata, { instance: getCurrentInstance() })
defineExpose(api)
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => notifyEventDelegates('onAfterRendering'))
setSelectedDateItems(selectedDates.value)
setSpecialDateItems(props.specialDates)
for (const item of customDataItems.value)
  item.setParent(api)
setManagedChildParent(layoutData.value, api)
for (const dependent of dependents.value)
  setManagedChildParent(dependent, api, 'dependents')
for (const config of dragDropConfigs.value)
  setManagedChildParent(config, api, 'dragDropConfig')
onBeforeUnmount(() => {
  calendarResizeObserver?.disconnect()
  calendarResizeObserver = null
  removeIntervalDragListeners()
  if (suppressedIntervalClickTimeout)
    clearTimeout(suppressedIntervalClickTimeout)
  suppressedIntervalClickTimeout = undefined
  suppressedIntervalClickDate = null
  if (typeof window !== 'undefined') {
    window.visualViewport?.removeEventListener('resize', setHighZoomActive)
    window.removeEventListener('resize', setHighZoomActive)
  }
  destroyed.value = true
  destroyOwnedResources()
})
onMounted(() => {
  setHighZoomActive()
  if (root.value && typeof ResizeObserver !== 'undefined') {
    calendarResizeObserver = new ResizeObserver(updateCalendarWidth)
    calendarResizeObserver.observe(root.value)
  }
  window.visualViewport?.addEventListener('resize', setHighZoomActive)
  window.addEventListener('resize', setHighZoomActive)
})
</script>

<template>
  <div
    :id="controlId"
    ref="root"
    v-bind="rootAttributes"
    class="sapUiCal ui5-vue-calendar"
    :class="[{ sapUiCalWidth: widthClass, sapUiCalMulti: visibleMonthCount > 1, sapUiCalTwoMonthsTwoColumns: twoMonthColumns, sapUiCalSecType: Boolean(effectiveSecondaryCalendarType), sapUiCalHighZoom: highZoomActive, sapUiHidden: !visible }, styleClasses]"
    :style="[widthStyle, visibleMonthCount > 1 ? { '--ui5-calendar-columns': monthColumns } : undefined]"
    :title="tooltipTitle"
    :aria-busy="busyIndicatorVisible || undefined"
    :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined"
    :role="_inCard ? undefined : 'group'"
    :aria-roledescription="_inCard ? undefined : calendarRoleDescription()"
    :aria-labelledby="labelledBy"
    @pointerdown="onCalendarPointerDown"
    @mousedown.capture="onCalendarMouseDown"
    @keydown="onCalendarKeydown"
    @keyup="onCalendarKeyup"
    @selectstart="onSelectStart"
    @focusout="onCalendarFocusout"
  >
    <span :id="`${controlId}-rangeStartDescription`" class="sapUiInvisibleText">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_START_DATE') }}</span>
    <span :id="`${controlId}-rangeEndDescription`" class="sapUiInvisibleText">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_END_DATE') }}</span>
    <span :id="`${controlId}-monthPickerHint`" class="sapUiInvisibleText">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_MONTH_PICKER_OPEN_HINT') }}</span>
    <span :id="`${controlId}-yearPickerHint`" class="sapUiInvisibleText">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_YEAR_PICKER_OPEN_HINT') }}</span>
    <span :id="`${controlId}-yearRangePickerHint`" class="sapUiInvisibleText">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_YEAR_RANGE_PICKER_OPEN_HINT') }}</span>
    <span :id="`${controlId}-calendarWeekDescription`" class="sapUiInvisibleText">{{ weekHeaderAccessibleLabel() }}</span>
    <template v-if="highZoomActive">
      <Ui5DateRangeSelection
        v-if="intervalSelection"
        :id="`${controlId}-highZoomPicker`"
        single-field
        :model-value="highZoomRangeValue"
        :locale="locale"
        display-format="dd.MM.yyyy"
        :min-date="minDate ?? undefined"
        :max-date="maxDate ?? undefined"
        :enabled="!busyIndicatorVisible && !blocked"
        width="100%"
        @update:model-value="onHighZoomRangeValue"
      />
      <Ui5DatePicker
        v-else
        :id="`${controlId}-highZoomPicker`"
        class="sapMInputBaseNoWidth"
        :date-value="highZoomDateValue"
        :locale="locale"
        display-format="dd.MM.yyyy"
        :min-date="minDate ?? undefined"
        :max-date="maxDate ?? undefined"
        :enabled="!busyIndicatorVisible && !blocked"
        width="100%"
        @update:date-value="onHighZoomDateValue"
      />
    </template>
    <template v-else>
      <div v-if="!_inCard" class="sapUiCalHead" :class="{ sapUiCalHeaderWithTodayButton: showCurrentDateButton }" :inert="busyIndicatorVisible || blocked">
        <button class="sapUiCalHeadPrev" type="button" :aria-label="previousNavigationLabel()" @click="goPrevious">
          <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-left'].content" style="font-family: 'SAP-icons'" aria-hidden="true" />
        </button>
        <template v-if="twoMonthColumns">
          <div class="sapUiCalHeadContent sapUiCalHeadAlignCenter">
            <button v-if="pickerMode === 'month'" class="sapUiCalHeadB sapUiCalHeadB1" type="button" :aria-label="visibleMonths[0] ? monthHeaderAriaLabel(monthName(visibleMonths[0].date)) : ''" :title="visibleMonths[0] ? monthHeaderTooltip(monthName(visibleMonths[0].date)) : undefined" :aria-expanded="isPickerExpanded('monthPicker')" aria-live="polite" @click="openMonthPicker(visibleMonths[0]?.date)">
              <span class="sapUiCalHeadBText">{{ visibleMonths[0] ? monthName(visibleMonths[0].date) : '' }}</span>
              <span v-if="visibleMonths[0] && effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ monthName(visibleMonths[0].date, effectiveSecondaryCalendarType, 'short') }}</span>
            </button>
            <button v-if="pickerMode !== 'yearRangePicker'" class="sapUiCalHeadB sapUiCalHeadB2" type="button" :aria-label="yearHeaderAriaLabel(visibleMonths[0]?.date ?? focusedDate)" :title="yearHeaderTooltip(visibleMonths[0]?.date ?? focusedDate)" :aria-expanded="isPickerExpanded('yearPicker', 'yearRangePicker')" @click="openYearPicker(visibleMonths[0]?.date)">
              <span class="sapUiCalHeadBText">{{ pickerHeaderYearLabel() }}</span>
              <span v-if="effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ pickerHeaderSecondaryYearLabel() }}</span>
            </button>
          </div>
          <div class="sapUiCalHeadContent sapUiCalHeadAlignEnd">
            <button v-if="pickerMode === 'month'" class="sapUiCalHeadB sapUiCalHeadB3" type="button" :aria-label="visibleMonths[1] ? monthHeaderAriaLabel(monthName(visibleMonths[1].date)) : ''" :title="visibleMonths[1] ? monthHeaderTooltip(monthName(visibleMonths[1].date)) : undefined" :aria-expanded="isPickerExpanded('monthPicker')" @click="openMonthPicker(visibleMonths[1]?.date)">
              <span class="sapUiCalHeadBText">{{ visibleMonths[1] ? monthName(visibleMonths[1].date) : '' }}</span>
              <span v-if="visibleMonths[1] && effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ monthName(visibleMonths[1].date, effectiveSecondaryCalendarType, 'short') }}</span>
            </button>
            <button v-if="pickerMode !== 'yearRangePicker'" class="sapUiCalHeadB sapUiCalHeadB4" type="button" :aria-label="visibleMonths[1] ? yearHeaderAriaLabel(visibleMonths[1].date) : ''" :title="visibleMonths[1] ? yearHeaderTooltip(visibleMonths[1].date) : undefined" :aria-expanded="isPickerExpanded('yearPicker', 'yearRangePicker')" @click="openYearPicker(visibleMonths[1]?.date)">
              <span class="sapUiCalHeadBText">{{ visibleMonths[1] ? yearName(visibleMonths[1].date) : '' }}</span>
              <span v-if="effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ yearName(visibleMonths[1]?.date ?? currentMonth, effectiveSecondaryCalendarType) }}</span>
            </button>
          </div>
        </template>
        <div v-else class="sapUiCalHeadContent">
          <button v-if="pickerMode === 'month'" class="sapUiCalHeadB sapUiCalHeadB1" type="button" :aria-label="monthHeaderAriaLabel(monthHeaderText)" :title="monthHeaderTooltip(monthHeaderText)" :aria-expanded="isPickerExpanded('monthPicker')" aria-live="polite" @click="openMonthPicker(visibleMonths[0]?.date)">
            <span class="sapUiCalHeadBText">{{ monthHeaderText }}</span>
            <span v-if="visibleMonths[0] && effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ visibleMonthCount > 2 && visibleMonths.at(-1) ? monthRangeName(visibleMonths[0].date, visibleMonths.at(-1)!.date, effectiveSecondaryCalendarType, 'short') : monthName(visibleMonths[0].date, effectiveSecondaryCalendarType, 'short') }}</span>
          </button>
          <button v-if="pickerMode !== 'yearRangePicker'" class="sapUiCalHeadB sapUiCalHeadB2" type="button" :aria-label="yearHeaderAriaLabel(visibleMonths[0]?.date ?? focusedDate)" :title="yearHeaderTooltip(visibleMonths[0]?.date ?? focusedDate)" :aria-expanded="isPickerExpanded('yearPicker', 'yearRangePicker')" @click="openYearPicker(visibleMonths[0]?.date)">
            <span class="sapUiCalHeadBText">{{ pickerHeaderYearLabel() }}</span>
            <span v-if="effectiveSecondaryCalendarType" class="sapUiCalHeadBAddText">{{ pickerHeaderSecondaryYearLabel() }}</span>
          </button>
        </div>
        <button v-if="showCurrentDateButton" class="sapUiCalHeadToday sapUiCalHeadB" type="button" :title="currentDateLabel()" :aria-label="currentDateLabel()" @click="goToToday">
          <span class="sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry.appointment.content" style="font-family: 'SAP-icons'" aria-hidden="true" />
        </button>
        <button class="sapUiCalHeadNext" type="button" :aria-label="nextNavigationLabel()" @click="goNext">
          <span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="sapIconRegistry['slim-arrow-right'].content" style="font-family: 'SAP-icons'" aria-hidden="true" />
        </button>
      </div>
      <Ui5Toolbar v-else :id="`${controlId}--Head`" :aria-labelled-by="[inCardNavigationTextId]" :inert="busyIndicatorVisible || blocked">
        <Ui5Button type="Transparent" icon="sap-icon://slim-arrow-left" :tooltip="getUi5FioriFMessage('CALENDAR_BTN_PREV')" @press="goPrevious" />
        <Ui5Button type="Transparent" :text="getUi5FioriFMessage('CALENDAR_TODAY')" @press="goToToday" />
        <Ui5Button type="Transparent" icon="sap-icon://slim-arrow-right" :tooltip="getUi5FioriFMessage('CALENDAR_BTN_NEXT')" @press="goNext" />
        <Ui5Button type="Transparent" :text="inCardPickerText()" @press="onInCardPickerPress" />
      </Ui5Toolbar>
      <div class="sapUiCalContent" :inert="busyIndicatorVisible || blocked">
        <template v-if="pickerMode === 'month'">
          <div v-for="(month, monthIndex) in visibleMonths" :id="`${controlId}--Month${monthIndex}`" :key="month.key" class="sapUiCalMonthView" :class="{ sapUiCalNoWeekNum: !showWeekNumbers || usesIslamicCalendar, sapUiCalMonthSecType: effectiveSecondaryCalendarType }" role="grid" :aria-label="month.label" :aria-describedby="`${controlId}-monthPickerHint ${controlId}-yearPickerHint`" :aria-multiselectable="!singleSelection || intervalSelection ? 'true' : undefined">
            <div v-if="visibleMonthCount > 2" class="sapUiCalHeadText">
              {{ monthName(month.date) }}
            </div>
            <div role="row" style="overflow: hidden">
              <div v-if="showWeekNumbers && !usesIslamicCalendar" class="sapUiCalWH sapUiCalDummy" role="columnheader" :title="weekHeaderAccessibleLabel()" :aria-label="weekHeaderAccessibleLabel()" :style="{ visibility: showWeekNumbersHeader ? 'visible' : 'hidden' }">
                <span v-if="showWeekNumbersHeader" aria-hidden="true">{{ weekHeaderLabel() }}</span>
                <span v-else class="sapUiPseudoInvisibleText">{{ weekHeaderAccessibleLabel() }}</span>
              </div>
              <div v-for="(weekday, index) in weekdayLabels" :id="`${controlId}--Month${monthIndex}-WH${(weekStart + index) % 7}`" :key="`${weekday}-${index}`" class="sapUiCalWH" :class="{ sapUiCalFirstWDay: index === 0 }" role="columnheader">
                <span aria-hidden="true">{{ weekday }}</span>
                <span class="sapUiPseudoInvisibleText">{{ weekdayWideLabels[index] }}</span>
              </div>
            </div>
            <div v-for="(week, weekIndex) in month.weeks" :key="weekIndex" role="row">
              <div v-if="showWeekNumbers && !usesIslamicCalendar" :id="`${controlId}--Month${monthIndex}-WNum-${week.number}`" class="sapUiCalWeekNum" role="rowheader" :aria-labelledby="`${controlId}-calendarWeekDescription ${controlId}--Month${monthIndex}-WNum-${week.number}`" @click="selectWeek(week, month.date)">
                {{ week.number }}
              </div>
              <div
                v-for="day in month.days.slice(weekIndex * 7, weekIndex * 7 + 7)"
                :id="`${controlId}--Month${monthIndex}-${sapDayKey(day.date)}`"
                :key="day.key"
                class="sapUiCalItem"
                :class="{
                  [`sapUiCalWDay${day.date.getDay()}`]: true,
                  sapUiCalFirstWDay: day.date.getDay() === weekStart,
                  sapUiCalItemSel: day.selected,
                  sapUiCalItemNow: day.today,
                  sapUiCalItemOtherMonth: day.otherMonth,
                  sapUiCalItemDsbl: day.disabled,
                  sapUiCalItemWeekEnd: day.nonWorking,
                  sapUiCalItemSelStart: day.rangeStart,
                  sapUiCalItemSelEnd: day.rangeEnd,
                  sapUiCalItemSelBetween: day.rangeBetween,
                  [`sapUiCalItem${day.specialTypeClass}`]: Boolean(day.specialTypeClass),
                }"
                :data-date="day.key"
                :data-sap-day="sapDayKey(day.date)"
                v-bind="day.customDataAttributes"
                :aria-label="dayAriaLabel(day)"
                :aria-describedby="dayAriaDescribedBy(day)"
                :title="dayTooltip(day) || undefined"
                :aria-selected="day.selected"
                :aria-current="day.today ? 'date' : undefined"
                :aria-disabled="day.disabled || day.otherMonth || undefined"
                :aria-haspopup="day.ariaHasPopup"
                :tabindex="day.focused ? 0 : -1"
                role="gridcell"
                @focus="onDayFocus(day)"
                @keydown="onDayKeydown($event, day.date)"
                @click="onDayClick($event, day.date)"
              >
                <span v-if="day.hasSpecialDateMarker" class="sapUiCalSpecialDate" :style="day.specialColor ? { backgroundColor: day.specialColor } : undefined" />
                <span class="sapUiCalItemText" :class="{ sapUiCalItemTextCustomColor: day.specialHasCustomColor }">{{ day.day }}</span>
                <span v-if="day.secondaryDay" class="sapUiCalItemSecText" aria-hidden="true">{{ day.secondaryDay }}</span>
              </div>
            </div>
          </div>
        </template>
        <div v-else-if="pickerMode === 'monthPicker'" class="sapUiCalMonthPicker" :class="{ sapUiCalMonthSecType: effectiveSecondaryCalendarType }" role="grid" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'MONTH_PICKER')" aria-readonly="true" :aria-describedby="`${controlId}-yearPickerHint`">
          <div v-for="row in Math.ceil(pickerMonths.length / pickerMonthColumns)" :key="row" role="row">
            <div
              v-for="(month, column) in pickerMonths.slice((row - 1) * pickerMonthColumns, row * pickerMonthColumns)"
              :key="month.value"
              class="sapUiCalItem"
              :class="{ sapUiCalItemSel: month.selected, sapUiCalItemDsbl: month.disabled || pickerBaseYear < 1 || pickerBaseYear > 9999 }"
              :data-picker-value="month.value"
              :aria-label="month.ariaLabel"
              :aria-selected="month.selected"
              :aria-disabled="month.disabled || pickerBaseYear < 1 || pickerBaseYear > 9999 || undefined"
              :tabindex="month.focused || pickerFocusedValue === month.value ? 0 : -1"
              role="gridcell"
              :style="{ width: `${100 / pickerMonthColumns}%` }"
              @keydown="onPickerKeydown($event, (row - 1) * pickerMonthColumns + column, pickerMonths.length, pickerMonthColumns, pickerMonths.map(item => item.value))"
              @click="selectPickerMonth(Number(month.value))"
            >
              {{ month.label }}
              <span v-if="month.secondaryLabel" class="sapUiCalItemSecText">{{ month.secondaryLabel }}</span>
            </div>
          </div>
        </div>
        <div v-else-if="pickerMode === 'yearPicker'" class="sapUiCalYearPicker" role="grid" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'YEAR_PICKER')" aria-readonly="true" :aria-describedby="`${controlId}-yearRangePickerHint`">
          <div v-for="row in 5" :key="row" role="row">
            <div
              v-for="(year, column) in pickerYears.slice((row - 1) * 4, row * 4)"
              :key="year.value"
              class="sapUiCalItem"
              :class="{ sapUiCalItemSel: year.selected, sapUiCalItemDsbl: year.disabled || year.date.getFullYear() < 1 || year.date.getFullYear() > 9999 }"
              :data-picker-value="year.value"
              :aria-label="year.label"
              :aria-selected="year.selected"
              :aria-disabled="year.disabled || year.date.getFullYear() < 1 || year.date.getFullYear() > 9999 || undefined"
              :tabindex="year.focused || pickerFocusedValue === year.value ? 0 : -1"
              role="gridcell"
              style="width: 25%"
              @keydown="onPickerKeydown($event, (row - 1) * 4 + column, 20, 4, pickerYears.map(item => item.value))"
              @click="selectPickerYear(year.value)"
            >
              {{ year.label }}
            </div>
          </div>
        </div>
        <div v-else class="sapUiCalYearPicker" role="grid" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'YEAR_RANGE_PICKER')" aria-readonly="true">
          <div v-for="row in 4" :key="row" role="row">
            <div
              v-for="(range, column) in pickerYearRanges.slice((row - 1) * 2, row * 2)"
              :key="range.value"
              class="sapUiCalItem"
              :class="{ sapUiCalItemSel: range.selected, sapUiCalItemDsbl: range.disabled || range.startDate.getFullYear() < 1 || range.endDate.getFullYear() > 9999 }"
              :data-picker-value="range.value"
              :aria-label="range.label"
              :aria-selected="range.selected"
              :aria-disabled="range.disabled || range.startDate.getFullYear() < 1 || range.endDate.getFullYear() > 9999 || undefined"
              :tabindex="range.focused || pickerFocusedValue === range.value ? 0 : -1"
              role="gridcell"
              style="width: 50%"
              @keydown="onPickerKeydown($event, (row - 1) * 2 + column, 8, 2, pickerYearRanges.map(item => item.value))"
              @click="selectPickerYearRange(range.startDate)"
            >
              {{ range.label }}
            </div>
          </div>
        </div>
      </div>
    </template>
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      :id="`${controlId}-busyIndicator`"
      class="sapUiBlockLayer"
      :size="busyIndicatorSize"
      :label="busyLabel"
      :value-text="busyValueText"
    />
    <div
      v-else-if="blocked"
      :id="`${controlId}-blockedLayer`"
      class="sapUiBlockLayer sapUiBlockLayerOnly"
      tabindex="0"
    />
  </div>
</template>

<style scoped>
.ui5-vue-calendar :deep(.sapUiCalMonthView) {
  width: 100%;
}

.ui5-vue-calendar.sapUiCal.sapUiCalMulti :deep(.sapUiCalContent) {
  display: grid;
  grid-template-columns: repeat(var(--ui5-calendar-columns), minmax(0, 1fr));
  align-content: start;
  align-items: start;
  height: auto;
  min-height: 0;
  overflow: visible;
}

.ui5-vue-calendar.sapUiCalMulti :deep(.sapUiCalMonthView) {
  width: 100%;
  min-width: 0;
}

.ui5-vue-calendar.sapUiCalMulti :deep(.sapUiCalItemOtherMonth) {
  opacity: 0;
}

:where(.ui5-vue-calendar.sapUiCal) {
  box-sizing: border-box;
  padding: 1rem 0.5rem 0;
  overflow: hidden;
  background: var(--sapList_Background, #fff);
  color: var(--sapTextColor, #1d2d3e);
  font-family: var(--sapFontFamily, '72', Arial, sans-serif);
  font-size: 1rem;
}

:where(.sapUiSizeCozy .ui5-vue-calendar.sapUiCal) {
  padding-top: 0.5rem;
}

:where(.ui5-vue-calendar.sapUiCalWidth) {
  width: var(--ui5-calendar-width, 20rem);
  min-width: 0;
}

.ui5-vue-calendar.sapUiCal :deep(.sapUiCalContent) {
  position: relative;
  box-sizing: border-box;
  height: 20.25rem;
  min-height: 20.25rem;
  overflow: hidden;
  text-align: center;
}

.ui5-vue-calendar :deep(.sapUiCalMonthView > [role='row']) {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.ui5-vue-calendar :deep(.sapUiCalMonthView.sapUiCalNoWeekNum > [role='row']) {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.ui5-vue-calendar :deep(.sapUiCalMonthView .sapUiCalWH),
.ui5-vue-calendar :deep(.sapUiCalMonthView .sapUiCalItem),
.ui5-vue-calendar :deep(.sapUiCalMonthView .sapUiCalWeekNum) {
  width: 100%;
}

.ui5-vue-calendar :deep(.sapUiCalMonthView:not(.sapUiCalNoWeekNum) > [role='row']) {
  grid-template-columns: repeat(8, minmax(0, 1fr));
}

.ui5-vue-calendar :deep(.sapUiCalMonthView .sapUiCalItemTextCustomColor) {
  z-index: 1;
}

.sapUiSizeCompact .ui5-vue-calendar.sapUiCal :deep(.sapUiCalContent) {
  height: 14.5rem;
  min-height: 14.5rem;
}

.sapUiSizeCompact .ui5-vue-calendar.sapUiCal.sapUiCalMulti :deep(.sapUiCalContent) {
  height: auto;
  min-height: 0;
}

.sapUiSizeCompact .ui5-vue-calendar.sapUiCal :deep(.sapUiCalContent > .sapUiCalMonthPicker),
.sapUiSizeCompact .ui5-vue-calendar.sapUiCal :deep(.sapUiCalContent > .sapUiCalYearPicker),
.sapUiSizeCompact .ui5-vue-calendar.sapUiCal :deep(.sapUiCalMonthPicker > [role='row']),
.sapUiSizeCompact .ui5-vue-calendar.sapUiCal :deep(.sapUiCalYearPicker > [role='row']) {
  gap: 0.25rem;
}

:where(.sapUiSizeCompact .ui5-vue-calendar.sapUiCal) {
  padding: 0.5rem 0.25rem 0;
}

.sapUiSizeCompact .ui5-vue-calendar.sapUiCal.sapUiCalSecType :deep(.sapUiCalContent) {
  height: 16rem;
  min-height: 16rem;
}

.sapUiSizeCompact .ui5-vue-calendar.sapUiCal.sapUiCalSecType :deep(.sapUiCalMonthView .sapUiCalItem),
.sapUiSizeCompact .ui5-vue-calendar.sapUiCal.sapUiCalSecType :deep(.sapUiCalMonthView .sapUiCalWeekNum) {
  min-width: 2.125rem;
  height: 2.25rem;
}

:where(.sapUiSizeCompact .ui5-vue-calendar.sapUiCalHighZoom) {
  padding-top: 0.5rem;
}

.ui5-vue-calendar.sapUiCalHighZoom :deep(.sapMInputBaseIconContainer) {
  display: none;
}

.ui5-vue-calendar.sapUiCalHighZoom :deep(.sapMInputBaseContentWrapper) {
  width: 100%;
}
</style>
