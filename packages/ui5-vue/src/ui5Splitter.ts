import type { InjectionKey, Ref } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** sap.ui.layout.SplitterLayoutData settings of a content area. */
export interface Ui5SplitterLayoutData {
  resizable?: boolean
  /** sap.ui.core.CSSSize: "auto", px, rem or %. */
  size?: string
  /** Minimum size in px. */
  minSize?: number
}
export interface Ui5SplitterAreaLayout {
  resizable: boolean
  size: string
  minSize: number
  /** SplitterLayoutData#_markModified: the size was set by a user resize. */
  modified: boolean
}
export function toSplitterAreaLayout(data: Ui5SplitterLayoutData | null | undefined): Ui5SplitterAreaLayout {
  return { resizable: data?.resizable ?? true, size: data?.size ?? 'auto', minSize: data?.minSize ?? 0, modified: false }
}

const REM = 16

/** Splitter#_recalculateSizes (with _calcPercentBasedSizes): the px size of every area for the available content size. */
export function splitterCalculateSizes(layouts: readonly Ui5SplitterAreaLayout[], available: number, associative = false): number[] {
  const sizes: number[] = []
  let remaining = available
  const auto: number[] = []
  const autoMin: number[] = []
  const percent: number[] = []
  layouts.forEach((layout, index) => {
    const size = layout.size
    if (size.includes('rem')) {
      sizes[index] = Number.parseFloat(size) * REM
      remaining -= sizes[index]
    }
    else if (size.includes('px')) {
      sizes[index] = Number.parseInt(size)
      remaining -= sizes[index]
    }
    else if (size.includes('%')) {
      percent.push(index)
    }
    else if (size === 'auto') {
      (layout.minSize !== 0 ? autoMin : auto).push(index)
    }
  })
  remaining = Math.max(remaining, 0)
  // AssociativeSplitter#_calcPercentBasedSizes: a single percentage area fills the whole splitter.
  if (associative && percent.length === 1 && layouts.length === 1) {
    sizes[percent[0]!] = available
    remaining -= available
    percent.length = 0
  }
  for (const index of percent) {
    sizes[index] = Math.max(Number.parseFloat(layouts[index]!.size) / 100 * available, layouts[index]!.minSize)
    remaining -= sizes[index]
  }
  const autoMinimum = layouts.filter(layout => layout.size === 'auto').reduce((sum, layout) => sum + layout.minSize, 0)
  if (remaining < autoMinimum) {
    // Shrink user-resized percentage areas (from the last one) so the auto areas keep their minimum sizes.
    let needed = Math.abs(remaining - autoMinimum)
    for (const index of [...percent].reverse()) {
      const layout = layouts[index]!
      if (layout.modified) {
        const current = sizes[index]!
        const next = Math.max(current - needed, layout.minSize)
        sizes[index] = next
        needed -= current - next
        remaining += current - next
      }
      if (needed <= 0)
        break
    }
  }
  remaining = Math.max(remaining, 0)
  let autoSize = Math.floor(remaining / (autoMin.length + auto.length))
  for (const index of autoMin) {
    let size = Math.min(autoSize, remaining)
    size = Math.max(size, layouts[index]!.minSize)
    sizes[index] = size
    remaining -= size
  }
  remaining = Math.max(remaining, 0)
  autoSize = Math.floor(remaining / auto.length)
  for (const index of auto) {
    sizes[index] = autoSize
    remaining -= autoSize
  }
  return sizes
}

/** Splitter#_calcAreaSizeWithUnit: a resized area keeps the unit of its size (px, rem, otherwise %). */
function sizeWithUnit(px: number, available: number, size: string) {
  if (size.includes('px'))
    return `${px}px`
  if (size.includes('rem'))
    return `${px / REM}rem`
  return `${(px * 100) / available}%`
}

/**
 * Splitter#_resizeContents (final): the new layout sizes of the two areas around a bar after moving it by `pixels`,
 * starting from their calculated sizes; an auto area next to a sized one stays auto.
 */
export function splitterResizeLayouts(layouts: readonly Ui5SplitterAreaLayout[], bar: number, pixels: number, calculated: readonly number[], available: number) {
  const first = layouts[bar]!
  const second = layouts[bar + 1]!
  let size1 = Number.parseFloat(Number(calculated[bar]).toFixed(5)) + pixels
  let size2 = Number.parseFloat(Number(calculated[bar + 1]).toFixed(5)) - pixels
  if (size1 < first.minSize) {
    const diff = first.minSize - size1
    size1 = first.minSize
    size2 -= diff
  }
  else if (size2 < second.minSize) {
    const diff = second.minSize - size2
    size2 = second.minSize
    size1 -= diff
  }
  const next = layouts.map(layout => ({ ...layout }))
  if (first.size === 'auto' && second.size !== 'auto') {
    next[bar + 1] = { ...second, size: sizeWithUnit(size2, available, second.size), modified: true }
  }
  else if (first.size !== 'auto' && second.size === 'auto') {
    next[bar] = { ...first, size: sizeWithUnit(size1, available, first.size), modified: true }
  }
  else {
    next[bar] = { ...first, size: sizeWithUnit(size1, available, first.size), modified: true }
    next[bar + 1] = { ...second, size: sizeWithUnit(size2, available, second.size), modified: true }
  }
  return { layouts: next, size1, size2 }
}

export type Ui5SplitterOrientation = 'Horizontal' | 'Vertical'

export interface Ui5SplitterProps {
  id?: string
  orientation?: Ui5SplitterOrientation
  width?: string
  height?: string
  /** sap.ui.layout.AssociativeSplitter behaviour (ResponsiveSplitter): arrow keys move by 20px (1px with a modifier), a double click collapses / restores the area before the bar. */
  associative?: boolean
  /** Titles of the splitbars (ResponsiveSplitter#_setSplitterBarsTooltips); default "Press ARROW keys to move". */
  barTitles?: string[]
}

export interface Ui5SplitterResizeEvent {
  readonly type: 'resize'
  readonly parameters: { id: string, oldSizes: number[], newSizes: number[] }
  getParameter: <K extends 'id' | 'oldSizes' | 'newSizes'>(name: K) => { id: string, oldSizes: number[], newSizes: number[] }[K]
}

export interface Ui5SplitterPublicApi {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getOrientation: () => Ui5SplitterOrientation
  setOrientation: (value: Ui5SplitterOrientation) => Ui5SplitterPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5SplitterPublicApi
  getHeight: () => string
  setHeight: (value: string) => Ui5SplitterPublicApi
  triggerResize: (forceDirectly?: boolean) => void
  resetContentAreasSizes: () => void
  getCalculatedSizes: () => number[]
  enableAutoResize: () => void
  disableAutoResize: () => void
  enableLiveResize: () => void
  disableLiveResize: () => void
  enableKeyboardSupport: () => void
  disableKeyboardSupport: () => void
  /** The current SplitterLayoutData of each content area (sizes change when the user resizes). */
  getContentAreaLayouts: () => Ui5SplitterAreaLayout[]
  getFocusDomRef: () => HTMLElement | null
}

/** Counter a Splitter increments after each resize; nested splitters measure again when it changes. */
export const ui5SplitterResizeKey: InjectionKey<Readonly<Ref<number>>> = Symbol('ui5SplitterResize')
