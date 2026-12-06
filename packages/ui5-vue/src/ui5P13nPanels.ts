/**
 * sap.m.p13n (SAPUI5 1.153): the public personalization popup and panels as typed, UI-free state models. BasePanel keeps the
 * `items` of the personalization state (sap.m.p13n.Item) and fires `change` with a reason; SelectionPanel, SortPanel,
 * GroupPanel and QueryPanel differ in the presence attribute (visible, sorted, grouped) and their query rows.
 */
import type { InjectionKey } from 'vue'

export type Ui5P13nChangeReason = 'Add' | 'Remove' | 'Move' | 'SelectAll' | 'DeselectAll' | 'RangeSelect' | 'SortOrder' | 'showifgrouped'

/** sap.m.p13n.Item (and SortItem / GroupItem): name, label and the presence flag of the panel. */
export interface Ui5P13nPanelItem {
  name: string
  label: string
  tooltip?: string
  visible?: boolean
  sorted?: boolean
  grouped?: boolean
  descending?: boolean
  showIfGrouped?: boolean
  position?: number
  /** sap.m.p13n.Item#active-like flags are kept as given. */
  [key: string]: unknown
}

export interface Ui5P13nChangeEvent {
  reason: Ui5P13nChangeReason
  item: Ui5P13nPanelItem | Ui5P13nPanelItem[] | undefined
}

export type Ui5P13nPresenceAttribute = 'visible' | 'sorted' | 'grouped'
export type Ui5P13nChangeListener = (event: Ui5P13nChangeEvent) => void

/** The state of sap.m.p13n.BasePanel. */
export class Ui5P13nBasePanelModel {
  items: Ui5P13nPanelItem[] = []
  enableReorder = true
  private listeners: Ui5P13nChangeListener[] = []
  /** The search text and the "show selected" filter of the visible list. */
  searchText = ''
  showSelectedOnly = false
  /** The selected row (the move buttons act on it). */
  selectedName: string | null = null

  constructor(public readonly presenceAttribute: Ui5P13nPresenceAttribute = 'visible') {}

  attachChange(listener: Ui5P13nChangeListener) {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(entry => entry !== listener)
    }
  }

  protected fire(event: Ui5P13nChangeEvent) {
    for (const listener of this.listeners)
      listener(event)
  }

  /** BasePanel#setP13nData */
  setP13nData(items: Ui5P13nPanelItem[]) {
    this.items = items.map(item => ({ ...item }))
    return this
  }

  /** BasePanel#getP13nData: the items, or only the present ones. */
  getP13nData(onlyActive = false) {
    return onlyActive ? this.items.filter(item => !!item[this.presenceAttribute]) : this.items
  }

  /** BasePanel#getItemByKey */
  getItemByKey(name: string) {
    return this.items.find(item => item.name === name)
  }

  /** The rows of the list after the search and the "show selected" filter. */
  get visibleItems() {
    const search = this.searchText.toLowerCase()
    return this.items.filter(item => (!this.showSelectedOnly || !!item[this.presenceAttribute]) && (!search || item.label.toLowerCase().includes(search)))
  }

  /** BasePanel#_selectTableItem for one row: toggles the presence and fires Add / Remove. */
  setPresence(name: string, present: boolean) {
    const item = this.getItemByKey(name)
    if (!item)
      return false
    item[this.presenceAttribute] = present
    this.selectedName = name
    this.fire({ reason: present ? 'Add' : 'Remove', item })
    return true
  }

  /**
   * BasePanel#_onSelectionChange for a selection change of the list: `changed` are the rows whose selection changed,
   * `selectAll` the header checkbox. SelectAll / DeselectAll act on the visible (filtered) rows; a filtered or partial change is a
   * RangeSelect; a single row is Add / Remove.
   */
  selectionChange(changed: string[], selected: boolean, options: { selectAll?: boolean, shiftKey?: boolean } = {}) {
    const visible = this.visibleItems
    let reason: Ui5P13nChangeReason | undefined
    if (options.selectAll)
      reason = 'SelectAll'
    else if (changed.length > 1 && !selected)
      reason = 'DeselectAll'
    else if (changed.length < visible.length && (changed.length > 1 || (changed.length >= 1 && options.shiftKey)))
      reason = 'RangeSelect'
    if (!reason) {
      const name = changed[0]
      return name ? this.setPresence(name, selected) : false
    }
    let affected: Ui5P13nPanelItem[]
    if (reason === 'SelectAll' || reason === 'DeselectAll') {
      affected = visible
      for (const item of affected)
        item[this.presenceAttribute] = reason === 'SelectAll'
      if (affected.length !== this.items.length)
        reason = 'RangeSelect'
    }
    else {
      affected = changed.map(name => this.getItemByKey(name)).filter((item): item is Ui5P13nPanelItem => !!item)
      for (const item of affected)
        item[this.presenceAttribute] = selected
    }
    this.fire({ reason, item: affected })
    return true
  }

  /** BasePanel#_moveTableItem: moves the row to the index within the visible rows; Move is not fired for the same place. */
  moveItem(name: string, newIndex: number) {
    const visible = this.visibleItems
    const item = this.getItemByKey(name)
    const target = visible[Math.min(Math.max(newIndex, 0), visible.length - 1)]
    if (!item || !target)
      return false
    const from = this.items.indexOf(item)
    const to = this.items.indexOf(target)
    if (from === to)
      return false
    this.items.splice(to, 0, this.items.splice(from, 1)[0]!)
    this.selectedName = name
    this.fire({ reason: 'Move', item })
    return true
  }

  /** BasePanel#_moveSelectedItem: "Up" / "Down" or an absolute index. */
  moveSelected(target: 'Up' | 'Down' | number) {
    const visible = this.visibleItems
    const index = visible.findIndex(item => item.name === this.selectedName)
    if (index < 0)
      return false
    const newIndex = typeof target === 'number' ? target : index + (target === 'Up' ? -1 : 1)
    return this.moveItem(this.selectedName!, newIndex)
  }

  /** BasePanel#_updateEnableOfMoveButtons: the selected row's neighbours. */
  moveButtonsEnabled() {
    const visible = this.visibleItems
    const index = visible.findIndex(item => item.name === this.selectedName)
    return { up: index > 0, down: index >= 0 && index < visible.length - 1 }
  }

  /** BasePanel#onReset: the search and the filters are cleared. */
  onReset() {
    this.searchText = ''
    this.showSelectedOnly = false
  }
}

/** sap.m.p13n.SelectionPanel#getSelectedFields */
export class Ui5P13nSelectionPanelModel extends Ui5P13nBasePanelModel {
  constructor() {
    super('visible')
  }

  getSelectedFields() {
    return this.getP13nData(true).map(item => item.name)
  }

  /** The "n of m" count of the visible rows (#_updateCount). */
  get selectedCount() {
    return this.visibleItems.filter(item => !!item.visible).length
  }
}

export interface Ui5P13nQueryRow { key: string }

/**
 * sap.m.p13n.QueryPanel: one row per present item, followed by an empty row to add the next one. Rows are added through
 * `addQueryRow`, which does nothing when every entry is used or the `queryLimit` (default -1: unlimited) is reached.
 */
export class Ui5P13nQueryPanelModel extends Ui5P13nBasePanelModel {
  rows: Ui5P13nQueryRow[] = []
  queryLimit = -1

  constructor(presenceAttribute: Ui5P13nPresenceAttribute) {
    super(presenceAttribute)
  }

  /** QueryPanel#_addQueryRow: false when no row was added. */
  addQueryRow(item?: Ui5P13nPanelItem) {
    const limited = this.queryLimit > -1
    const limitReached = this.queryLimit <= this.rows.length
    if ((limited && limitReached && !item) || this.allEntriesUsed())
      return false
    this.rows.push({ key: item?.name ?? '' })
    return true
  }

  /** QueryPanel#setP13nData: a row per present item (in the item order), then an empty row. */
  override setP13nData(items: Ui5P13nPanelItem[]) {
    super.setP13nData(items)
    this.rows = []
    if (!this.allEntriesUsed()) {
      this.rows = this.getP13nData(true).map(item => ({ key: item.name }))
      this.addQueryRow()
    }
    return this
  }

  /** QueryPanel#_allEntriesUsed */
  allEntriesUsed() {
    return this.items.every(item => !!item[this.presenceAttribute])
  }

  /** QueryPanel#_getAvailableItems: an item is enabled only when it is not queried yet or is the selected key of the row. */
  availableItems(rowIndex: number) {
    const selected = this.rows[rowIndex]?.key
    return this.items.map(item => ({ key: item.name, text: item.label, enabled: !item[this.presenceAttribute] || item.name === selected }))
  }

  /** QueryPanel#_updatePresence */
  protected updatePresence(name: string, present: boolean) {
    const item = this.getItemByKey(name)
    if (item)
      item[this.presenceAttribute] = present
    this.fire({ reason: present ? 'Add' : 'Remove', item })
  }

  /** QueryPanel#_selectKey: the previous key of the row is removed, the new one added, an empty row follows the last row. */
  selectKey(rowIndex: number, newKey: string) {
    const row = this.rows[rowIndex]
    if (!row)
      return false
    const isLastRow = rowIndex === this.rows.length - 1
    const oldKey = row.key
    if (oldKey)
      this.updatePresence(oldKey, false)
    row.key = newKey
    this.updatePresence(newKey, true)
    if (newKey !== '' && isLastRow)
      this.addQueryRow()
    return true
  }

  /** QueryPanel#_onRemoveRow: a new empty row is needed when it was the only row or the rows equal the present items. */
  removeRow(rowIndex: number) {
    const row = this.rows[rowIndex]
    if (!row)
      return false
    const newRowRequired = this.rows.length === 1 || this.rows.length === this.getP13nData(true).length
    this.rows.splice(rowIndex, 1)
    this.updatePresence(row.key, false)
    if (newRowRequired)
      this.addQueryRow()
    return true
  }

  /** The remove button of the last (empty) row is hidden (#_addQueryRow: only rows with a name show it). */
  removeVisible(rowIndex: number) {
    return !!this.rows[rowIndex]?.key
  }

  /** QueryPanel#_moveTableItem: the template (last, empty) row cannot be moved, nor beyond the query limit. */
  moveRow(from: number, to: number) {
    const row = this.rows[from]
    if (!row)
      return false
    const lastIndex = this.rows.length - 1
    const notTemplateRow = from !== lastIndex
    const limitReached = from === lastIndex && this.rows.length === this.queryLimit
    if (!((notTemplateRow || limitReached || this.allEntriesUsed()) && (this.queryLimit === -1 || to < this.queryLimit)))
      return false
    const [moved] = this.rows.splice(from, 1)
    this.rows.splice(Math.max(0, Math.min(to, this.rows.length)), 0, moved!)
    this.fire({ reason: 'Move', item: this.getItemByKey(moved!.key) })
    return true
  }
}

/** sap.m.p13n.SortPanel: sorted items with an order (ascending / descending). */
export class Ui5P13nSortPanelModel extends Ui5P13nQueryPanelModel {
  constructor() {
    super('sorted')
  }

  /** SortPanel#_changeOrder */
  changeOrder(name: string, descending: boolean) {
    const item = this.getItemByKey(name)
    if (!item)
      return false
    item.descending = descending
    this.fire({ reason: 'SortOrder', item })
    return true
  }

  /** SortPanel#_selectKey: after the key the current order of the row is applied (ascending for an empty key). */
  override selectKey(rowIndex: number, newKey: string, descending = false) {
    const ok = super.selectKey(rowIndex, newKey)
    if (ok && newKey)
      this.changeOrder(newKey, descending)
    return ok
  }
}

/** sap.m.p13n.GroupPanel: grouped items with "show field as column". */
export class Ui5P13nGroupPanelModel extends Ui5P13nQueryPanelModel {
  constructor() {
    super('grouped')
  }

  /** GroupPanel#_changeShowIfGrouped */
  changeShowIfGrouped(name: string, show: boolean) {
    const item = this.getItemByKey(name)
    if (!item)
      return false
    item.showIfGrouped = show
    this.fire({ reason: 'showifgrouped', item })
    return true
  }
}

export type Ui5P13nPopupMode = 'Dialog' | 'Popover'
export type Ui5P13nCloseReason = 'Ok' | 'Cancel' | 'Escape' | 'AutoClose'

export interface Ui5P13nPopupPanel {
  onReset?: () => void
  onBeforeClose?: (reason: Ui5P13nCloseReason) => void | Promise<void>
}

/** The state and flows of sap.m.p13n.Popup: open / close with the close reason, reset, validateBeforeClose. */
export class Ui5P13nPopupModel {
  mode: Ui5P13nPopupMode = 'Dialog'
  title = ''
  warningText = ''
  panels: Ui5P13nPopupPanel[] = []
  reset: (() => void) | null = null
  validateBeforeClose: (() => boolean | void | Promise<boolean | void>) | null = null
  isOpen = false
  resetEnabled = false
  activePanel: string | null = null
  closeReasons: Ui5P13nCloseReason[] = []
  private validationPending = false

  /** Popup#open: a Popover needs a source. */
  open(options: { source?: unknown, activePanel?: string, enableReset?: boolean } = {}) {
    if (!options.source && this.mode === 'Popover')
      throw new Error('Please provide a source control!')
    this.isOpen = true
    this.activePanel = options.activePanel ?? this.activePanel
    this.resetEnabled = !!options.enableReset
  }

  /** Popup#_resetPanels: the panels reset, then the consumer's reset function runs. */
  resetPanels() {
    for (const panel of this.panels)
      panel.onReset?.()
    this.reset?.()
  }

  /** Popup#_onClose: ignored while a validation is pending; a validation returning false keeps it open (only for Ok). */
  async close(reason: Ui5P13nCloseReason) {
    if (this.validationPending || !this.isOpen)
      return false
    if (this.validateBeforeClose && reason === 'Ok') {
      this.validationPending = true
      try {
        if (await this.validateBeforeClose() === false)
          return false
      }
      catch {
        // a failed validation must not trap the user in the dialog
      }
      finally {
        this.validationPending = false
      }
    }
    await Promise.all(this.panels.map(panel => panel.onBeforeClose?.(reason)))
    this.isOpen = false
    this.closeReasons.push(reason)
    return true
  }
}

/** The context a Ui5P13nPopup gives its panels: a panel registers its reset / before-close hooks (Popup#_resetPanels). */
export interface Ui5P13nPopupContext {
  registerPanel: (panel: Ui5P13nPopupPanel) => () => void
}
export const ui5P13nPopupContextKey: InjectionKey<Ui5P13nPopupContext> = Symbol('ui5P13nPopupContext')
