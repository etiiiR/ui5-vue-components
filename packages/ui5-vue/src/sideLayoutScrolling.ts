import type { InjectionKey, Ref } from 'vue'
import type { Ui5IconTabItem } from './ui5IconTabHeader'

export type SideLayoutSectionLevel = 'section' | 'subsection'

/** What the navigation needs to know about one section of the scrolling page. */
export interface SideLayoutSectionDefinition {
  id: string
  title: string
  level: SideLayoutSectionLevel
  visible: boolean
}

/** A section registers itself with the layout it is rendered in. */
export interface SideLayoutSectionRegistration {
  definition: Readonly<Ref<SideLayoutSectionDefinition>>
  element: Readonly<Ref<HTMLElement | null>>
}

export interface SideLayoutScrollingContext {
  register: (registration: SideLayoutSectionRegistration) => () => void
  /** Sections call this once their element exists so the layout can re-sort them by document order. */
  notifyElementChange: () => void
}

export const sideLayoutScrollingKey: InjectionKey<SideLayoutScrollingContext> = Symbol('SideLayoutScrolling')

export interface SideLayoutScrollOptions {
  /** Defaults to the `smoothScroll` prop; reduced-motion preferences always win. */
  smooth?: boolean
}

/** The public API of the layout (available through a template ref). */
export interface SideLayoutScrollingExposed {
  scrollToSection: (id: string, options?: SideLayoutScrollOptions) => boolean
  scrollToTop: (options?: SideLayoutScrollOptions) => void
  getActiveSection: () => string | null
  refresh: () => void
}

/** A tab of the header's tab row (a `sap.m.IconTabHeader` item). */
export type SideLayoutTab = Ui5IconTabItem

export interface SideLayoutScrollingProps {
  /** Page title shown in the header (use the `title` slot for custom markup). */
  title?: string
  subtitle?: string
  /** Tab row below the title bar. Combine with `v-model:activeTab` (for example with router links). */
  tabs?: SideLayoutTab[]
  tabsLabel?: string
  /** Heading above the generated navigation, e.g. the name of the current tab. */
  navTitle?: string
  /** Shows the back row above the title (a back button with `backLabel`) and fires `back`. */
  showBack?: boolean
  backLabel?: string
  /** Lets the user fold the title row away with the chevron on the header border. */
  headerCollapsible?: boolean
  collapseHeaderLabel?: string
  expandHeaderLabel?: string
  /** Accessible name of the section navigation. */
  navigationLabel?: string
  collapseNavigationLabel?: string
  expandNavigationLabel?: string
  sideToggleLabel?: string
  sideTitle?: string
  /** Lets the user hide the navigation (a slim rail with an expand button remains). */
  navCollapsible?: boolean
  navWidth?: string
  sideWidth?: string
  /** Container width in px below which the layout switches to its compact variant. */
  compactBreakpoint?: number
  /** Distance in px between the top of the scroll area and the line where a section counts as active. */
  scrollOffset?: number
  smoothScroll?: boolean
  showProgress?: boolean
  /** CSS height of the whole layout. */
  height?: string
}

export interface SideLayoutSectionPosition {
  id: string
  /** Distance of the section's top edge from the top of the scroll area. */
  top: number
}

export interface SideLayoutActiveSectionOptions {
  offset: number
  atTop: boolean
  atBottom: boolean
}

/**
 * Scroll spy rule: the active section is the last one whose top edge has passed the tracking line.
 * At the very top the first section wins and at the very bottom the last one does, so short
 * sections at either end can still become active.
 */
export function resolveActiveSection(positions: readonly SideLayoutSectionPosition[], options: SideLayoutActiveSectionOptions): string | null {
  const first = positions[0]
  if (!first)
    return null
  if (options.atTop)
    return first.id
  if (options.atBottom)
    return positions[positions.length - 1]!.id
  let active = first
  for (const position of positions) {
    if (position.top <= options.offset)
      active = position
  }
  return active.id
}

/** Sorts registrations by where their elements appear in the document (unmounted ones stay last). */
export function sortRegistrationsByDocumentOrder(registrations: readonly SideLayoutSectionRegistration[]): SideLayoutSectionRegistration[] {
  return [...registrations].sort((a, b) => {
    const first = a.element.value
    const second = b.element.value
    if (first === second)
      return 0
    if (!first)
      return 1
    if (!second)
      return -1
    return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  })
}
