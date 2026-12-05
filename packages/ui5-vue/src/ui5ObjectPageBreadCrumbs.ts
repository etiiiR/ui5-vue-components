/** sap.uxap.BreadCrumbs helpers (SAPUI5 1.153.0). */

/** BreadCrumbs.PAGEUP_AND_PAGEDOWN_JUMP_SIZE */
export const UI5_BREAD_CRUMBS_PAGE_JUMP = 5

/** A link of the trail as the overflow Select and the keyboard handling see it. */
export interface Ui5BreadCrumbsLinkInfo {
  id: string
  text: string
  href?: string | null
  target?: string | null
}

/** BreadCrumbs#_getOverflowSelect: the current location first, then the links from the nearest to the root. */
export function ui5BreadCrumbsOverflowItems(links: readonly Ui5BreadCrumbsLinkInfo[], currentLocation?: { id: string, text: string }) {
  const items = [...links].reverse().map(link => ({ key: link.id, text: link.text }))
  if (currentLocation)
    items.unshift({ key: currentLocation.id, text: currentLocation.text })
  return items
}

/**
 * The item index that a navigation key moves the focus to (sap.ui.core.delegate.ItemNavigation without cycling, plus
 * BreadCrumbs#_handlePageKeys), or undefined when the key is not handled.
 */
export function ui5BreadCrumbsNavigationIndex(key: string, current: number, count: number, rtl = false): number | undefined {
  if (count === 0)
    return undefined
  const last = count - 1
  switch (key) {
    case 'ArrowLeft':
      return rtl ? Math.min(current + 1, last) : Math.max(current - 1, 0)
    case 'ArrowRight':
      return rtl ? Math.max(current - 1, 0) : Math.min(current + 1, last)
    case 'ArrowUp':
      return Math.max(current - 1, 0)
    case 'ArrowDown':
      return Math.min(current + 1, last)
    case 'Home':
      return 0
    case 'End':
      return last
    case 'PageUp':
    case 'PageDown': {
      // BreadCrumbs#_handlePageKeys: index 0 counts as "no next index" and falls back to the first / last item.
      const next = key === 'PageDown' ? current + UI5_BREAD_CRUMBS_PAGE_JUMP : current - UI5_BREAD_CRUMBS_PAGE_JUMP
      return next && next >= 0 && next <= last ? next : key === 'PageDown' ? last : 0
    }
    default:
      return undefined
  }
}
