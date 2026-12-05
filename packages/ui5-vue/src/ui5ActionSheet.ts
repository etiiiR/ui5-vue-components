/** sap.m.ActionSheet helpers (SAPUI5 1.153.0). */

/** ItemNavigation page size of the ActionSheet (ActionSheet#_setItemNavigation). */
export const UI5_ACTION_SHEET_PAGE_SIZE = 5

/** A button of the sheet as the renderer and the keyboard handling see it. */
export interface Ui5ActionSheetButtonInfo {
  id: string
  icon: string
  visible: boolean
  enabled: boolean
  type: string
}

/** ActionSheet#_preProcessActionButton: everything but Accept and Reject becomes Transparent. */
export function ui5ActionSheetButtonType(type: string) {
  return type === 'Accept' || type === 'Reject' ? type : 'Transparent'
}

/**
 * The item index a key moves the focus to (sap.ui.core.delegate.ItemNavigation without cycling, page size 5, next /
 * previous disabled with Alt or Meta), or undefined when the key is not handled.
 */
export function ui5ActionSheetNavigationIndex(event: Pick<KeyboardEvent, 'key' | 'altKey' | 'metaKey'>, current: number, count: number, rtl = false): number | undefined {
  if (count === 0)
    return undefined
  const last = count - 1
  const modified = event.altKey || event.metaKey
  switch (event.key) {
    case 'ArrowUp':
      return modified ? undefined : Math.max(current - 1, 0)
    case 'ArrowDown':
      return modified ? undefined : Math.min(current + 1, last)
    case 'ArrowLeft':
      return modified ? undefined : rtl ? Math.min(current + 1, last) : Math.max(current - 1, 0)
    case 'ArrowRight':
      return modified ? undefined : rtl ? Math.max(current - 1, 0) : Math.min(current + 1, last)
    case 'Home':
      return 0
    case 'End':
      return last
    case 'PageUp':
      return Math.max(current - UI5_ACTION_SHEET_PAGE_SIZE, 0)
    case 'PageDown':
      return Math.min(current + UI5_ACTION_SHEET_PAGE_SIZE, last)
    default:
      return undefined
  }
}
