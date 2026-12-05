import type { Ui5IconTabItem } from './ui5IconTabHeader'

/** A tab of the overlay header (a `sap.m.IconTabHeader` item). */
export type SideLayoutOverlayTab = Ui5IconTabItem

/**
 * What the panel takes its vertical extent from:
 * - a CSS selector or an element: that element's top / bottom edge,
 * - `'viewport'`: the top / bottom of the window,
 * - `'parent'`: the top / bottom of the positioned parent (the default).
 */
export type SideLayoutOverlayAnchorTarget = string | HTMLElement | 'viewport' | 'parent'

/**
 * - `panel`: full-height panel attached to the right edge (flat, divider line).
 * - `card`: floating elevated card with a margin and rounded corners.
 */
export type SideLayoutOverlayVariant = 'panel' | 'card'

export interface SideLayoutOverlayProps {
  /** Accessible name of the panel and, without `tabs`, its heading. */
  title?: string
  /** Tab row in the header. Combine with `v-model:activeTab` (for example with router links). */
  tabs?: SideLayoutOverlayTab[]
  tabsLabel?: string
  variant?: SideLayoutOverlayVariant
  /** CSS width (use `v-model:size` to let users resize the panel). */
  width?: string
  /**
   * Container whose height the panel mirrors: it starts at the anchor's top edge and ends at its bottom edge,
   * for example `'.page'` (the whole page), `'.content'` (the page without the navbar) or `'.grid'`.
   * The panel body stays scrollable.
   */
  anchor?: SideLayoutOverlayAnchorTarget
  /** Overrides where the panel starts (its top edge), e.g. `'.grid'` to start where the grid starts. */
  anchorStart?: SideLayoutOverlayAnchorTarget
  /** Overrides where the panel ends (its bottom edge), e.g. `'viewport'` or `'parent'` to end at the page end. */
  anchorEnd?: SideLayoutOverlayAnchorTarget
  /** Extra distance from the top (added to the anchor), to leave app chrome (shell bar, toolbars) uncovered. */
  offsetTop?: string
  /** Extra distance from the bottom (added to the anchor). */
  offsetBottom?: string
  /** Positions against the viewport instead of the nearest positioned parent. */
  fixed?: boolean
  /** Renders the panel inside this target (a CSS selector or element) so it stacks above the whole app. */
  teleportTo?: string | HTMLElement
  /** Shows a close/collapse button in the header and fires `close`. */
  closable?: boolean
  closeLabel?: string
  /** Shows an edge handle that reopens the panel while it is closed. */
  showHandle?: boolean
  openLabel?: string
  /** Lets users resize the panel by dragging its left edge (or with the arrow keys). */
  resizable?: boolean
  resizeLabel?: string
  minSize?: number
  maxSize?: number
  /** Dims and blocks the app behind the panel (a modal overlay). The app stays usable by default. */
  backdrop?: boolean
  closeOnEscape?: boolean
  /** Moves focus into the panel when it opens and back to where it came from when it closes. */
  manageFocus?: boolean
  stackOrder?: number
}

export const SIDE_LAYOUT_OVERLAY_DEFAULT_MIN = 320
export const SIDE_LAYOUT_OVERLAY_DEFAULT_MAX = 960
export const SIDE_LAYOUT_OVERLAY_KEYBOARD_STEP = 24

export function clampOverlaySize(size: number, min: number, max: number) {
  const upper = Math.max(min, max)
  return Math.min(upper, Math.max(min, Math.round(size)))
}

/**
 * Width of a panel anchored to the inline-end edge when its free edge is dragged to `pointerX`:
 * the distance between the pointer and the anchored edge (the right edge, or the left one in RTL).
 */
export function overlaySizeFromPointer(pointerX: number, anchoredEdge: number, min: number, max: number, rtl = false) {
  return clampOverlaySize(rtl ? pointerX - anchoredEdge : anchoredEdge - pointerX, min, max)
}

/** Vertical box of the coordinate frame the panel is positioned in (all values in viewport px). */
export interface SideLayoutOverlayFrame {
  top: number
  bottom: number
}

/**
 * Insets of an absolutely positioned panel inside `frame` so that it spans from `startTop` to `endBottom`
 * (viewport coordinates). A `null` edge is not anchored and keeps the frame's own edge.
 */
export function resolveAnchorInsets(startTop: number | null, endBottom: number | null, frame: SideLayoutOverlayFrame) {
  return {
    top: startTop === null ? 0 : Math.round(startTop - frame.top),
    bottom: endBottom === null ? 0 : Math.round(frame.bottom - endBottom),
  }
}

/** Props of `SideLayoutOverlayRouter` itself; every other prop is passed on to `SideLayoutOverlay`. */
export interface SideLayoutOverlayRouterProps {
  /** Name of the `RouterView` that renders the overlay content (default: the unnamed view). */
  viewName?: string
  /** Name of the route param that holds the tab key (default `tab`); without it `meta.sideOverlayTab` is used. */
  tabParam?: string
  /** Where to go when the overlay closes (default: the parent route of the overlay route). */
  closeTo?: () => object | string
  /** Where to go when the edge handle (or anything else) asks to open the overlay. */
  openTo?: () => object | string | undefined
  /** Overrides the tabs derived from the overlay routes' meta. */
  tabs?: SideLayoutOverlayTab[]
}
