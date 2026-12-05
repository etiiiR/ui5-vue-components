export type Ui5ColumnMenuSortOrder = 'None' | 'Ascending' | 'Descending'

export interface Ui5ColumnMenuQuickSortItem {
  key: string
  label: string
  sortOrder?: Ui5ColumnMenuSortOrder
}

export interface Ui5ColumnMenuQuickGroupItem {
  key: string
  label: string
  grouped?: boolean
}

export interface Ui5ColumnMenuQuickTotalItem {
  key: string
  label: string
  totaled?: boolean
}

export interface Ui5ColumnMenuTotalEvent { key: string, totaled: boolean }

/** A column menu item (Item / ActionItem): shown under "More Column Settings"; `content` is the item panel (slot `item-<key>`). */
export interface Ui5ColumnMenuItem {
  key: string
  label: string
  icon?: string
  visible?: boolean
}

export interface Ui5ColumnMenuSortEvent { key: string, sortOrder: Ui5ColumnMenuSortOrder }
export interface Ui5ColumnMenuGroupEvent { key: string, grouped: boolean }

/** The icon of a sort order in the QuickSort segmented button (none, ascending, descending). */
export function ui5ColumnMenuSortIcon(order: Ui5ColumnMenuSortOrder): string {
  return order === 'Ascending' ? 'sap-icon://sort-ascending' : order === 'Descending' ? 'sap-icon://sort-descending' : 'sap-icon://decline'
}

/** QuickSort: the next sort order after the user picks `order` (picking the active one keeps it). */
export function ui5ColumnMenuNextSort(items: readonly Ui5ColumnMenuQuickSortItem[], key: string, order: Ui5ColumnMenuSortOrder): Ui5ColumnMenuQuickSortItem[] {
  // A sort order applies to a single item at a time: choosing an order on one item resets the others.
  return items.map(item => ({ ...item, sortOrder: item.key === key ? order : order === 'None' ? item.sortOrder ?? 'None' : 'None' }))
}

/** A generic quick action (QuickAction / QuickActionBase): a labelled row in the "Options" section whose control is the slot `quick-<key>`. */
export interface Ui5ColumnMenuQuickAction {
  key: string
  label: string
  /** The section title; quick actions of the same category share one list (default "Options"). */
  category?: string
  visible?: boolean
}

/** The quick actions grouped by category in first-seen order. */
export function ui5ColumnMenuQuickActionGroups(actions: readonly Ui5ColumnMenuQuickAction[], defaultCategory = 'Options'): Array<{ category: string, actions: Ui5ColumnMenuQuickAction[] }> {
  const groups: Array<{ category: string, actions: Ui5ColumnMenuQuickAction[] }> = []
  for (const action of actions) {
    if (action.visible === false)
      continue
    const category = action.category ?? defaultCategory
    const group = groups.find(entry => entry.category === category)
    if (group)
      group.actions.push(action)
    else
      groups.push({ category, actions: [action] })
  }
  return groups
}
