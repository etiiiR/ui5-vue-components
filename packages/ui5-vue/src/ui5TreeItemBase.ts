import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ListMode } from './ui5ListBase'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'

export interface Ui5TreeItemContext {
  level?: number
  deepestLevel?: number
  leaf?: boolean
  expanded?: boolean
  tree?: unknown
  context?: unknown
  modelName?: string
  parentContext?: unknown
  parentItem?: unknown
  resolveParentItem?: () => unknown
  mode?: Ui5ListMode
  includeItemInSelection?: boolean
  informSelectedChange?: (selected: boolean) => void
}

/** Vue adapter context supplied by the Ui5Tree container. */
export interface Ui5TreeItemBaseProps extends Ui5ListItemBaseProps {
  treeContext?: Ui5TreeItemContext | null
  level?: number
  leaf?: boolean
  expanded?: boolean
}

export interface Ui5TreeItemBasePublicApi {
  getTree: () => unknown
  getList: () => unknown
  getItemNodeContext: () => unknown
  getParentNode: () => unknown
  getParentNodeContext: () => unknown
  isLeaf: () => boolean
  isTopLevel: () => boolean
  getLevel: () => number | undefined
  getExpanded: () => boolean
  getPadding: () => number
  informTree: (eventName: string, expanded?: boolean) => unknown
  /** ACC_CTR_TYPE_TREEITEM */
  getAccessibilityType: () => string
}

export function getTreeItemBindingContext(tree: Ui5TreeItemContext | null | undefined, modelName?: string): Ui5ModelBindingContext | undefined {
  const context = tree?.context
  const name = (value?: string) => value === 'default' ? '' : value ?? ''
  return name(tree?.modelName) === name(modelName) && context && typeof context === 'object' && 'getPath' in context && typeof context.getPath === 'function'
    ? context as Ui5ModelBindingContext
    : undefined
}

export function getTreeItemIndentation(level: number | undefined, deepestLevel = 0) {
  const indentationFactor = [0, 1.5, 1, 0.5, 0.5, 0.5, 0.25][Math.min(Math.max(0, deepestLevel), 6)] ?? 0
  return Math.max(0, level ?? 0) * indentationFactor
}

/** Move focus to the visible parent tree item, as sap.m.TreeItemBase does for ArrowLeft. */
export function focusParentTreeItem(item: HTMLElement) {
  const tree = item.closest<HTMLElement>('[role="tree"]')
  const currentLevel = Number(item.getAttribute('aria-level'))
  if (!tree || !Number.isFinite(currentLevel) || currentLevel <= 1)
    return null

  const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]')]
  const itemIndex = items.indexOf(item)
  for (let index = itemIndex - 1; index >= 0; index--) {
    if (Number(items[index]?.getAttribute('aria-level')) === currentLevel - 1) {
      items[index]?.focus()
      return items[index] ?? null
    }
  }
  return null
}

/** Move tree keyboard focus through the currently rendered, visible items. */
export function focusAdjacentTreeItem(item: HTMLElement, offset: number) {
  const tree = item.closest<HTMLElement>('[role="tree"]')
  if (!tree)
    return null

  const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]')]
  const itemIndex = items.indexOf(item)
  const next = items[itemIndex + offset]
  next?.focus()
  return next ?? null
}

/** Move tree keyboard focus to the first or last currently rendered item. */
export function focusTreeItemAtBoundary(item: HTMLElement, end = false) {
  const tree = item.closest<HTMLElement>('[role="tree"]')
  if (!tree)
    return null

  const items = tree.querySelectorAll<HTMLElement>('[role="treeitem"][aria-level]')
  const target = items[end ? items.length - 1 : 0]
  target?.focus()
  return target ?? null
}

export interface Ui5TreeItemBaseKeyboardState {
  leaf: boolean
  expanded: boolean
  topLevel: boolean
  informTree: (eventName: 'ExpanderPressed', expanded: boolean) => void
}

/**
 * Keyboard handling of sap.m.TreeItemBase (onsapplus/onsapminus/onsapright/onsapleft/onsapbackspace)
 * plus the tree's item navigation. Events from content controls (srcControl !== item) are ignored,
 * except for plus/minus which UI5 handles without that check. Returns true when the key was handled.
 */
export function handleUi5TreeItemBaseKeydown(event: KeyboardEvent, state: Ui5TreeItemBaseKeyboardState) {
  const item = event.currentTarget as HTMLElement
  if (event.key === '+') {
    state.informTree('ExpanderPressed', true)
    return true
  }
  if (event.key === '-') {
    state.informTree('ExpanderPressed', false)
    return true
  }
  if (event.target !== item)
    return false
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      event.preventDefault()
      focusAdjacentTreeItem(item, event.key === 'ArrowDown' ? 1 : -1)
      return true
    case 'Home':
    case 'End':
      event.preventDefault()
      focusTreeItemAtBoundary(item, event.key === 'End')
      return true
    case 'ArrowRight':
      if (state.leaf)
        return true
      event.preventDefault()
      if (!state.expanded)
        state.informTree('ExpanderPressed', true)
      else
        focusAdjacentTreeItem(item, 1)
      return true
    case 'ArrowLeft':
      if (state.topLevel && !state.expanded)
        return true
      event.preventDefault()
      if (!state.leaf && state.expanded)
        state.informTree('ExpanderPressed', false)
      else
        focusParentTreeItem(item)
      return true
    case 'Backspace':
      if (!state.topLevel)
        focusParentTreeItem(item)
      return true
    default:
      return false
  }
}
