<script setup lang="ts">
import type { Ui5ColumnImportance, Ui5ColumnPublicApi } from '@ui5-vue/components/ui5Column'
import type { Ui5ResponsiveTableColumn, Ui5ResponsiveTableColumnSource, Ui5ResponsiveTableHeaderLevel, Ui5ResponsiveTablePublicApi, Ui5ResponsiveTableRow, Ui5ResponsiveTableSeparators } from '@ui5-vue/components/ui5ResponsiveTable'
import type { CSSProperties } from 'vue'
import { getUi5ColumnBaseFontSize, getUi5ColumnMinScreenWidth, getUi5TableContextualWidth } from '@ui5-vue/components/ui5ColumnResponsive'
import { isUi5CssSize } from '@ui5-vue/components/ui5CssSize'
import { useUi5GridTableMessages } from '@ui5-vue/components/ui5GridTableMessages'
import { getUi5SapMMessage } from '@ui5-vue/components/ui5ObjectStatusLocale'
import { resolveUi5ResponsiveTableColumn, ui5ResponsiveTableGroupHeaderContextKey } from '@ui5-vue/components/ui5ResponsiveTable'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { productsSampleMessages } from './responsiveTableProductsSampleMessages'

interface Product {
  ProductId: string
  Name: string
  SupplierName: string
  Width: number
  Depth: number
  Height: number
  DimUnit: string
  WeightMeasure: number
  WeightUnit: string
  Price: number
  CurrencyCode: string
}

type ColumnKey = 'Product' | 'Supplier' | 'Dimensions' | 'Weight' | 'Price'
type TableBackgroundDesign = 'Solid' | 'Translucent' | 'Transparent'
type PopinLayout = 'Block' | 'GridLarge' | 'GridSmall'
type StickyOption = 'ColumnHeaders' | 'HeaderToolbar' | 'InfoToolbar'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  items?: Product[]
  rows?: Ui5ResponsiveTableRow[]
  columns?: Ui5ResponsiveTableColumnSource[]
  inset?: boolean
  width?: string
  headerText?: string | null
  footerText?: string | null
  showNoData?: boolean
  noDataText?: string | null
  showSeparators?: Ui5ResponsiveTableSeparators
  headerLevel?: Ui5ResponsiveTableHeaderLevel
  rowKey?: string
  contextualWidth?: string | number
  ariaLabelledBy?: string[]
  hiddenInPopin?: Ui5ColumnImportance[]
  fixedLayout?: boolean | 'Strict'
  popinLayout?: PopinLayout
  backgroundDesign?: TableBackgroundDesign
  alternateRowColors?: boolean
  showOverlay?: boolean
  autoPopinMode?: boolean
}>(), {
  items: () => [],
  columns: () => [],
  inset: false,
  width: '100%',
  headerText: null,
  footerText: null,
  showNoData: true,
  noDataText: null,
  showSeparators: 'All',
  headerLevel: 'Auto',
  rowKey: 'id',
  contextualWidth: 'Inherit',
  ariaLabelledBy: () => [],
  hiddenInPopin: () => [],
  fixedLayout: true,
  popinLayout: 'Block',
  backgroundDesign: 'Translucent',
  alternateRowColors: false,
  showOverlay: false,
  autoPopinMode: false,
})
const emit = defineEmits<{
  'popinChanged': [event: { hasPopin: boolean, visibleInPopin: Ui5ResponsiveTableColumn[], hiddenInPopin: Ui5ResponsiveTableColumn[] }]
  'update:inset': [value: boolean]
  'update:width': [value: string]
  'update:headerText': [value: string]
  'update:footerText': [value: string]
  'update:showNoData': [value: boolean]
  'update:noDataText': [value: string]
  'update:showSeparators': [value: Ui5ResponsiveTableSeparators]
  'update:headerLevel': [value: Ui5ResponsiveTableHeaderLevel]
  'update:showOverlay': [value: boolean]
  'update:contextualWidth': [value: string | number]
  'update:autoPopinMode': [value: boolean]
}>()
const localeLanguage = useUi5LocaleLanguage()
const gridTableMessages = useUi5GridTableMessages()
const tableInstanceId = getCurrentInstance()?.uid ?? 0
const columnFocusAnnouncementId = `ui5-responsive-table-${tableInstanceId}-column-focus`
const overlayInvalidTextId = `ui5-responsive-table-${tableInstanceId}-overlay-invalid`
const overlayId = `ui5-responsive-table-${tableInstanceId}-overlay`
const columnFocusAnnouncement = ref('')
const popinLayout = ref<PopinLayout | ''>('')
const popinLayoutPickerOpen = ref(false)
const popinLayoutFilter = ref('')
const popinLayoutControl = ref<HTMLElement | null>(null)
const popinLayoutPicker = ref<HTMLElement | null>(null)
const popinLayoutPickerStyle = ref<CSSProperties>({
  position: 'fixed',
  visibility: 'hidden',
  zIndex: 1100,
})
const infoToolbarVisible = ref(true)
const stickyOptions = ref<StickyOption[]>([])
const showOverlay = ref(props.showOverlay)
const inset = ref(props.inset)
const width = ref(props.width)
const headerText = ref(props.headerText ?? '')
const footerText = ref(props.footerText ?? '')
const showNoData = ref(props.showNoData)
const noDataText = ref(props.noDataText ?? '')
const showSeparators = ref(props.showSeparators)
const headerLevel = ref(props.headerLevel)
const contextualWidth = ref(props.contextualWidth)
const autoPopinMode = ref(props.autoPopinMode)
const viewportWidth = ref(typeof window === 'undefined' ? 1280 : window.innerWidth)
const genericTableRoot = ref<HTMLElement | null>(null)
const productTableRoot = ref<HTMLElement | null>(null)
const genericContainerWidth = ref(0)
const attachedColumns = new Set<Ui5ColumnPublicApi>()
const aiToastVisible = ref(false)
let toastTimeout: ReturnType<typeof setTimeout> | undefined
let tableResizeObserver: ResizeObserver | undefined

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const items = computed(() => [...props.items].sort((first, second) => collator.compare(first.Name, second.Name)))
const isGenericTable = computed(() => props.rows !== undefined)
const genericColumns = computed(() => props.columns.map(resolveUi5ResponsiveTableColumn))
const autoPopinColumns = computed(() => {
  const visibleColumns = genericColumns.value.filter(column => column.visible !== false)
  if (!autoPopinMode.value || visibleColumns.length === 0)
    return genericColumns.value

  const priorityColumns = new Map<Ui5ColumnImportance, typeof visibleColumns>([
    ['High', []],
    ['Medium', []],
    ['Low', []],
  ])
  for (const column of visibleColumns) {
    const importance = column.importance === 'None' || !column.importance ? 'Medium' : column.importance
    priorityColumns.get(importance)?.push(column)
  }

  const orderedGroups = [...priorityColumns.values()]
  const mostImportantColumn = orderedGroups.find(group => group.length > 0)?.[0]
  if (!mostImportantColumn)
    return genericColumns.value

  let accumulatedWidth = 1.25 // Matches sap.m.Table's Mode.None initial gap calculation.
  const baseFontSize = getUi5ColumnBaseFontSize()
  const effectiveLayout = new Map<Ui5ResponsiveTableColumnSource, { minScreenWidth: string, demandPopin: boolean }>()
  for (const group of orderedGroups) {
    for (const column of group) {
      const width = column.width ?? ''
      const unit = width.replace(/[^a-z]/gi, '')
      const widthValue = Number.parseFloat(width)
      if (unit === 'px')
        accumulatedWidth += widthValue / baseFontSize
      else if (unit === 'em' || unit === 'rem')
        accumulatedWidth += widthValue
      else
        accumulatedWidth += column.autoPopinWidth ?? 8
      effectiveLayout.set(props.columns[genericColumns.value.indexOf(column)]!, {
        minScreenWidth: column === mostImportantColumn ? '' : `${accumulatedWidth.toFixed(2)}rem`,
        demandPopin: column !== mostImportantColumn,
      })
    }
  }

  return genericColumns.value.map((column, index) => {
    const autoLayout = effectiveLayout.get(props.columns[index]!)
    return autoLayout ? { ...column, ...autoLayout } : column
  })
})
const genericViewportWidth = computed(() => {
  const resolvedWidth = getUi5TableContextualWidth(contextualWidth.value)
  if (typeof resolvedWidth === 'number')
    return resolvedWidth
  if (resolvedWidth === 'auto')
    return genericContainerWidth.value || viewportWidth.value
  if (resolvedWidth === 'inherit')
    return viewportWidth.value
  return 0
})
const tableApi = {
  isA: (name: string) => name === 'sap.m.Table' || name === 'sap.m.ListBase',
  getId: () => genericTableRoot.value?.id ?? '',
  _getMediaContainerWidth: () => genericViewportWidth.value,
  indexOfColumn: (column: unknown) => {
    const id = (column as { getId?: () => string } | null)?.getId?.()
    return props.columns.findIndex((source) => {
      if (!('column' in source))
        return false
      return source.column === column || (id !== undefined && source.column.getId() === id)
    })
  },
  getHiddenInPopin: () => props.hiddenInPopin,
  updateInvisibleText: (text: string, target?: Element) => {
    columnFocusAnnouncement.value = text.trim()
    if (typeof document === 'undefined')
      return
    const focusedElement = target ?? document.activeElement
    if (!focusedElement)
      return
    const labelledBy = new Set(focusedElement.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? [])
    labelledBy.add(columnFocusAnnouncementId)
    focusedElement.setAttribute('aria-labelledby', [...labelledBy].join(' '))
  },
  removeInvisibleTextAssociation: (element: Element | null) => {
    if (typeof document !== 'undefined') {
      const target = element ?? document.activeElement
      if (!target)
        return
      const labelledBy = (target.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(id => id && id !== columnFocusAnnouncementId)
      if (labelledBy.length)
        target.setAttribute('aria-labelledby', labelledBy.join(' '))
      else
        target.removeAttribute('aria-labelledby')
    }
    columnFocusAnnouncement.value = ''
  },
}

function syncColumnParents() {
  const nextColumns = new Set(props.rows === undefined
    ? []
    : props.columns.filter((source): source is Ui5ResponsiveTableColumnSource & { column: Ui5ColumnPublicApi } => 'column' in source).map(source => source.column))
  for (const column of attachedColumns) {
    if (!nextColumns.has(column) && column.getParent() === tableApi)
      column.setParent(null)
  }
  for (const column of nextColumns) {
    if (column.getParent() !== tableApi)
      column.setParent(tableApi)
  }
  attachedColumns.clear()
  nextColumns.forEach(column => attachedColumns.add(column))
}

watch(() => props.rows === undefined
  ? []
  : props.columns.flatMap(source => 'column' in source ? [source.column] : []), syncColumnParents, { immediate: true })

// Demo texts (app content) follow the document language like the component texts do.
const sampleText = useUi5Messages(productsSampleMessages)

const allColumns: Array<{ key: ColumnKey, label: string, minWidth: number, align: 'start' | 'end' | 'center' }> = [
  { key: 'Product', get label() { return sampleText.value.product }, minWidth: 0, align: 'start' },
  { key: 'Supplier', get label() { return sampleText.value.supplier }, minWidth: 600, align: 'start' },
  { key: 'Dimensions', get label() { return sampleText.value.dimensions }, minWidth: 1024, align: 'end' },
  { key: 'Weight', get label() { return sampleText.value.weight }, minWidth: 1024, align: 'center' },
  { key: 'Price', get label() { return sampleText.value.price }, minWidth: 0, align: 'end' },
]

const visibleColumns = computed(() => allColumns.filter(column => viewportWidth.value >= column.minWidth))
const popinColumns = computed(() => allColumns.filter(column => column.minWidth > viewportWidth.value && column.key !== 'Product' && column.key !== 'Price'))
function screenWidth(value: string | null | undefined): number {
  return getUi5ColumnMinScreenWidth(value)
}
function calculatedMinScreenWidth(column: ReturnType<typeof resolveUi5ResponsiveTableColumn>): number {
  return column.columnApi?.getCalculatedMinScreenWidth() ?? screenWidth(column.minScreenWidth)
}
const genericColumnLayout = computed(() => {
  const available = autoPopinColumns.value.filter(column => column.visible !== false)
  const shown = available.filter(column => genericViewportWidth.value >= screenWidth(column.minScreenWidth))
  let forcedColumn: typeof available[number] | undefined
  if (shown.length === 0) {
    forcedColumn = available.reduce<typeof available[number] | undefined>((selected, column) => {
      if (!selected || calculatedMinScreenWidth(column) < calculatedMinScreenWidth(selected))
        return column
      return selected
    }, undefined)
  }
  const visible = [...shown]
  if (visible.length === 0 && forcedColumn)
    visible.push(forcedColumn)
  const visibleSet = new Set(visible)
  const hiddenInPopin = new Set(props.hiddenInPopin)
  const popin = available.filter(column => !visibleSet.has(column) && column.demandPopin && !hiddenInPopin.has(column.importance ?? 'None'))
  const hidden = available.filter(column => !visibleSet.has(column) && (!column.demandPopin || hiddenInPopin.has(column.importance ?? 'None')))
  return { visible, popin, hidden }
})
watch(() => {
  const { popin, hidden } = genericColumnLayout.value
  return JSON.stringify({ popin: popin.map(column => column.key), hidden: hidden.map(column => column.key) })
}, (nextLayout, previousLayout) => {
  if (nextLayout === previousLayout)
    return
  const { popin, hidden } = genericColumnLayout.value
  emit('popinChanged', {
    hasPopin: popin.length > 0,
    visibleInPopin: popin,
    hiddenInPopin: hidden,
  })
}, { flush: 'post' })
provide(ui5ResponsiveTableGroupHeaderContextKey, {
  table: tableApi,
  getGroupHeaderColSpan: () => Math.max(genericColumnLayout.value.visible.length, 1),
})
const stickyValue = computed(() => stickyOptions.value.reduce((value, option) => {
  if (option === 'InfoToolbar' && !infoToolbarVisible.value)
    return value
  return value + ({ HeaderToolbar: 1, InfoToolbar: 2, ColumnHeaders: 4 }[option])
}, 0))
const tableClasses = computed(() => [
  stickyValue.value ? 'sapMSticky' : '',
  stickyValue.value ? `sapMSticky${stickyValue.value}` : '',
])
function getTableRoot(): HTMLElement | null {
  return isGenericTable.value ? genericTableRoot.value : productTableRoot.value
}
function overlayLabelledBy(): string {
  const root = getTableRoot()
  const titleId = root?.querySelector<HTMLElement>('.sapMListHdr .sapMTitle[id], .sapMListHdr[role="heading"]')?.id
  const externalLabelIds = root?.getAttribute('aria-labelledby')
  return [titleId, externalLabelIds, overlayInvalidTextId].filter(Boolean).join(' ')
}
let overlayWasFocused = false
watch(() => props.showOverlay, value => showOverlay.value = value)
watch(() => props.inset, value => inset.value = value)
watch(() => props.width, value => width.value = value)
watch(() => props.headerText, value => headerText.value = value ?? '')
watch(() => props.footerText, value => footerText.value = value ?? '')
watch(() => props.showNoData, value => showNoData.value = value)
watch(() => props.noDataText, value => noDataText.value = value ?? '')
watch(() => props.showSeparators, value => showSeparators.value = value)
watch(() => props.headerLevel, value => headerLevel.value = value)
watch(() => props.contextualWidth, value => contextualWidth.value = value)
watch(() => props.autoPopinMode, value => autoPopinMode.value = value)
watch(showOverlay, (show) => {
  if (!show)
    overlayWasFocused = document.activeElement?.id === overlayId
}, { flush: 'sync' })
watch(showOverlay, (show) => {
  const root = getTableRoot()
  if (!root)
    return

  if (show && root.contains(document.activeElement)) {
    root.querySelector<HTMLElement>('.sapMTableOverlay')?.focus()
  }
  else if (!show && overlayWasFocused) {
    root.querySelector<HTMLElement>('.sapMListTbl')?.focus()
    overlayWasFocused = false
  }
}, { flush: 'post' })

const responsiveTableApi = {} as Ui5ResponsiveTablePublicApi
responsiveTableApi.getInset = () => inset.value
responsiveTableApi.setInset = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('inset must be a boolean.')
  if (inset.value === value)
    return responsiveTableApi
  inset.value = value
  emit('update:inset', value)
  return responsiveTableApi
}
responsiveTableApi.getWidth = () => width.value
responsiveTableApi.setWidth = (value: string): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'string' || !isUi5CssSize(value))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.CSSSize for property "width" of sap.m.Table#${tableInstanceId}`)
  if (width.value === value)
    return responsiveTableApi
  width.value = value
  emit('update:width', value)
  return responsiveTableApi
}
responsiveTableApi.getHeaderText = () => headerText.value
responsiveTableApi.setHeaderText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (headerText.value === nextValue)
    return responsiveTableApi
  headerText.value = nextValue
  emit('update:headerText', nextValue)
  return responsiveTableApi
}
responsiveTableApi.getFooterText = () => footerText.value
responsiveTableApi.setFooterText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (footerText.value === nextValue)
    return responsiveTableApi
  footerText.value = nextValue
  emit('update:footerText', nextValue)
  return responsiveTableApi
}
responsiveTableApi.getShowNoData = () => showNoData.value
responsiveTableApi.setShowNoData = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('showNoData must be a boolean.')
  if (showNoData.value === value)
    return responsiveTableApi
  showNoData.value = value
  emit('update:showNoData', value)
  return responsiveTableApi
}
responsiveTableApi.getNoDataText = () => {
  if (noDataText.value)
    return noDataText.value
  return getUi5SapMMessage(localeLanguage.value, 'LIST_NO_DATA')
}
responsiveTableApi.setNoDataText = (value: string | null): Ui5ResponsiveTablePublicApi => {
  const nextValue = value ?? ''
  if (noDataText.value === nextValue)
    return responsiveTableApi
  noDataText.value = nextValue
  emit('update:noDataText', nextValue)
  return responsiveTableApi
}
responsiveTableApi.getShowSeparators = () => showSeparators.value
responsiveTableApi.setShowSeparators = (value: Ui5ResponsiveTableSeparators): Ui5ResponsiveTablePublicApi => {
  const supported: Ui5ResponsiveTableSeparators[] = ['All', 'Inner', 'None', 'Between']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.m.ListSeparators: ${value}`)
  if (showSeparators.value === value)
    return responsiveTableApi
  showSeparators.value = value
  emit('update:showSeparators', value)
  return responsiveTableApi
}
responsiveTableApi.getHeaderLevel = () => headerLevel.value
responsiveTableApi.setHeaderLevel = (value: Ui5ResponsiveTableHeaderLevel): Ui5ResponsiveTablePublicApi => {
  const supported: Ui5ResponsiveTableHeaderLevel[] = ['Auto', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.ui.core.TitleLevel: ${value}`)
  if (headerLevel.value === value)
    return responsiveTableApi
  headerLevel.value = value
  emit('update:headerLevel', value)
  return responsiveTableApi
}
responsiveTableApi.getAutoPopinMode = () => autoPopinMode.value
responsiveTableApi.setAutoPopinMode = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "autoPopinMode" must be a boolean.')
  if (autoPopinMode.value === value)
    return responsiveTableApi
  autoPopinMode.value = value
  emit('update:autoPopinMode', value)
  return responsiveTableApi
}
responsiveTableApi.getContextualWidth = () => contextualWidth.value
responsiveTableApi.setContextualWidth = (value: string | number): Ui5ResponsiveTablePublicApi => {
  if (String(value) === String(contextualWidth.value) || (typeof value === 'string' && !value))
    return responsiveTableApi
  if (typeof value === 'number' && (!Number.isFinite(value) || value < 0))
    return responsiveTableApi
  try {
    getUi5TableContextualWidth(value)
  }
  catch {
    return responsiveTableApi
  }
  contextualWidth.value = value
  emit('update:contextualWidth', value)
  return responsiveTableApi
}
responsiveTableApi.getShowOverlay = () => showOverlay.value
responsiveTableApi.setShowOverlay = (value: boolean): Ui5ResponsiveTablePublicApi => {
  if (typeof value !== 'boolean')
    throw new TypeError(`Property "showOverlay" must be a boolean.`)
  if (showOverlay.value === value)
    return responsiveTableApi
  showOverlay.value = value
  emit('update:showOverlay', value)
  return responsiveTableApi
}
defineExpose(responsiveTableApi)

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth
  updatePopinLayoutPickerPosition()
}

function updatePopinLayoutPickerPosition() {
  const control = popinLayoutControl.value
  const picker = popinLayoutPicker.value
  if (!popinLayoutPickerOpen.value || !control || !picker)
    return

  const controlRect = control.getBoundingClientRect()
  const pickerRect = picker.getBoundingClientRect()
  const gap = 0
  const below = controlRect.bottom + gap
  const top = below + pickerRect.height <= window.innerHeight || controlRect.top < pickerRect.height
    ? below
    : controlRect.top - pickerRect.height - gap
  const left = Math.max(8, Math.min(controlRect.left, window.innerWidth - controlRect.width - 8))

  popinLayoutPickerStyle.value = {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    width: `${controlRect.width}px`,
    maxWidth: 'calc(100vw - 1rem)',
    zIndex: 1100,
    visibility: 'visible',
  }
}

function onDocumentScroll() {
  updatePopinLayoutPickerPosition()
}

async function observeGenericTable() {
  await nextTick()
  tableResizeObserver?.disconnect()
  const element = genericTableRoot.value
  if (!element || typeof ResizeObserver === 'undefined')
    return
  tableResizeObserver = new ResizeObserver((entries) => {
    genericContainerWidth.value = entries[0]?.contentRect.width ?? 0
  })
  tableResizeObserver.observe(element)
}

watch(isGenericTable, () => {
  void observeGenericTable()
})

onMounted(() => {
  window.addEventListener('resize', updateViewportWidth, { passive: true })
  window.addEventListener('scroll', onDocumentScroll, { capture: true, passive: true })
  void observeGenericTable()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewportWidth)
  window.removeEventListener('scroll', onDocumentScroll, true)
  tableResizeObserver?.disconnect()
  for (const column of attachedColumns) {
    if (column.getParent() === tableApi)
      column.setParent(null)
  }
  attachedColumns.clear()
  if (toastTimeout)
    clearTimeout(toastTimeout)
})

function toggleSticky(option: StickyOption, event: Event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement))
    return
  stickyOptions.value = input.checked
    ? [...stickyOptions.value, option]
    : stickyOptions.value.filter(item => item !== option)
}

function toggleStickyOption(option: StickyOption) {
  stickyOptions.value = checkboxSelected(option)
    ? stickyOptions.value.filter(item => item !== option)
    : [...stickyOptions.value, option]
}

function toggleStickyFromBox(option: StickyOption, event: MouseEvent) {
  if (event.target instanceof HTMLInputElement)
    return
  toggleStickyOption(option)
}

const popinLayoutItems: Array<{ key: PopinLayout, text: string }> = [
  { key: 'Block', get text() { return sampleText.value.layoutBlock } },
  { key: 'GridLarge', get text() { return sampleText.value.layoutGridLarge } },
  { key: 'GridSmall', get text() { return sampleText.value.layoutGridSmall } },
]
const popinLayoutText = computed(() => popinLayoutItems.find(item => item.key === popinLayout.value)?.text ?? '')
const filteredPopinLayoutItems = computed(() => popinLayoutItems.filter(item => item.text.toLowerCase().includes(popinLayoutFilter.value.toLowerCase())))

async function openPopinLayoutPicker(preserveFilter = false) {
  if (!popinLayoutPickerOpen.value && !preserveFilter)
    popinLayoutFilter.value = popinLayoutText.value
  popinLayoutPickerOpen.value = true
  await nextTick()
  updatePopinLayoutPickerPosition()
}

function togglePopinLayoutPicker() {
  if (popinLayoutPickerOpen.value) {
    closePopinLayoutPicker()
    return
  }
  openPopinLayoutPicker()
}

function closePopinLayoutPicker() {
  popinLayoutPickerOpen.value = false
  popinLayoutFilter.value = ''
}

function choosePopinLayout(layout: PopinLayout) {
  popinLayout.value = layout
  closePopinLayoutPicker()
}

function popinLayoutKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closePopinLayoutPicker()
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    openPopinLayoutPicker()
    return
  }
  if (event.key === 'Enter' && popinLayoutPickerOpen.value && filteredPopinLayoutItems.value[0]) {
    event.preventDefault()
    choosePopinLayout(filteredPopinLayoutItems.value[0].key)
  }
}

function checkboxSelected(option: StickyOption) {
  return stickyOptions.value.includes(option)
}

function dimensions(product: Product) {
  return `${product.Width} x ${product.Depth} x ${product.Height} ${product.DimUnit}`
}

function displayNumber(value: number) {
  return new Intl.NumberFormat('en', { maximumFractionDigits: 3 }).format(value)
}

function displayPrice(product: Product) {
  return new Intl.NumberFormat('en', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(product.Price)
}

function weightState(product: Product) {
  let weightInKg = Number(product.WeightMeasure)
  if (product.WeightUnit === 'G')
    weightInKg /= 1000
  if (!Number.isFinite(weightInKg) || weightInKg < 0)
    return 'None'
  if (weightInKg < 1)
    return 'Success'
  if (weightInKg < 5)
    return 'Warning'
  return 'Error'
}

function popinValue(product: Product, column: ColumnKey) {
  if (column === 'Supplier')
    return product.SupplierName
  if (column === 'Dimensions')
    return dimensions(product)
  if (column === 'Weight')
    return `${displayNumber(product.WeightMeasure)} ${product.WeightUnit}`
  return ''
}

function headerAlignment(align: 'start' | 'end' | 'center'): CSSProperties {
  if (align === 'end')
    return { justifyContent: 'flex-end', textAlign: 'right' }
  if (align === 'center')
    return { justifyContent: 'center', textAlign: 'center' }
  return { justifyContent: 'flex-start', textAlign: 'left' }
}

function showAIToast() {
  aiToastVisible.value = true
  if (toastTimeout)
    clearTimeout(toastTimeout)
  toastTimeout = setTimeout(() => aiToastVisible.value = false, 3000)
}
/** sap.m.Column header menus announce their popup type (Dialog by default) in lower case. */
</script>

<template>
  <div
    ref="productTableRoot"
    v-bind="$attrs"
    class="sapMList sapMTable sapMListTblCnt sapMTableSample"
    :class="[tableClasses, `sapMListBG${props.backgroundDesign}`, { sapMListInsetBG: inset }]"
    :style="{ width }"
    data-sap-ui-pasteregion="true"
  >
    <div
      class="sapMIBar sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMOTB sapMListHdr sapMListHdrTBar sapMTBHeader-CTX sapMTB-Transparent-CTX"
      role="toolbar"
    >
      <h2 :id="`ui5-responsive-table-${tableInstanceId}-title`" class="sapMTitle sapMTitleStyleH2 sapMTitleNoWrap sapMTitleMaxWidth sapMBarChild sapMBarChildFirstChild">
        <span class="sapUiSelectable" dir="auto">{{ sampleText.products }}</span>
      </h2>
      <div class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />

      <div id="idPopinLayout" ref="popinLayoutControl" class="sapMInputBase sapMComboBoxTextField sapMComboBoxBase sapMComboBox sapMBarChild">
        <div class="sapMInputBaseContentWrapper">
          <input
            id="idPopinLayout-inner"
            class="sapMInputBaseInner sapMComboBoxInner"
            :class="{ sapMComboBoxPlaceholder: !popinLayoutText }"
            type="text"
            role="combobox"
            aria-haspopup="dialog"
            aria-autocomplete="both"
            aria-controls="idPopinLayout-picker"
            :aria-expanded="popinLayoutPickerOpen"
            :value="popinLayoutPickerOpen ? popinLayoutFilter : popinLayoutText"
            :placeholder="sampleText.popinLayoutOptions"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            @click="openPopinLayoutPicker()"
            @blur="closePopinLayoutPicker"
            @input="popinLayoutFilter = ($event.target as HTMLInputElement).value; openPopinLayoutPicker(true)"
            @keydown="popinLayoutKeydown"
          >
          <div class="sapMInputBaseIconContainer" aria-hidden="true" tabindex="-1" @mousedown.prevent="togglePopinLayoutPicker">
            <span id="idPopinLayout-arrow" class="sapUiIcon sapUiIconMirrorInRTL sapMInputBaseIcon sapMComboBoxBaseArrow sapMComboBoxArrow sapMIcon" style="font-family: 'SAP-icons'" data-sap-ui-icon-content="&#xe1ef;" role="presentation" />
          </div>
        </div>
      </div>

      <span class="sapMLabel sapMLabelMaxWidth sapMBarChild"><div class="sapMLabelInner"><span class="sapMLabelTextWrapper"><bdi class="sapUiSelectable">Sticky options:</bdi></span></div></span>
      <div v-for="option in (['ColumnHeaders', 'HeaderToolbar', 'InfoToolbar'] as const)" :id="`sticky-${option}`" :key="option" class="sapMCb sapMCbHasLabel sapMBarChild" role="checkbox" tabindex="0" :aria-checked="checkboxSelected(option)" :aria-labelledby="`sticky-${option}-label`" @keydown.space.prevent="toggleStickyOption(option)">
        <div :id="`sticky-${option}-CbBg`" class="sapMCbBg sapMCbHoverable sapMCbMark" :class="{ sapMCbMarkChecked: checkboxSelected(option) }" @click.stop="toggleStickyFromBox(option, $event)">
          <input :id="`sticky-${option}-CB`" type="checkbox" :checked="checkboxSelected(option)" @change="toggleSticky(option, $event)">
        </div>
        <label :id="`sticky-${option}-label`" class="sapMLabel sapMLabelMaxWidth sapMCbLabel" :for="`sticky-${option}-CB`"><div class="sapMLabelInner"><span class="sapMLabelTextWrapper"><bdi class="sapUiSelectable">{{ option }}</bdi></span></div></label>
      </div>
      <button
        class="sapMBtnBase sapMBtn sapMBarChild"
        type="button"
        :aria-pressed="!infoToolbarVisible"
        @click="infoToolbarVisible = !infoToolbarVisible"
      >
        <span class="sapMBtnInner sapMBtnText sapMBtnDefault sapMBtnHoverable sapMFocusable" :class="{ sapMToggleBtnPressed: !infoToolbarVisible }">
          <span class="sapMBtnContent"><bdi>{{ sampleText.toggleInfoToolbar }}</bdi></span>
        </span>
      </button>
    </div>

    <div v-if="infoToolbarVisible" class="sapMListInfoTBarContainer">
      <div class="sapMIBar sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMOTB sapMTB-Info-CTX sapMListInfoTBar" role="toolbar">
        <span class="sapMLabel sapMLabelMaxWidth sapMBarChild sapMBarChildFirstChild"><div class="sapMLabelInner"><span class="sapMLabelTextWrapper"><bdi class="sapUiSelectable">{{ sampleText.wideRange }}</bdi></span></div></span>
      </div>
    </div>

    <table id="products-listUl" class="sapMListTbl sapMListUl sapMListModeNone" :class="`sapMListShowSeparators${showSeparators}`" :style="{ tableLayout: props.fixedLayout === false ? 'auto' : undefined }" role="grid" aria-roledescription="Table" tabindex="0">
      <thead class="sapMTableTHead">
        <tr class="sapMListTblRow sapMListTblHeader sapMLIBFocusable sapMTableRowCustomFocus" role="row" aria-rowindex="1" tabindex="-1">
          <th class="sapMTableTH sapMListTblHighlightCol" role="none" />
          <th
            v-for="(column, index) in visibleColumns"
            :key="column.key"
            class="sapMTableTH sapMListTblCell sapMListTblHeaderCell sapMTblCellFocusable"
            scope="col"
            role="columnheader"
            :aria-colindex="index + 1"
            :style="column.key === 'Product' ? { width: '12em' } : undefined"
          >
            <div class="sapMColumnHeader" :style="headerAlignment(column.align)">
              <button
                v-if="column.key === 'Product'"
                class="sapMBtnBase sapMBtn sapMPluginsColumnAIAction"
                type="button"
                :title="sampleText.generatedByAi"
                @click="showAIToast"
              >
                <span class="sapMBtnInner sapMBtnIconFirst sapMBtnTransparent sapMBtnHoverable sapMFocusable">
                  <span class="sapMBtnIcon sapUiIcon sapMIcon" style="font-family: 'SAP-icons'" data-sap-ui-icon-content="&#xe2a5;" aria-hidden="true" />
                </span>
              </button>
              <span class="sapMText sapUiSelectable sapMTextMaxWidth sapMColumnHeaderContent" dir="auto">{{ column.label }}</span>
            </div>
          </th>
          <th class="sapMTableTH sapMListTblNavigatedCol" role="none" />
        </tr>
      </thead>
      <tbody class="sapMListItems sapMTableTBody" :class="{ sapMListTblHasPopin: popinColumns.length > 0 }">
        <template v-for="(product, rowIndex) in items" :key="product.ProductId">
          <tr :id="`products-listItem-${product.ProductId}`" class="sapMLIB sapMLIBShowSeparator sapMLIBTypeInactive sapMLIBUnselectable sapMLIBFocusable sapMListTblRow sapMListTblRowMiddle" role="row" :aria-rowindex="rowIndex + 2" tabindex="-1">
            <td class="sapMListTblHighlightCell" role="none" />
            <td
              v-for="(column, columnIndex) in visibleColumns"
              :key="column.key"
              class="sapMListTblCell sapMTblCellFocusable"
              role="gridcell"
              :aria-colindex="columnIndex + 1"
              :style="{ textAlign: column.align === 'end' ? 'right' : column.align === 'center' ? 'center' : 'left' }"
            >
              <div v-if="column.key === 'Product'" class="sapMObjectIdentifier">
                <div class="sapMObjectIdentifierTopRow">
                  <div class="sapMObjectIdentifierTitle">
                    <span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ product.Name }}</span>
                  </div>
                  <div class="sapMObjectIdentifierIcons" />
                </div>
                <div class="sapMObjectIdentifierText">
                  <span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ product.ProductId }}</span>
                </div>
              </div>
              <span v-else-if="column.key === 'Supplier'" class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ product.SupplierName }}</span>
              <span v-else-if="column.key === 'Dimensions'" class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ dimensions(product) }}</span>
              <div v-else-if="column.key === 'Weight'" class="sapMObjectNumber" :class="`sapMObjectNumberStatus${weightState(product)}`">
                <span class="sapMObjectNumberInner">
                  <span class="sapMObjectNumberText">{{ displayNumber(product.WeightMeasure) }}&nbsp;</span>
                  <span class="sapMObjectNumberUnit">{{ product.WeightUnit }}</span>
                </span>
              </div>
              <div v-else-if="column.key === 'Price'" class="sapMObjectNumber sapMObjectNumberStatusNone">
                <span class="sapMObjectNumberInner">
                  <span class="sapMObjectNumberText">{{ displayPrice(product) }}&nbsp;</span>
                  <span class="sapMObjectNumberUnit">{{ product.CurrencyCode }}</span>
                </span>
              </div>
            </td>
            <td class="sapMListTblNavigatedCell" role="none" />
          </tr>

          <tr v-if="popinColumns.length" class="sapMListTblSubRow" role="none" :data-sap-ui-related="`products-listItem-${product.ProductId}`">
            <td class="sapMListTblHighlightCell" role="none" />
            <td class="sapMListTblSubRowCell" :colspan="visibleColumns.length" role="none">
              <div class="sapMListTblSubCnt sapMTblCellFocusable" :class="`sapMListTblSubCnt${popinLayout || 'Block'}`" role="gridcell" :aria-colindex="visibleColumns.length + 1">
                <div v-for="column in popinColumns" :key="column.key" class="sapMListTblSubCntRow">
                  <div class="sapMListTblSubCntHdr">
                    <span class="sapMText sapUiSelectable sapMTextMaxWidth sapMColumnHeaderContent" dir="auto">{{ column.label }}</span><span class="sapMListTblSubCntSpr" data-popin-colon=":" />
                  </div>
                  <div class="sapMListTblSubCntVal sapMListTblSubCntValBlock">
                    <div v-if="column.key === 'Weight'" class="sapMObjectNumber" :class="`sapMObjectNumberStatus${weightState(product)}`">
                      <span class="sapMObjectNumberInner">
                        <span class="sapMObjectNumberText">{{ displayNumber(product.WeightMeasure) }}&nbsp;</span>
                        <span class="sapMObjectNumberUnit">{{ product.WeightUnit }}</span>
                      </span>
                    </div>
                    <span v-else class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ popinValue(product, column.key) }}</span>
                  </div>
                </div>
              </div>
            </td>
            <td class="sapMListTblNavigatedCell" role="none" />
          </tr>
        </template>
      </tbody>
    </table>

    <div v-if="aiToastVisible" class="sapMMessageToast sapUiSelectable sapContrast sapContrastPlus" style="width: 15em" role="alert">
      This content was partially or fully generated by artificial intelligence (AI) technologies.<br><br>
      The AI-generated content may contain inaccuracies due to using multiple information sources. Verify results before use.
    </div>
    <span v-if="showOverlay" :id="overlayInvalidTextId" class="sapUiInvisibleText" aria-hidden="true">{{ gridTableMessages.TBL_TABLE_INVALID }}</span>
    <div v-if="showOverlay" :id="overlayId" class="sapUiOverlay sapMTableOverlay" role="region" tabindex="0" :aria-labelledby="overlayLabelledBy()" />
  </div>

  <Teleport to="body">
    <div
      v-if="popinLayoutPickerOpen"
      id="idPopinLayout-picker"
      ref="popinLayoutPicker"
      class="sapMComboBoxBasePicker sapMPopover sapMComboBoxBasePicker-CTX"
      :style="popinLayoutPickerStyle"
      role="dialog"
      @keydown.esc="closePopinLayoutPicker"
    >
      <div class="sapMPopoverCont">
        <ul class="sapMList sapMComboBoxList sapMComboBoxBaseList sapMListBGSolid sapMListShowSeparatorsAll" role="listbox" :aria-label="sampleText.popinLayoutOptions">
          <li v-for="item in filteredPopinLayoutItems" :key="item.key" class="sapMLIB sapMLIBShowSeparator sapMSelectListItemBase sapMSelectListItem" :class="{ sapMSelectListItemBaseSelected: item.key === popinLayout }" role="option" :aria-selected="item.key === popinLayout" @mousedown.prevent="choosePopinLayout(item.key)">
            <span class="sapMText sapUiSelectable sapMTextMaxWidth" dir="auto">{{ item.text }}</span>
          </li>
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* MessageToast is normally positioned by sap.ui.core.Popup in the static area. */
.sapMMessageToast {
  position: fixed;
  z-index: 1000;
  inset-inline-start: 50%;
  bottom: 4rem;
  transform: translateX(-50%);
}

:global(
  html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblHighlightCol + .sapMListTblHeaderCell
) {
  padding-left: 0;
  padding-right: 0.5rem;
}

:global(html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblHighlightCell + .sapMListTblCell) {
  padding-left: 0.5rem;
  padding-right: 1rem;
}

:global(html:dir(rtl) .sapMList.sapMListTblCnt:not(.sapMTableSample) .sapMListTblSubCntSpr) {
  padding-left: 0.5rem;
  padding-right: 0;
}
</style>
