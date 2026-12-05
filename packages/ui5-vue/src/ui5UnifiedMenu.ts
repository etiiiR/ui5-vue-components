import type { VNodeChild } from 'vue'

export type Ui5UnifiedItemSelectionMode = 'None' | 'SingleSelect' | 'MultiSelect'
export type Ui5UnifiedMenuDock = 'BeginTop' | 'BeginCenter' | 'BeginBottom' | 'CenterTop' | 'CenterCenter' | 'CenterBottom' | 'EndTop' | 'EndCenter' | 'EndBottom'

/** sap.ui.unified.MenuItem */
export interface Ui5UnifiedMenuItem {
  kind?: 'item'
  id?: string
  text?: string
  icon?: string
  enabled?: boolean
  visible?: boolean
  startsSection?: boolean
  selected?: boolean
  shortcutText?: string
  tooltip?: string
  submenu?: Ui5UnifiedMenuEntry[]
  /** MenuItem#endContent (since 1.131): controls rendered at the end of the item (not with a submenu); Left / Right move the focus between them. */
  endContent?: () => VNodeChild
}

/** sap.ui.unified.MenuTextFieldItem */
export interface Ui5UnifiedMenuTextFieldItem {
  kind: 'textField'
  id?: string
  label?: string
  icon?: string
  value?: string
  valueState?: 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
  enabled?: boolean
  visible?: boolean
  startsSection?: boolean
  submenu?: Ui5UnifiedMenuEntry[]
}

/** sap.ui.unified.MenuItemGroup */
export interface Ui5UnifiedMenuGroup {
  kind: 'group'
  id?: string
  itemSelectionMode?: Ui5UnifiedItemSelectionMode
  items: Array<Ui5UnifiedMenuItem | Ui5UnifiedMenuTextFieldItem>
}

export type Ui5UnifiedMenuEntry = Ui5UnifiedMenuItem | Ui5UnifiedMenuTextFieldItem | Ui5UnifiedMenuGroup
export type Ui5UnifiedMenuLeaf = Ui5UnifiedMenuItem | Ui5UnifiedMenuTextFieldItem

export interface Ui5UnifiedMenuAnchor { x: number, y: number }

export interface Ui5UnifiedMenuProps {
  id?: string
  open?: boolean
  items?: Ui5UnifiedMenuEntry[]
  enabled?: boolean
  maxVisibleItems?: number
  pageSize?: number
  tooltip?: string | null
  ariaLabelledBy?: string[]
  /** The opener (element or point). */
  of?: HTMLElement | Ui5UnifiedMenuAnchor | null
  my?: Ui5UnifiedMenuDock
  at?: Ui5UnifiedMenuDock
  offset?: string
  /** Internal: a submenu (class sapUiSubmenu), its root menu id. */
  submenu?: boolean
  /** Internal: the id of the parent menu of a submenu. */
  submenuOf?: string
}

export interface Ui5UnifiedMenuItemSelectEvent { item: Ui5UnifiedMenuLeaf, id: string }
export interface Ui5UnifiedMenuTextChangeEvent { item: Ui5UnifiedMenuTextFieldItem, value: string }

export interface Ui5UnifiedMenuRow {
  entry: Ui5UnifiedMenuLeaf
  key: string
  group: Ui5UnifiedMenuGroup | null
  /** 1-based position among the visible items. */
  index: number
  separatorBefore: boolean
  groupStart: boolean
  groupEnd: boolean
}

/** MenuRenderer#renderItems: the visible items, the group wrappers and the separators. */
export function ui5UnifiedMenuRows(entries: Ui5UnifiedMenuEntry[], prefix = 'item'): Ui5UnifiedMenuRow[] {
  const flat: Array<{ entry: Ui5UnifiedMenuLeaf, key: string, group: Ui5UnifiedMenuGroup | null }> = []
  entries.forEach((entry, i) => {
    if (entry.kind === 'group')
      entry.items.forEach((item, j) => flat.push({ entry: item, key: item.id ?? `${prefix}-${i}-${j}`, group: entry }))
    else
      flat.push({ entry, key: entry.id ?? `${prefix}-${i}`, group: null })
  })
  const visible = flat.filter(row => row.entry.visible !== false)
  return visible.map((row, i) => {
    const previous = visible[i - 1]
    const next = visible[i + 1]
    return {
      ...row,
      index: i + 1,
      separatorBefore: i > 0 && (previous!.group !== row.group || !!row.entry.startsSection),
      groupStart: !!row.group && previous?.group !== row.group,
      groupEnd: !!row.group && next?.group !== row.group,
    }
  })
}

export function ui5UnifiedItemRole(mode: Ui5UnifiedItemSelectionMode) {
  return mode === 'SingleSelect' ? 'menuitemradio' : mode === 'MultiSelect' ? 'menuitemcheckbox' : 'menuitem'
}

/** MenuItemGroup selection: single select clears the others, multi select toggles. Returns the selected keys. */
export function ui5UnifiedToggleSelection(selected: ReadonlySet<string>, row: Ui5UnifiedMenuRow, rows: Ui5UnifiedMenuRow[]): Set<string> {
  const next = new Set(selected)
  const mode = row.group?.itemSelectionMode ?? 'None'
  if (mode === 'SingleSelect') {
    for (const other of rows) {
      if (other.group === row.group)
        next.delete(other.key)
    }
    next.add(row.key)
  }
  else if (mode === 'MultiSelect') {
    if (next.has(row.key))
      next.delete(row.key)
    else next.add(row.key)
  }
  return next
}

/** Popup dock point of a rectangle. */
export function ui5UnifiedDockPoint(rect: { left: number, top: number, width: number, height: number }, dock: Ui5UnifiedMenuDock, rtl = false) {
  const horizontal = dock.startsWith('Begin') ? (rtl ? 1 : 0) : dock.startsWith('Center') ? 0.5 : (rtl ? 0 : 1)
  const vertical = dock.endsWith('Top') ? 0 : dock.endsWith('Center') ? 0.5 : 1
  return { x: rect.left + rect.width * horizontal, y: rect.top + rect.height * vertical }
}

/** Menu#open: keeps the popup in the viewport (collision flipfit). */
export function ui5UnifiedMenuPosition(options: { size: { width: number, height: number }, anchor: { left: number, top: number, width: number, height: number }, my: Ui5UnifiedMenuDock, at: Ui5UnifiedMenuDock, offset?: { x: number, y: number }, viewport: { width: number, height: number }, rtl?: boolean }) {
  const at = ui5UnifiedDockPoint(options.anchor, options.at, options.rtl)
  const my = ui5UnifiedDockPoint({ left: 0, top: 0, ...options.size }, options.my, options.rtl)
  let left = at.x - my.x + (options.offset?.x ?? 0)
  let top = at.y - my.y + (options.offset?.y ?? 0)
  left = Math.max(0, Math.min(left, options.viewport.width - options.size.width))
  top = Math.max(0, Math.min(top, options.viewport.height - options.size.height))
  return { left, top }
}
