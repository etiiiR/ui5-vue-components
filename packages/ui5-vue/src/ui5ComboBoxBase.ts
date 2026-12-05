import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ComboBoxTextFieldProps, Ui5ComboBoxTextFieldPublicApi } from './ui5ComboBoxTextField'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5ManagedObjectEventHandler } from './ui5InputBase'
import { ui5ComboBoxTextFieldMetadata } from './ui5ComboBoxTextField'
import { createMetadata } from './ui5InputBaseMetadata'

/** Vue item shape for `sap.m.ComboBoxBase.items` aggregation values. */
export interface Ui5ComboBoxItem {
  id?: string
  /** sap.ui.core.SeparatorItem: rendered as a group header row (sapMGHLI); not selectable, hidden when none of its items is shown. */
  separator?: boolean
  key?: string
  text?: string
  additionalText?: string
  enabled?: boolean
  visible?: boolean
  getId?: () => string
  getKey?: () => string
  getText?: () => string
  getAdditionalText?: () => string
  getEnabled?: () => boolean
  getVisible?: () => boolean
}

export type Ui5ComboBoxFilterFunction = (value?: string, item?: Ui5ComboBoxItem) => boolean
export type Ui5ComboBoxFocusInfo = FocusOptions & { targetInfo?: unknown }
export type Ui5ComboBoxItemTemplate = Partial<Record<'id' | 'key' | 'text' | 'additionalText' | 'enabled' | 'visible', string | ((row: Record<string, unknown>) => unknown)>>
  | ((row: Record<string, unknown>) => Ui5ComboBoxItem | null | undefined)
export interface Ui5ComboBoxBindingInfo extends Ui5BindingInfo {
  sorters?: unknown
  filters?: unknown
}
export type Ui5ComboBoxBindingInput = string | Ui5ComboBoxBindingInfo

/** Props declared by the abstract SAPUI5 1.153.0 ComboBoxBase class. */
export interface Ui5ComboBoxBaseProps extends Ui5ComboBoxTextFieldProps {
  showSecondaryValues?: boolean
  showClearIcon?: boolean
  maxPickerHeight?: string | null
  items?: Ui5ComboBoxItem[]
}

export type Ui5ComboBoxBaseProperty = 'showSecondaryValues' | 'showClearIcon' | 'maxPickerHeight'

export interface Ui5ComboBoxBasePublicApi extends Ui5ComboBoxTextFieldPublicApi {
  focus: (focusInfo?: Ui5ComboBoxFocusInfo) => void
  getShowSecondaryValues: () => boolean
  setShowSecondaryValues: (value: boolean) => Ui5ComboBoxBasePublicApi
  getShowClearIcon: () => boolean
  setShowClearIcon: (value: boolean) => Ui5ComboBoxBasePublicApi
  getMaxPickerHeight: () => string | null
  setMaxPickerHeight: (value: string | null) => Ui5ComboBoxBasePublicApi
  getItems: () => Ui5ComboBoxItem[]
  indexOfItem: (item: Ui5ComboBoxItem) => number
  addItem: (item: Ui5ComboBoxItem | null | undefined) => Ui5ComboBoxBasePublicApi
  insertItem: (item: Ui5ComboBoxItem | null | undefined, index: number) => Ui5ComboBoxBasePublicApi
  removeItem: (item: number | string | Ui5ComboBoxItem) => Ui5ComboBoxItem | null
  removeAllItems: () => Ui5ComboBoxItem[]
  destroyItems: () => Ui5ComboBoxBasePublicApi
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5ComboBoxBasePublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5ComboBoxBasePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5ComboBoxBindingInfo | undefined
  isBound: (name?: string) => boolean
  bindItems: (binding: Ui5ComboBoxBindingInput, template?: Ui5ComboBoxItemTemplate, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => Ui5ComboBoxBasePublicApi
  bindAggregation: (name: string, binding: Ui5ComboBoxBindingInput, template?: Ui5ComboBoxItemTemplate) => Ui5ComboBoxBasePublicApi
  unbindItems: (suppressReset?: boolean) => Ui5ComboBoxBasePublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5ComboBoxBasePublicApi
  getItemAt: (index: number) => Ui5ComboBoxItem | null
  getFirstItem: () => Ui5ComboBoxItem | null
  getLastItem: () => Ui5ComboBoxItem | null
  getEnabledItems: (items?: Ui5ComboBoxItem[]) => Ui5ComboBoxItem[]
  getItemByKey: (key: string) => Ui5ComboBoxItem | null
  isOpen: () => boolean
  close: () => Ui5ComboBoxBasePublicApi
  showItems: (filter?: Ui5ComboBoxFilterFunction) => void
  setFilterFunction: (filter?: Ui5ComboBoxFilterFunction | null) => Ui5ComboBoxBasePublicApi
  loadItems: (callback?: (this: Ui5ComboBoxBasePublicApi) => void, options?: Ui5ComboBoxBaseLoadItemsOptions) => void
  attachLoadItems: ((handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5ComboBoxBasePublicApi)
    & ((data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5ComboBoxBasePublicApi)
  detachLoadItems: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5ComboBoxBasePublicApi
  fireLoadItems: () => Ui5ComboBoxBasePublicApi
}

export interface Ui5ComboBoxBaseLoadItemsOptions {
  name?: string
  busyIndicator?: boolean
  busyIndicatorDelay?: number
}

export interface Ui5ComboBoxBaseControllerOptions {
  getItems: () => readonly Ui5ComboBoxItem[]
  hasLoadItemsListeners: () => boolean
  fireLoadItems: () => void
  getBusy?: () => boolean
  setBusy?: (busy: boolean) => void
  getBusyIndicatorDelay?: () => number
  setBusyIndicatorDelay?: (delay: number) => void
  getControl?: () => Ui5ComboBoxBasePublicApi | undefined
  isEnabled?: () => boolean
  isEditable?: () => boolean
  applyShowItemsFilters?: () => void
  openPicker?: (filter: Ui5ComboBoxFilterFunction) => void
}

/** Reusable item lookup and lazy-load behavior inherited by concrete combo boxes. */
export function createUi5ComboBoxBaseController(options: Ui5ComboBoxBaseControllerOptions) {
  let filterFunction: Ui5ComboBoxFilterFunction | null = null
  let processingLoadItemsEvent = false
  let itemsShownWithFilter = false
  let loadItemsBusyTimer: ReturnType<typeof setTimeout> | undefined
  let initialBusyState: boolean | undefined
  let initialBusyIndicatorDelay: number | undefined
  const loadItemsQueue: Array<{ action: () => void, name?: string }> = []

  function restoreBusyState() {
    if (loadItemsBusyTimer !== undefined) {
      clearTimeout(loadItemsBusyTimer)
      loadItemsBusyTimer = undefined
    }
    if (initialBusyState !== undefined && options.getBusy && options.setBusy && options.getBusy() !== initialBusyState)
      options.setBusy(initialBusyState)
    if (initialBusyIndicatorDelay !== undefined && options.getBusyIndicatorDelay && options.setBusyIndicatorDelay && options.getBusyIndicatorDelay() !== initialBusyIndicatorDelay)
      options.setBusyIndicatorDelay(initialBusyIndicatorDelay)
    initialBusyState = undefined
    initialBusyIndicatorDelay = undefined
  }

  function getItemProperty(item: Ui5ComboBoxItem, property: string): unknown {
    const capitalizedProperty = property.charAt(0).toUpperCase() + property.slice(1)
    const getter = item[`get${capitalizedProperty}` as keyof Ui5ComboBoxItem] as (() => unknown) | undefined
    if (typeof getter === 'function')
      return getter.call(item)
    return item[property as keyof Ui5ComboBoxItem]
  }

  function findItem(property: string, value: unknown) {
    return options.getItems().find(item => getItemProperty(item, property) === value) ?? null
  }

  function getItemAt(index: number) {
    return options.getItems()[Number(index)] ?? null
  }

  function getFirstItem() {
    return options.getItems()[0] ?? null
  }

  function getLastItem() {
    const items = options.getItems()
    return items[items.length - 1] ?? null
  }

  function getEnabledItems(items: readonly Ui5ComboBoxItem[] = options.getItems()) {
    return items.filter(item => getItemProperty(item, 'enabled') !== false)
  }

  function getItemByKey(key: string) {
    return findItem('key', key)
  }

  function setFilterFunction(filter?: Ui5ComboBoxFilterFunction | null) {
    if (filter == null)
      filterFunction = null
    else if (typeof filter === 'function')
      filterFunction = filter
  }

  function getFilterFunction() {
    return filterFunction
  }

  function matchesFilter(value: string | undefined, item: Ui5ComboBoxItem) {
    return filterFunction ? filterFunction(value, item) : true
  }

  function showItems(filter?: Ui5ComboBoxFilterFunction) {
    if (options.isEnabled?.() === false || options.isEditable?.() === false)
      return

    itemsShownWithFilter = true
    const previousFilter = filterFunction
    const showItemsFilter = filter ?? (() => true)

    loadItems(() => {
      if (!options.getItems().length || !options.openPicker)
        return

      filterFunction = showItemsFilter
      try {
        options.applyShowItemsFilters?.()
        options.openPicker(showItemsFilter)
      }
      finally {
        filterFunction = previousFilter
      }
    }, { name: 'showItems' })
  }

  function getItemsShownWithFilter() {
    return itemsShownWithFilter
  }

  function loadItems(callback?: () => void, loadOptions: Ui5ComboBoxBaseLoadItemsOptions = {}) {
    if (!options.hasLoadItemsListeners() || options.getItems().length > 0) {
      callback?.call(options.getControl?.())
      return
    }

    if (!processingLoadItemsEvent) {
      initialBusyState = options.getBusy?.()
      initialBusyIndicatorDelay = options.getBusyIndicatorDelay?.()
    }

    if (callback)
      loadItemsQueue.push({ action: callback, name: loadOptions.name })

    if (callback && loadOptions.busyIndicator !== false && loadItemsBusyTimer === undefined && options.setBusy) {
      loadItemsBusyTimer = setTimeout(() => {
        options.setBusyIndicatorDelay?.(0)
        options.setBusy?.(true)
      }, Math.max(0, loadOptions.busyIndicatorDelay ?? 300))
    }

    if (!processingLoadItemsEvent) {
      processingLoadItemsEvent = true
      options.fireLoadItems()
    }
  }

  function onItemsLoaded() {
    processingLoadItemsEvent = false
    restoreBusyState()
    while (loadItemsQueue.length) {
      const message = loadItemsQueue.shift()!
      const nextMessage = loadItemsQueue[0]
      if (message.name === 'input' && nextMessage?.name === 'input')
        continue
      message.action.call(options.getControl?.())
    }
  }

  function cancelLoadItems() {
    restoreBusyState()
    loadItemsQueue.length = 0
    processingLoadItemsEvent = false
  }

  return {
    findItem,
    getEnabledItems,
    getFilterFunction,
    getFirstItem,
    getItemAt,
    getItemByKey,
    getLastItem,
    getItemsShownWithFilter,
    loadItems,
    cancelLoadItems,
    matchesFilter,
    onItemsLoaded,
    setFilterFunction,
    showItems,
  }
}

/** SAPUI5 1.153.0 metadata for the abstract sap.m.ComboBoxBase class. */
export const ui5ComboBoxBaseMetadata = createMetadata(
  'sap.m.ComboBoxBase',
  'sap.m',
  ui5ComboBoxTextFieldMetadata,
  {
    showSecondaryValues: { name: 'showSecondaryValues', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.60' },
    open: { name: 'open', type: 'boolean', defaultValue: false, visibility: 'hidden', deprecatedSince: '1.110' },
    showClearIcon: { name: 'showClearIcon', type: 'boolean', defaultValue: false, since: '1.96' },
    effectiveShowClearIcon: { name: 'effectiveShowClearIcon', type: 'boolean', defaultValue: false, visibility: 'hidden' },
    maxPickerHeight: { name: 'maxPickerHeight', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension', since: '1.150' },
  },
  {
    items: { name: 'items', type: 'sap.ui.core.Item', multiple: true, singularName: 'item', bindable: true },
    picker: { name: 'picker', type: 'sap.ui.core.PopupInterface', multiple: false, visibility: 'hidden' },
  },
  {},
  {
    loadItems: { name: 'loadItems', type: 'sap.m.ComboBoxBase.LoadItemsEvent' },
  },
  {},
  [
    'getItems',
    'addItem',
    'insertItem',
    'removeItem',
    'removeAllItems',
    'destroyItems',
    'getModel',
    'setModel',
    'hasModel',
    'getOwnModels',
    'getBindingContext',
    'setBindingContext',
    'getBindingContextPath',
    'getBinding',
    'getBindingInfo',
    'isBound',
    'bindItems',
    'bindAggregation',
    'unbindItems',
    'unbindAggregation',
    'setFilterFunction',
    'setValue',
    'getItemAt',
    'getFirstItem',
    'getLastItem',
    'getEnabledItems',
    'getItemByKey',
    'isOpen',
    'close',
    'showItems',
  ],
  { stereotype: 'control', abstract: true, defaultAggregationName: 'items' },
)
