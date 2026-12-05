import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { Ui5GridDataSettings } from './ui5GridData'

/** sap.uxap.ObjectPageSubSectionLayout */
export type Ui5ObjectPageSubSectionLayout = 'TitleOnTop' | 'TitleOnLeft'
/** sap.uxap.ObjectPageSubSectionMode */
export type Ui5ObjectPageSubSectionMode = 'Collapsed' | 'Expanded'
/** sap.uxap.Importance */
export type Ui5ObjectPageImportance = 'High' | 'Medium' | 'Low'
const importanceMap: Record<Ui5ObjectPageImportance, number> = { High: 1, Medium: 2, Low: 3 }
/** ObjectPageSectionBase#_determineTheLowestLevelOfImportanceToShow */
export function ui5ObjectPageLowestImportanceToShow(media: string, showOnlyHighImportance: boolean): Ui5ObjectPageImportance {
  if (showOnlyHighImportance || media === 'Phone')
    return 'High'
  return media === 'Tablet' ? 'Medium' : 'Low'
}
/** ObjectPageSectionBase#_shouldBeHidden */
export function ui5ObjectPageShouldBeHidden(importance: Ui5ObjectPageImportance, lowestToShow: Ui5ObjectPageImportance) {
  return importanceMap[importance] > importanceMap[lowestToShow]
}
/** ObjectPageSubSection#_getImportance: a promoted subsection takes the lower importance of its section and its own. */
export function ui5ObjectPageLowerImportance(left: Ui5ObjectPageImportance, right: Ui5ObjectPageImportance): Ui5ObjectPageImportance {
  return importanceMap[left] > importanceMap[right] ? left : right
}

/** LazyLoading#setLazyLoadingParameters: subsections preloaded on the first rendering and on scrollToSection. */
export function ui5ObjectPageLazyLoadingPreload(media: string) {
  if (media === 'Phone')
    return { firstRendering: 1, scrollToSection: 1 }
  if (media === 'Tablet')
    return { firstRendering: 2, scrollToSection: 2 }
  return { firstRendering: 3, scrollToSection: 3 }
}
/**
 * LazyLoading#getSubsectionsToPreload: from the start (or from the section / subsection scrolled to) the next visible
 * subsections, `count` of them.
 */
export function ui5ObjectPageSubSectionsToPreload(sections: readonly Ui5ObjectPageSectionState[], count: number, fromId?: string) {
  const result: string[] = []
  let reached = !fromId
  for (const section of sections) {
    if (!reached && section.id === fromId)
      reached = true
    for (const sub of section.subSections) {
      if (!reached && sub.id === fromId)
        reached = true
      if (reached && sub.visible && result.length < count)
        result.push(sub.id)
    }
    if (result.length >= count)
      break
  }
  return result
}
/** LazyLoading.LAZY_LOADING_DELAY */
export const UI5_OBJECT_PAGE_LAZY_LOADING_DELAY = 200

/** ObjectPageSectionBase.PAGEUP_AND_PAGEDOWN_JUMP_SIZE */
export const UI5_OBJECT_PAGE_PAGE_JUMP = 5
/**
 * ObjectPageSectionBase#onsapdown / onsapup / onsaphome / onsapend / onsappageup / onsappagedown (right / left follow
 * down / up, swapped in RTL): the index of the sibling section (or subsection) to focus, null for none.
 */
export function ui5ObjectPageNavigationIndex(key: string, index: number, count: number, rtl = false): number | null {
  const down = key === 'ArrowDown' || key === (rtl ? 'ArrowLeft' : 'ArrowRight')
  const up = key === 'ArrowUp' || key === (rtl ? 'ArrowRight' : 'ArrowLeft')
  if (down)
    return index + 1 < count ? index + 1 : null
  if (up)
    return index > 0 ? index - 1 : null
  if (key === 'Home')
    return count ? 0 : null
  if (key === 'End')
    return count ? count - 1 : null
  if (key === 'PageDown') {
    const next = index + UI5_OBJECT_PAGE_PAGE_JUMP + 1
    return next < count ? next : count - 1
  }
  if (key === 'PageUp') {
    const next = index - (UI5_OBJECT_PAGE_PAGE_JUMP + 1)
    return next > 0 ? next : 0
  }
  return null
}

/** sap.ui.core.TitleLevel */
export type Ui5ObjectPageTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'

/** sap.ui.core.AccessibleLandmarkRole */
export type Ui5ObjectPageLandmarkRole = 'None' | 'Banner' | 'Main' | 'Region' | 'Navigation' | 'Search' | 'Complementary' | 'Form' | 'ContentInfo'
/** sap.uxap.ObjectPageAccessibleLandmarkInfo (defaults: root Main, content None, navigation Navigation, header Banner, footer Region). */
export interface Ui5ObjectPageLandmarkInfo {
  rootRole?: Ui5ObjectPageLandmarkRole
  rootLabel?: string | null
  contentRole?: Ui5ObjectPageLandmarkRole
  contentLabel?: string | null
  navigationRole?: Ui5ObjectPageLandmarkRole
  navigationLabel?: string | null
  headerRole?: Ui5ObjectPageLandmarkRole
  headerLabel?: string | null
  footerRole?: Ui5ObjectPageLandmarkRole
  footerLabel?: string | null
  headerContentLabel?: string | null
}
export type Ui5ObjectPageLandmarkPart = 'Root' | 'Content' | 'Navigation' | 'Header' | 'Footer'
const landmarkDefaults: Record<Ui5ObjectPageLandmarkPart, Ui5ObjectPageLandmarkRole> = { Root: 'Main', Content: 'None', Navigation: 'Navigation', Header: 'Banner', Footer: 'Region' }
/** ObjectPageAccessibleLandmarkInfo#get<Part>Role with its default. */
export function ui5ObjectPageLandmarkRole(info: Ui5ObjectPageLandmarkInfo | null | undefined, part: Ui5ObjectPageLandmarkPart): Ui5ObjectPageLandmarkRole | undefined {
  if (!info)
    return undefined
  const key = `${part.charAt(0).toLowerCase()}${part.slice(1)}Role` as keyof Ui5ObjectPageLandmarkInfo
  return (info[key] as Ui5ObjectPageLandmarkRole | undefined) ?? landmarkDefaults[part]
}
/** ObjectPageLayout#_formatLandmarkInfo: the lower-case role and the label of a part ({} without landmark info; None clears both). */
export function ui5ObjectPageFormatLandmarkInfo(info: Ui5ObjectPageLandmarkInfo | null | undefined, part: Ui5ObjectPageLandmarkPart): { role?: string, label?: string } {
  if (!info)
    return {}
  const role = ui5ObjectPageLandmarkRole(info, part)!
  const key = `${part.charAt(0).toLowerCase()}${part.slice(1)}Label` as keyof Ui5ObjectPageLandmarkInfo
  if (role === 'None')
    return { role: '', label: '' }
  return { role: role.toLowerCase(), label: (info[key] as string | null | undefined) ?? '' }
}

export interface Ui5ObjectPageLayoutProps {
  id?: string
  /** Height of the page (default 100%). */
  height?: string
  showAnchorBar?: boolean
  upperCaseAnchorBar?: boolean
  showHeaderContent?: boolean
  toggleHeaderOnTitleClick?: boolean
  headerContentPinnable?: boolean
  headerContentPinned?: boolean
  subSectionLayout?: Ui5ObjectPageSubSectionLayout
  backgroundDesignAnchorBar?: 'Solid' | 'Transparent' | 'Translucent' | null
  showFooter?: boolean
  /** The id of the selected section (or subsection); the first visible section when not set. */
  selectedSection?: string | null
  /** ObjectPageLayout#showOnlyHighImportance: hide Medium and Low importance content on all sizes. */
  showOnlyHighImportance?: boolean
  /** ObjectPageLayout#useTwoColumnsForLargeScreen: two block columns on L. */
  useTwoColumnsForLargeScreen?: boolean
  /** ObjectPageLayout#enableLazyLoading: subsections connect their blocks when they come near the viewport. */
  enableLazyLoading?: boolean
  /** ObjectPageLayout#useIconTabBar: the anchor bar works as tabs and only the selected section is rendered. */
  useIconTabBar?: boolean
  /** ObjectPageLayout#landmarkInfo (sap.uxap.ObjectPageAccessibleLandmarkInfo). */
  landmarkInfo?: Ui5ObjectPageLandmarkInfo | null
}

export interface Ui5ObjectPageSectionProps {
  id?: string
  title?: string
  visible?: boolean
  showTitle?: boolean
  titleUppercase?: boolean
  wrapTitle?: boolean
  titleLevel?: Ui5ObjectPageTitleLevel
  importance?: Ui5ObjectPageImportance
}

export interface Ui5ObjectPageSubSectionProps {
  id?: string
  title?: string
  visible?: boolean
  showTitle?: boolean
  titleLevel?: Ui5ObjectPageTitleLevel
  mode?: Ui5ObjectPageSubSectionMode
  importance?: Ui5ObjectPageImportance
}

/** sap.uxap.BlockBaseColumnLayout */
export type Ui5BlockBaseColumnLayout = 'auto' | '1' | '2' | '3' | '4'
/** sap.uxap.BlockBaseFormAdjustment */
export type Ui5BlockBaseFormAdjustment = 'BlockColumns' | 'OneColumn' | 'None'
export interface Ui5BlockBaseProps {
  id?: string
  visible?: boolean
  /** BlockBase#mode: the view to show (an ObjectPageSubSection sets its own mode on its blocks). */
  mode?: Ui5ObjectPageSubSectionMode
  columnLayout?: Ui5BlockBaseColumnLayout
  formAdjustment?: Ui5BlockBaseFormAdjustment
  showSubSectionMore?: boolean
}
/** ObjectPageSubSection#_getMinRequiredColspanForChild / #_allowAutoextendColspanForChild for a block. */
export function ui5ObjectPageBlockSpan(columnLayout: Ui5BlockBaseColumnLayout | undefined, isBlockBase: boolean) {
  if (!isBlockBase || !columnLayout || columnLayout === 'auto')
    return { min: 1, autoExtend: true }
  return { min: Number.parseInt(columnLayout), autoExtend: false }
}
/** What an ObjectPageSubSection shares with its blocks: its mode and block columns (ObjectPageSubSection#_oLayoutConfig). */
export interface Ui5ObjectPageSubSectionContext {
  mode: ComputedRef<Ui5ObjectPageSubSectionMode>
  /** BlockBase#_shouldLazyLoad: false while the subsection is not loaded (connected) yet. */
  loaded: ComputedRef<boolean>
  columns: ComputedRef<{ M: number, L: number, XL: number }>
}
export const ui5ObjectPageSubSectionKey: InjectionKey<Ui5ObjectPageSubSectionContext> = Symbol('Ui5ObjectPageSubSection')

/** A section as the ObjectPageLayout UX rules see it (from the section / subsection vnodes). */
export interface Ui5ObjectPageSectionDescriptor {
  id: string
  title: string
  visible: boolean
  subSections: Array<{ id: string, title: string, visible: boolean, blocks: number }>
}
export interface Ui5ObjectPageSubSectionState {
  id: string
  /** _getInternalVisible: visible with at least one visible block. */
  visible: boolean
  promoted: boolean
}
export interface Ui5ObjectPageSectionState {
  id: string
  /** _getInternalVisible: visible with at least one visible subsection. */
  visible: boolean
  firstVisible: boolean
  hasPromotedSubSection: boolean
  /** ObjectPageSection#_getTitle: the promoted subsection's title or its own. */
  anchorTitle: string
  subSections: Ui5ObjectPageSubSectionState[]
}
export interface Ui5ObjectPageUxState {
  sections: Record<string, Ui5ObjectPageSectionState>
  subSections: Record<string, Ui5ObjectPageSubSectionState>
  visibleSections: string[]
  /** notEnoughVisibleSection: the anchor bar needs two visible sections. */
  anchorBarVisible: boolean
}

/** ObjectPageLayout#_applyUxRules (TitleOnTop / TitleOnLeft, no IconTabBar). */
export function ui5ObjectPageUxRules(sections: readonly Ui5ObjectPageSectionDescriptor[], subSectionLayout: Ui5ObjectPageSubSectionLayout = 'TitleOnTop'): Ui5ObjectPageUxState {
  const state: Ui5ObjectPageUxState = { sections: {}, subSections: {}, visibleSections: [], anchorBarVisible: false }
  for (const section of sections) {
    if (!section.visible)
      continue
    const subSections = section.subSections.filter(sub => sub.visible).map(sub => ({ id: sub.id, title: sub.title, visible: sub.blocks > 0, promoted: false }))
    const visible = subSections.filter(sub => sub.visible)
    const promoted = subSectionLayout === 'TitleOnTop' && visible.length === 1 && visible[0]!.title.trim() !== ''
    if (promoted)
      visible[0]!.promoted = true
    const sectionState: Ui5ObjectPageSectionState = {
      id: section.id,
      visible: visible.length > 0,
      firstVisible: visible.length > 0 && state.visibleSections.length === 0,
      hasPromotedSubSection: promoted,
      anchorTitle: promoted ? visible[0]!.title : section.title,
      subSections,
    }
    state.sections[section.id] = sectionState
    for (const sub of subSections)
      state.subSections[sub.id] = sub
    if (sectionState.visible)
      state.visibleSections.push(section.id)
  }
  state.anchorBarVisible = state.visibleSections.length > 1
  return state
}

/**
 * ObjectPageSectionBase#_assignLayoutData: the GridData of the visible grid items for a column configuration (sections:
 * subsections spanning 4 columns by default; subsections: blocks of 1 column extended over the free columns).
 */
export function ui5ObjectPageGridData(items: ReadonlyArray<{ min: number, autoExtend: boolean }>, columns: { M: number, L: number, XL: number }): Ui5GridDataSettings[] {
  const sizes = (['XL', 'L', 'M'] as const).map(key => ({ key, remaining: columns[key], config: columns[key], calculated: 0 }))
  return items.map((item, index) => {
    for (const size of sizes) {
      if (!item.autoExtend) {
        size.calculated = Math.min(size.config, item.min)
        continue
      }
      let free = size.remaining
      for (let offset = 1; offset <= size.config; offset++) {
        const next = items[index + offset]?.min ?? 0
        if (next <= free - item.min)
          free -= next
        else
          break
      }
      size.calculated = free
    }
    const [XL, L, M] = sizes as [typeof sizes[number], typeof sizes[number], typeof sizes[number]]
    const data: Ui5GridDataSettings = {
      spanS: 12,
      spanM: M.calculated * (12 / M.config),
      spanL: L.calculated * (12 / L.config),
      spanXL: XL.calculated * (12 / XL.config),
      linebreakM: index > 0 && M.remaining === M.config,
      linebreakL: index > 0 && L.remaining === L.config,
      linebreakXL: index > 0 && XL.remaining === XL.config,
    }
    for (const size of sizes) {
      size.remaining -= size.calculated
      if (size.remaining < 1)
        size.remaining = size.config
    }
    return data
  })
}

/** ObjectPageSubSection#_calculateLayoutConfiguration */
export function ui5ObjectPageBlockColumns(layout: Ui5ObjectPageSubSectionLayout, twoColumnsForLargeScreen: boolean) {
  return { M: 2, L: 3 - (layout === 'TitleOnLeft' ? 1 : 0) - (twoColumnsForLargeScreen ? 1 : 0), XL: 4 - (layout === 'TitleOnLeft' ? 1 : 0) }
}

export interface Ui5ObjectPageContext {
  ux: ComputedRef<Ui5ObjectPageUxState>
  subSectionLayout: ComputedRef<Ui5ObjectPageSubSectionLayout>
  twoColumnsForLargeScreen: ComputedRef<boolean>
  /** The media of the section grids (sap.ui.layout.Grid container media). */
  gridMedia: ComputedRef<string>
  /** The section (tabindex 0) and the subsection per section that keep the focus. */
  focusedSection: Ref<string | null>
  /**
   * _applyUxRules with useIconTabBar and several visible sections: section titles and promoted subsection titles are
   * hidden (the tab names them), each rendered section is the first visible one and is labelled by its anchor tab.
   */
  iconTabBar: ComputedRef<boolean>
  anchorTabId: (sectionId: string) => string
  /** The header content is shown (a classic ObjectPageHeader renders its expand button then). */
  headerContentVisible: ComputedRef<boolean>
  /** ObjectPageHeader expand button: shows the snapped header content in the title area. */
  expandHeader: () => void
  /** The lowest importance shown at the current size (ObjectPageSectionBase#_getImportanceLevelToHide). */
  importanceToShow: ComputedRef<Ui5ObjectPageImportance>
  /** The window media (SAP_STANDARD_EXTENDED): a Grid inside hidden content keeps it, as it cannot measure itself. */
  windowMedia: ComputedRef<string>
  /** ObjectPageLayout#enableLazyLoading: a subsection connects its blocks (views, lazy loaders) once it is loaded. */
  subSectionLoaded: (id: string) => boolean
  /** ObjectPageLayout#scrollToSection(sId, iDuration, iOffset) for the keyboard navigation. */
  scrollToSection: (id: string, duration?: number, offset?: number) => void
}
/** What an ObjectPageSection shares with its subsections: their show / hide state (Show All / Show Less). */
export interface Ui5ObjectPageSectionContext {
  hiddenSubSections: Ref<Record<string, boolean>>
  setSubSectionHidden: (id: string, hidden: boolean) => void
  /** ObjectPageSubSection#_expandSection also expands the section. */
  expand: () => void
  importance: ComputedRef<Ui5ObjectPageImportance>
  hidden: Ref<boolean>
}
export const ui5ObjectPageSectionKey: InjectionKey<Ui5ObjectPageSectionContext> = Symbol('Ui5ObjectPageSection')

/** sap.uxap.ObjectPageHeaderLayoutData: layout of a classic header content item. */
export interface Ui5ObjectPageHeaderLayoutData {
  visibleS?: boolean
  visibleM?: boolean
  visibleL?: boolean
  showSeparatorBefore?: boolean
  showSeparatorAfter?: boolean
  /** CSS width (default auto). */
  width?: string
}
const headerLayoutDataKeys = ['visibleS', 'visibleM', 'visibleL', 'showSeparatorBefore', 'showSeparatorAfter', 'width']
/** ObjectPageHeaderContent#_getLayoutDataForControl: the layoutData when it is an ObjectPageHeaderLayoutData. */
export function ui5ObjectPageHeaderLayoutData(data: unknown): Required<Ui5ObjectPageHeaderLayoutData> | null {
  if (!data || typeof data !== 'object' || !headerLayoutDataKeys.some(key => key in data))
    return null
  const value = data as Ui5ObjectPageHeaderLayoutData
  return { visibleS: value.visibleS ?? true, visibleM: value.visibleM ?? true, visibleL: value.visibleL ?? true, showSeparatorBefore: value.showSeparatorBefore ?? false, showSeparatorAfter: value.showSeparatorAfter ?? false, width: value.width ?? 'auto' }
}

export type Ui5ObjectPageHeaderDesign = 'Light' | 'Dark'
export type Ui5ObjectPageImageShape = 'Square' | 'Circle'
/** sap.uxap.ObjectPageHeader (the classic header title). */
export interface Ui5ObjectPageHeaderProps {
  id?: string
  objectTitle?: string
  objectSubtitle?: string
  objectImageURI?: string
  objectImageAlt?: string
  objectImageShape?: Ui5ObjectPageImageShape
  objectImageBackgroundColor?: string
  showPlaceholder?: boolean
  isObjectIconAlwaysVisible?: boolean
  isObjectTitleAlwaysVisible?: boolean
  isObjectSubtitleAlwaysVisible?: boolean
  isActionAreaAlwaysVisible?: boolean
  headerDesign?: Ui5ObjectPageHeaderDesign
  showTitleSelector?: boolean
  markFavorite?: boolean
  markFlagged?: boolean
  showMarkers?: boolean
  markLocked?: boolean
  markChanges?: boolean
  tooltip?: string
}
/**
 * ObjectPageHeaderRenderer#_renderObjectPageTitle: with markers, a title selector, lock or changes mark the last word of
 * the title moves next to them (a one-character last word takes the whole title).
 */
export function ui5ObjectPageHeaderTitleParts(title: string) {
  const index = title.lastIndexOf(' ')
  let end = title.slice(index + 1)
  let start = title.slice(0, index + 1)
  if (end.length === 1) {
    end = title
    start = ''
  }
  return { start, end }
}
export const ui5ObjectPageKey: InjectionKey<Ui5ObjectPageContext> = Symbol('Ui5ObjectPage')
/** The id the ObjectPageLayout gave a section without id, so its subsections derive theirs from it. */
export function ui5ObjectPageSubSectionId(sectionId: string, index: number) {
  return `${sectionId}-ss${index}`
}

/**
 * ObjectPageSectionBase keyboard handling on a section / subsection root: moves the focus to the sibling section (or to
 * a subsection of the same section) and scrolls it into view (scrollToSection(id, 0, 10)) when there are several.
 */
export function ui5ObjectPageHandleNavigationKey(event: KeyboardEvent, root: HTMLElement, kind: 'section' | 'subsection', scrollToSection: ((id: string, duration?: number, offset?: number) => void) | undefined) {
  if (event.target !== root)
    return false
  if (event.key === ' ' || event.key === 'Spacebar') {
    event.preventDefault()
    return true
  }
  const siblings = kind === 'section'
    ? Array.from(root.parentElement?.children ?? []).filter((element): element is HTMLElement => element instanceof HTMLElement)
    : Array.from(root.closest('.sapUxAPObjectPageSection')?.querySelectorAll<HTMLElement>('.sapUxAPObjectPageSubSection') ?? [])
  const rtl = root.closest('[dir="rtl"]') !== null
  const next = ui5ObjectPageNavigationIndex(event.key, siblings.indexOf(root), siblings.length, rtl)
  if (next === null)
    return false
  event.preventDefault()
  const target = siblings[next]!
  target.focus()
  if (siblings.length > 1 && target.id)
    scrollToSection?.(target.id, 0, 10)
  return true
}
/** jQuery#firstFocusableDomRef: the first focusable and visible descendant (hidden helpers such as sapMTBHiddenElement are skipped). */
export function ui5ObjectPageFirstFocusable(root: HTMLElement) {
  const candidates = root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
  return Array.from(candidates).find((element) => {
    if (element.closest('.sapMTBHiddenElement, .sapUiHidden, [hidden]'))
      return false
    const view = element.ownerDocument.defaultView
    for (let node: HTMLElement | null = element; node && node !== root; node = node.parentElement) {
      const style = view?.getComputedStyle(node)
      if (style?.display === 'none' || style?.visibility === 'hidden')
        return false
    }
    return true
  }) ?? null
}
/** ObjectPageSubSection#_oLastFocusedControlF7, per subsection element. */
export const ui5ObjectPageLastFocusedF7 = new WeakMap<HTMLElement, HTMLElement>()
