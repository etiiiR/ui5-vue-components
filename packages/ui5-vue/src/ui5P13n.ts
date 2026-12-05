/**
 * Compatibility layer for the legacy public sap.m.P13n* API (SAPUI5 1.153): P13nItem, P13nColumnsItem, the P13nPanel
 * contract, the P13nColumnsPanel state machine and the P13nDialog payload / validation flow, as typed, UI-free code.
 *
 * @deprecated P13nDialog since 1.98 (use sap.m.p13n.Popup), P13nSortPanel since 1.98 (sap.m.p13n.SortPanel), P13nPanel since
 * 1.124 (the artifacts in sap.m.p13n); sap.ui.mdc (Ui5FilterBar adapt filters) is the strategic replacement.
 */
export interface Ui5P13nItem {
  columnKey: string
  text?: string
  tooltip?: string
  visible?: boolean | null
  type?: string
  precision?: string | null
  scale?: string | null
  maxLength?: string | null
  isDefault?: boolean
  values?: unknown[] | null
}

/** sap.m.P13nColumnsItem: undefined properties mean "not set by the consumer". */
export interface Ui5P13nColumnsItem {
  columnKey: string
  index?: number
  visible?: boolean
  width?: string
  total?: boolean
}

export type Ui5P13nMessageType = 'Error' | 'Warning' | 'Information' | 'Success' | 'None'
/** A result of the validationExecutor: the panels it concerns, the column and the message. */
export interface Ui5P13nValidationMessage { panelTypes?: string[], columnKey?: string, messageType?: Ui5P13nMessageType, messageText?: string }
export type Ui5P13nValidationExecutor = (payload: Record<string, unknown>) => Promise<Ui5P13nValidationMessage[]>

/** The P13nPanel contract every panel implements (abstract sap.m.P13nPanel). */
export interface Ui5P13nPanel {
  type: string
  title?: string
  titleLarge?: string
  verticalScrolling?: boolean
  getOkPayload: () => unknown
  getResetPayload: () => unknown
  /** P13nPanel#onBeforeNavigationFrom: false blocks the navigation (and shows the validation dialog on OK). */
  onBeforeNavigationFrom?: () => boolean
  onAfterNavigationFrom?: () => void
  beforeNavigationTo?: () => void
}

export interface Ui5P13nColumnsPanelItem {
  columnKey: string
  text: string
  tooltip?: string
  /** Shown in the (filtered) list. */
  visible: boolean
  persistentSelected: boolean
  persistentIndex: number
  width?: string
  total?: boolean
}

export interface Ui5P13nChangeColumnsItemsEvent {
  newItems: Ui5P13nColumnsItem[]
  existingItems: Ui5P13nColumnsItem[]
  items: Ui5P13nColumnsItem[]
}

export interface Ui5P13nColumnsPanelOkPayload {
  tableItems: Ui5P13nColumnsItem[]
  tableItemsChanged: boolean
  selectedItems: Array<{ columnKey: string }>
}

function compareText(a: string, b: string, locale?: string) {
  try {
    return new Intl.Collator(locale, { numeric: true }).compare(a, b)
  }
  catch {
    return a.localeCompare(b, locale, { numeric: true })
  }
}

/** The state of sap.m.P13nColumnsPanel (the internal JSON model): selection, order, search and "show selected". */
export class Ui5P13nColumnsPanelModel {
  items: Ui5P13nColumnsPanelItem[] = []
  searchText = ''
  showSelectedOnly = false
  tableItemsChanged = false
  /** The marked (focused) row for the move buttons. */
  markedColumnKey: string | null = null
  visibleItemsThreshold = -1

  constructor(private readonly locale?: string) {}

  /** P13nColumnsPanel#_updateInternalModel: the items with the consumer's columnsItems (index, visible, width, total) applied. */
  load(items: Ui5P13nItem[], columnsItems: Ui5P13nColumnsItem[] = []) {
    const old = this.items
    this.items = items.map(item => ({
      columnKey: item.columnKey,
      text: item.text ?? '',
      tooltip: item.tooltip,
      visible: true,
      persistentIndex: -1,
      persistentSelected: item.visible === true,
      width: undefined,
      total: undefined,
    }))
    for (const columnsItem of columnsItems) {
      const model = this.find(columnsItem.columnKey)
      if (!model)
        continue
      if (columnsItem.index !== undefined)
        model.persistentIndex = columnsItem.index
      if (columnsItem.visible !== undefined)
        model.persistentSelected = columnsItem.visible
      if (columnsItem.width !== undefined)
        model.width = columnsItem.width
      if (columnsItem.total !== undefined)
        model.total = columnsItem.total
    }
    this.applyFilters()
    this.sortByPersistentIndex()
    if (old.length !== this.items.length || old.some((o, i) => o.columnKey !== this.items[i]?.columnKey))
      this.tableItemsChanged = true
  }

  find(columnKey: string) {
    return this.items.find(item => item.columnKey === columnKey)
  }

  get countOfItems() {
    return this.items.length
  }

  get countOfSelectedItems() {
    return this.items.filter(item => item.persistentSelected).length
  }

  get visibleItems() {
    return this.items.filter(item => item.visible)
  }

  /** P13nColumnsPanel#_sortModelItemsByPersistentIndex: selected first by index, the others by text. */
  sortByPersistentIndex() {
    const local = new Map(this.items.map((item, index) => [item, index]))
    this.items.sort((a, b) => {
      if (a.persistentSelected && !b.persistentSelected)
        return -1
      if (!a.persistentSelected && b.persistentSelected)
        return 1
      if (a.persistentSelected && b.persistentSelected) {
        if (a.persistentIndex > -1 && a.persistentIndex < b.persistentIndex)
          return -1
        if (b.persistentIndex > -1 && a.persistentIndex > b.persistentIndex)
          return 1
        return local.get(a)! - local.get(b)!
      }
      return compareText(a.text, b.text, this.locale)
    })
  }

  /** #_switchVisibilityOfUnselectedModelItems and #_filterModelItemsBySearchText. */
  applyFilters() {
    for (const item of this.items)
      item.visible = item.persistentSelected || !this.showSelectedOnly
    const text = this.searchText.trim()
    if (text) {
      const needle = text.toLowerCase()
      for (const item of this.items.filter(entry => entry.visible))
        item.visible = item.text.toLowerCase().includes(needle) || (item.tooltip ?? '').toLowerCase().includes(needle)
    }
  }

  setSearchText(text: string) {
    this.searchText = text
    this.applyFilters()
  }

  setShowSelectedOnly(value: boolean) {
    this.showSelectedOnly = value
    this.applyFilters()
  }

  /** #_updateModelItemsPersistentIndex */
  private updatePersistentIndexes() {
    let index = -1
    for (const item of this.items) {
      item.persistentIndex = -1
      if (item.persistentSelected)
        item.persistentIndex = ++index
    }
  }

  /** Selecting or deselecting rows (#_selectTableItem): fires changeColumnsItems. */
  setSelected(columnKey: string, selected: boolean): Ui5P13nChangeColumnsItemsEvent | null {
    const item = this.find(columnKey)
    if (!item || item.persistentSelected === selected)
      return null
    item.persistentSelected = selected
    this.updatePersistentIndexes()
    this.tableItemsChanged = true
    return this.changeEvent()
  }

  selectAll(selected: boolean) {
    for (const item of this.visibleItems)
      item.persistentSelected = selected
    this.updatePersistentIndexes()
    this.tableItemsChanged = true
    return this.changeEvent()
  }

  /** #_moveModelItems: false for an out-of-range move. */
  move(from: number, to: number): Ui5P13nChangeColumnsItemsEvent | null {
    if (from < 0 || to < 0 || from > this.items.length - 1 || to > this.items.length - 1)
      return null
    const [moved] = this.items.splice(from, 1)
    this.items.splice(to, 0, moved!)
    this.updatePersistentIndexes()
    this.tableItemsChanged = true
    return this.changeEvent()
  }

  /** The move buttons act on the marked row within the visible rows (top, up, down, bottom). */
  moveMarked(direction: 'top' | 'up' | 'down' | 'bottom') {
    const visible = this.visibleItems
    const marked = visible.findIndex(item => item.columnKey === this.markedColumnKey)
    if (marked < 0)
      return null
    const target = { top: 0, up: marked - 1, down: marked + 1, bottom: visible.length - 1 }[direction]
    const targetItem = visible[target]
    if (!targetItem)
      return null
    return this.move(this.items.indexOf(visible[marked]!), this.items.indexOf(targetItem))
  }

  /** The `top` / `up` buttons are disabled on the first visible row, `down` / `bottom` on the last. */
  moveEnabled() {
    const visible = this.visibleItems
    const marked = visible.findIndex(item => item.columnKey === this.markedColumnKey)
    return { up: marked > 0, down: marked >= 0 && marked < visible.length - 1 }
  }

  private toColumnsItem(item: Ui5P13nColumnsPanelItem): Ui5P13nColumnsItem {
    return { columnKey: item.columnKey, visible: item.persistentSelected, index: item.persistentIndex === -1 ? undefined : item.persistentIndex, width: item.width, total: item.total }
  }

  /** #_fireChangeColumnsItems (the consumer's existing columnsItems are told apart by `existing`). */
  changeEvent(existing: readonly string[] = []): Ui5P13nChangeColumnsItemsEvent {
    const items = this.items.map(item => this.toColumnsItem(item))
    return { newItems: items.filter(item => !existing.includes(item.columnKey)), existingItems: items.filter(item => existing.includes(item.columnKey)), items }
  }

  /** #getOkPayload */
  getOkPayload(): Ui5P13nColumnsPanelOkPayload {
    return {
      tableItems: this.items.map(item => this.toColumnsItem(item)),
      tableItemsChanged: this.tableItemsChanged,
      selectedItems: this.items.filter(item => item.persistentSelected).map(item => ({ columnKey: item.columnKey })),
    }
  }

  /** #onBeforeNavigationFrom: false when more columns are selected than the threshold allows. */
  onBeforeNavigationFrom() {
    return !(this.visibleItemsThreshold !== -1 && this.countOfSelectedItems > this.visibleItemsThreshold)
  }
}

export interface Ui5P13nDialogOptions {
  panels: Ui5P13nPanel[]
  initialVisiblePanelType?: string | null
  validationExecutor?: Ui5P13nValidationExecutor | null
}

export interface Ui5P13nDialogOkResult {
  /** Fired with the payload, or undefined when a validation message / blocked panel needs the user's decision. */
  payload: Record<string, unknown>
  failedPanelTypes: string[]
  validationMessages: Ui5P13nValidationMessage[]
  accepted: boolean
}

/** The state and flows of sap.m.P13nDialog: the visible panel, the payload of all panels, OK validation and Reset. */
export class Ui5P13nDialogModel {
  visiblePanelType: string | undefined

  constructor(public options: Ui5P13nDialogOptions) {
    this.visiblePanelType = this.determineInitialPanel()
  }

  /** #_determineInitialVisiblePanel: the initialVisiblePanelType when a panel has it, else the first panel. */
  determineInitialPanel() {
    const { panels, initialVisiblePanelType } = this.options
    if (initialVisiblePanelType && panels.some(panel => panel.type === initialVisiblePanelType))
      return initialVisiblePanelType
    return panels[0]?.type
  }

  get visiblePanel() {
    return this.options.panels.find(panel => panel.type === this.visiblePanelType)
  }

  /** #_switchPanel: the panel's beforeNavigationTo hook runs. */
  switchTo(type: string) {
    const panel = this.options.panels.find(entry => entry.type === type)
    if (!panel)
      return false
    this.visiblePanelType = type
    panel.beforeNavigationTo?.()
    return true
  }

  /** #_getPayloadOfPanels */
  getPayload(): Record<string, unknown> {
    return Object.fromEntries(this.options.panels.map(panel => [panel.type, panel.getOkPayload()]))
  }

  /** #_createOKButton: runs onBeforeNavigationFrom and the validation executor; accepted when nothing failed. */
  async ok(): Promise<Ui5P13nDialogOkResult> {
    const payload = this.getPayload()
    const failedPanelTypes = this.options.panels.filter(panel => panel.onBeforeNavigationFrom && !panel.onBeforeNavigationFrom()).map(panel => panel.type)
    const validationMessages = this.options.validationExecutor ? await this.options.validationExecutor(payload) : []
    return { payload, failedPanelTypes, validationMessages, accepted: !failedPanelTypes.length && !validationMessages.length }
  }

  /** The user chose to ignore the validation dialog: failed panels get onAfterNavigationFrom, then the OK fires. */
  ignoreValidation(result: Ui5P13nDialogOkResult) {
    for (const panel of this.options.panels) {
      if (result.failedPanelTypes.includes(panel.type))
        panel.onAfterNavigationFrom?.()
    }
    return result.payload
  }

  /** #_createResetButton: the reset payload per panel type. */
  reset(): Record<string, unknown> {
    return Object.fromEntries(this.options.panels.map(panel => [panel.type, panel.getResetPayload()]))
  }

  /** #_distributeValidationResult: the messages per panel type, without the panel types. */
  static distributeValidation(messages: Ui5P13nValidationMessage[]) {
    const result: Record<string, Array<Pick<Ui5P13nValidationMessage, 'columnKey' | 'messageType' | 'messageText'>>> = {}
    for (const message of messages) {
      for (const type of message.panelTypes ?? [])
        (result[type] ??= []).push({ columnKey: message.columnKey, messageType: message.messageType, messageText: message.messageText })
    }
    return result
  }

  /**
   * #_prepareMessages: a blocked filter or columns panel adds its own warning, duplicated texts keep the last one, and the
   * result is split into warnings and errors (the validation dialog lists them).
   */
  static prepareMessages(failedPanelTypes: string[], validation: Ui5P13nValidationMessage[], texts: { filterValidation: string, columnsThreshold: string }) {
    const all = [...validation]
    for (const type of failedPanelTypes) {
      if (type === 'filter')
        all.push({ messageType: 'Warning', messageText: texts.filterValidation })
      else if (type === 'columns')
        all.push({ messageType: 'Warning', messageText: texts.columnsThreshold })
    }
    const unique = all.filter((message, index) => !all.slice(index + 1).some(other => other.messageText === message.messageText))
    return { warnings: unique.filter(message => message.messageType === 'Warning'), errors: unique.filter(message => message.messageType === 'Error') }
  }
}

export interface Ui5P13nCondition {
  key: string
  keyField: string
  operation: string
  value1?: unknown
  value2?: unknown
  exclude?: boolean
  showIfGrouped?: boolean
}

export interface Ui5P13nConditionField extends Ui5P13nItem {
  operations?: readonly string[]
}

export interface Ui5P13nConditionChange {
  operation: 'add' | 'update' | 'remove'
  key: string
  index: number
  condition: Ui5P13nCondition
}

export const ui5P13nConditionOperations: Readonly<Record<string, string>> = {
  BT: 'between',
  NotBT: 'not between',
  EQ: 'equal to',
  NotEQ: 'not equal to',
  Contains: 'contains',
  NotContains: 'does not contain',
  GT: 'greater than',
  GE: 'greater than or equal to',
  LT: 'less than',
  LE: 'less than or equal to',
  StartsWith: 'starts with',
  EndsWith: 'ends with',
  Empty: 'empty',
  NotEmpty: 'not empty',
  Initial: 'initial',
  Ascending: 'Ascending',
  Descending: 'Descending',
  GroupAscending: 'Ascending',
  GroupDescending: 'Descending',
}

export const ui5P13nSortOperations = ['Ascending', 'Descending']
export const ui5P13nGroupOperations = ['GroupAscending', 'GroupDescending']
export const ui5P13nFilterOperations = ['EQ', 'BT', 'Contains', 'StartsWith', 'EndsWith', 'GT', 'GE', 'LT', 'LE', 'Empty', 'NotEmpty']
const operationsWithoutValue = new Set([...ui5P13nSortOperations, ...ui5P13nGroupOperations, 'Empty', 'NotEmpty', 'Initial'])

export function ui5P13nConditionValueCount(operation: string) {
  return operationsWithoutValue.has(operation) ? 0 : operation === 'BT' || operation === 'NotBT' ? 2 : 1
}

export function validateUi5P13nCondition(condition: Ui5P13nCondition, fields: readonly Ui5P13nConditionField[], operations: readonly string[]) {
  const field = fields.find(field => field.columnKey === condition.keyField)
  if (!field || !(field.operations ?? operations).includes(condition.operation))
    return false
  const count = ui5P13nConditionValueCount(condition.operation)
  return [condition.value1, condition.value2].slice(0, count).every((value) => {
    if (value == null || (typeof value === 'string' && !value.trim()))
      return false
    if (/^(?:numeric|number|decimal|int|float|double)$/i.test(field.type ?? ''))
      return Number.isFinite(Number(value))
    if (value instanceof Date)
      return Number.isFinite(value.getTime())
    return true
  })
}

export interface Ui5P13nDimMeasureItem extends Ui5P13nColumnsItem {
  role?: string
}

export interface Ui5P13nDimMeasureField extends Ui5P13nItem {
  aggregationRole?: 'Dimension' | 'Measure' | 'dimension' | 'measure'
  roles?: ReadonlyArray<{ key: string, text: string }>
}

export interface Ui5P13nDimMeasurePayload {
  chartTypeKey: string
  dimMeasureItems: Ui5P13nDimMeasureItem[]
}
