import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5SplitterLayoutData, Ui5SplitterOrientation } from './ui5Splitter'

export interface Ui5PaneContainerProps {
  id?: string
  orientation?: Ui5SplitterOrientation
  /** The SplitterLayoutData of the container's splitter inside its parent container. */
  layoutData?: Ui5SplitterLayoutData
}
export interface Ui5SplitPaneProps {
  id?: string
  /** SplitPane#demandPane: the pane gets a page of its own when it does not fit. */
  demandPane?: boolean
  /** SplitPane#requiredParentWidth (px): the ResponsiveSplitter width from which the pane is shown in the split screen. */
  requiredParentWidth?: number
  /** Layout data of the pane content (SplitPane#setLayoutData forwards it to the content). */
  layoutData?: Ui5SplitterLayoutData
}
export interface Ui5ResponsiveSplitterProps {
  id?: string
  width?: string
  height?: string
  /** ResponsiveSplitter#defaultPane: the id of the SplitPane whose page is shown first (default: the first pane). */
  defaultPane?: string
}

/** The PaneContainer / SplitPane tree a ResponsiveSplitter is built from (read from its slot). */
export interface Ui5ResponsiveSplitterPane {
  kind: 'pane'
  id: string | undefined
  demandPane: boolean
  requiredParentWidth: number
  content: VNode | null
  layoutData: Ui5SplitterLayoutData | undefined
}
export interface Ui5ResponsiveSplitterContainer {
  kind: 'container'
  id: string | undefined
  orientation: Ui5SplitterOrientation
  layoutData: Ui5SplitterLayoutData | undefined
  panes: Array<Ui5ResponsiveSplitterPane | Ui5ResponsiveSplitterContainer>
  onResize?: (event: unknown) => void
}

/** ResponsiveSplitterUtilities.visitPanes */
export function visitSplitPanes(container: Ui5ResponsiveSplitterContainer | null, visit: (pane: Ui5ResponsiveSplitterPane) => void) {
  for (const pane of container?.panes ?? []) {
    if (pane.kind === 'pane')
      visit(pane)
    else
      visitSplitPanes(pane, visit)
  }
}

export interface Ui5ResponsiveSplitterInterval {
  from: number
  to: number
  pagesCount: number
}
/** ResponsiveSplitter#_createWidthIntervals with ResponsiveSplitterUtilities.splitterInterval. */
export function responsiveSplitterIntervals(root: Ui5ResponsiveSplitterContainer | null): Ui5ResponsiveSplitterInterval[] {
  const breakpoints: number[] = []
  visitSplitPanes(root, (pane) => {
    if (!breakpoints.includes(pane.requiredParentWidth))
      breakpoints.push(pane.requiredParentWidth)
  })
  breakpoints.push(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)
  breakpoints.sort((left, right) => left - right)
  return breakpoints.slice(0, -1).map((from, index) => {
    let main = 0
    let pages = 1
    visitSplitPanes(root, (pane) => {
      if (pane.requiredParentWidth <= from)
        main++
      else
        pages++
    })
    return { from, to: breakpoints[index + 1]!, pagesCount: main === 0 ? pages - 1 : pages }
  })
}

/** What a page shows: the splitter of a container (with its associated content areas) or a pane's content. */
export type Ui5ResponsiveSplitterPageContent
  = { kind: 'splitter', container: Ui5ResponsiveSplitterContainer, areas: Array<{ pane: Ui5ResponsiveSplitterPane } | { splitter: Extract<Ui5ResponsiveSplitterPageContent, { kind: 'splitter' }> }> }
    | { kind: 'pane', pane: Ui5ResponsiveSplitterPane }

/**
 * ResponsiveSplitter#_arrangeContent / _fillPageContent for an interval: the content of every page (the root splitter on
 * page 0, hidden demand panes on the following pages), the panes that are hidden and the default page index.
 */
export function arrangeResponsiveSplitter(root: Ui5ResponsiveSplitterContainer, from: number, maxPageCount: number, defaultPaneId?: string) {
  const pages = Array.from<Ui5ResponsiveSplitterPageContent | null>({ length: maxPageCount }).fill(null)
  const visited: Ui5ResponsiveSplitterPane[] = []
  let defaultPane: Ui5ResponsiveSplitterPane | null = null
  const inInterval = (pane: Ui5ResponsiveSplitterPane) => pane.requiredParentWidth <= from
  const hasPanesInInterval = (container: Ui5ResponsiveSplitterContainer): boolean => container.panes.some(pane => pane.kind === 'pane' ? inInterval(pane) : hasPanesInInterval(pane))
  const hidden = () => visited.filter(pane => pane.demandPane && !inInterval(pane))
  const fill = (element: Ui5ResponsiveSplitterPane | Ui5ResponsiveSplitterContainer, parent: Extract<Ui5ResponsiveSplitterPageContent, { kind: 'splitter' }> | null) => {
    if (element.kind === 'container') {
      const splitter = { kind: 'splitter' as const, container: element, areas: [] as Extract<Ui5ResponsiveSplitterPageContent, { kind: 'splitter' }>['areas'] }
      if (parent && hasPanesInInterval(element))
        parent.areas.push({ splitter })
      else if (!parent)
        pages[0] = splitter
      element.panes.forEach(pane => fill(pane, splitter))
      return
    }
    if (!defaultPane && !defaultPaneId)
      defaultPane = element
    if (defaultPaneId && element.id === defaultPaneId)
      defaultPane = element
    visited.push(element)
    const hiddenPanes = hidden()
    if (inInterval(element)) {
      parent?.areas.push({ pane: element })
    }
    else if (element.demandPane && hiddenPanes.length < maxPageCount) {
      hiddenPanes.forEach((pane, index) => pages[index + 1] = { kind: 'pane', pane })
    }
    else if (element.demandPane && hiddenPanes.length === maxPageCount) {
      hiddenPanes.forEach((pane, index) => pages[index] = { kind: 'pane', pane })
    }
    else if (element === defaultPane) {
      pages[0] = { kind: 'pane', pane: element }
    }
  }
  fill(root, null)
  const contains = (content: Ui5ResponsiveSplitterPageContent | null, pane: Ui5ResponsiveSplitterPane): boolean => {
    if (!content)
      return false
    if (content.kind === 'pane')
      return content.pane === pane
    return content.areas.some(area => 'pane' in area ? area.pane === pane : contains(area.splitter, pane))
  }
  const target = defaultPane as Ui5ResponsiveSplitterPane | null
  const defaultPageIndex = target ? Math.max(0, pages.findIndex(page => contains(page, target))) : 0
  return { pages, hiddenPanes: hidden(), defaultPageIndex }
}

export interface Ui5ResponsiveSplitterPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getWidth: () => string
  setWidth: (value: string) => Ui5ResponsiveSplitterPublicApi
  getHeight: () => string
  setHeight: (value: string) => Ui5ResponsiveSplitterPublicApi
  getDefaultPane: () => string | undefined
  setDefaultPane: (value: string | { getId: () => string }) => Ui5ResponsiveSplitterPublicApi
}
