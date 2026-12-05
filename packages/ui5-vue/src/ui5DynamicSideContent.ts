import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** sap.ui.layout.SideContentVisibility / SideContentFallDown / SideContentPosition */
export type Ui5SideContentVisibility = 'AlwaysShow' | 'ShowAboveL' | 'ShowAboveM' | 'ShowAboveS' | 'NeverShow'
export type Ui5SideContentFallDown = 'BelowXL' | 'BelowL' | 'BelowM' | 'OnMinimumWidth'
export type Ui5SideContentPosition = 'End' | 'Begin'
export type Ui5DynamicSideContentBreakpoint = 'S' | 'M' | 'L' | 'XL'

export interface Ui5DynamicSideContentSettings {
  showSideContent: boolean
  showMainContent: boolean
  sideContentVisibility: Ui5SideContentVisibility
  sideContentFallDown: Ui5SideContentFallDown
  sideContentWidthM: string | null
  sideContentWidthL: string | null
  sideContentWidthXL: string | null
  equalSplit: boolean
  containerQuery: boolean
  sideContentPosition: Ui5SideContentPosition
}

/** The jQuery-maintained state of a grid cell: an ordered class list and inline styles. */
export interface Ui5DynamicSideContentCell {
  classes: string[]
  style: Map<string, string>
}

const S_M = 720
const M_L = 1024
const L_XL = 1440

/**
 * sap.ui.layout.DynamicSideContent as a state machine: the breakpoint, _SCVisible / _MCVisible, the spans and the two
 * grid cells exactly as DynamicSideContentRenderer renders them and DynamicSideContent#_changeGridState patches them.
 */
export class Ui5DynamicSideContentModel {
  breakpoint: Ui5DynamicSideContentBreakpoint | undefined
  width = 0
  scVisible: boolean | undefined
  mcVisible: boolean | undefined
  scSpan = 0
  mcSpan = 0
  fixedSideContent = false
  rendered = false
  /** _setSpanSize uses setProperty("scSpan" / "mcSpan") without suppressing invalidation: a span change re-renders. */
  invalidated = false
  main: Ui5DynamicSideContentCell = { classes: [], style: new Map() }
  side: Ui5DynamicSideContentCell = { classes: [], style: new Map() }

  constructor(public settings: Ui5DynamicSideContentSettings, private readonly onBreakpointChanged: (breakpoint: Ui5DynamicSideContentBreakpoint) => void = () => {}) {}

  /** _getBreakPointFromWidth */
  breakpointFromWidth(width: number): Ui5DynamicSideContentBreakpoint | undefined {
    if (width <= S_M && this.breakpoint !== 'S')
      return 'S'
    if (width > S_M && width <= M_L && this.breakpoint !== 'M')
      return 'M'
    if (width > M_L && width <= L_XL && this.breakpoint !== 'L')
      return 'L'
    if (width > L_XL && this.breakpoint !== 'XL')
      return 'XL'
    return this.breakpoint
  }

  /** _setBreakpointFromWidth: breakpointChanged fires on a change after the first breakpoint. */
  setBreakpointFromWidth(width: number) {
    const next = this.breakpointFromWidth(width)
    const current = this.breakpoint
    this.breakpoint = next
    if (current !== undefined && next !== current && next)
      this.onBreakpointChanged(next)
  }

  /** _setResizeData */
  setResizeData(size: Ui5DynamicSideContentBreakpoint | undefined, comparison: boolean) {
    const { sideContentVisibility: visibility, sideContentFallDown: fallDown } = this.settings
    if (!size)
      throw new Error('Invalid Breakpoint. Expected: S, M, L or XL')
    if (!comparison) {
      switch (size) {
        case 'S':
          this.setSpans(12, 12)
          if (this.settings.showSideContent && this.settings.showMainContent && this.mcVisible)
            this.scVisible = visibility === 'AlwaysShow'
          this.fixedSideContent = false
          break
        case 'M': {
          const sideWidth = Math.ceil((33.333 / 100) * this.width)
          if (fallDown === 'BelowL' || fallDown === 'BelowXL' || (sideWidth <= 320 && fallDown === 'OnMinimumWidth')) {
            this.setSpans(12, 12)
            this.fixedSideContent = false
          }
          else {
            this.setSpans(4, 8)
            this.fixedSideContent = true
          }
          this.scVisible = visibility === 'ShowAboveS' || visibility === 'AlwaysShow'
          this.mcVisible = true
          break
        }
        case 'L':
          this.setSpans(fallDown === 'BelowXL' ? 12 : 4, fallDown === 'BelowXL' ? 12 : 8)
          this.scVisible = visibility === 'ShowAboveS' || visibility === 'ShowAboveM' || visibility === 'AlwaysShow'
          this.mcVisible = true
          this.fixedSideContent = false
          break
        case 'XL':
          this.setSpans(3, 9)
          this.scVisible = visibility !== 'NeverShow'
          this.mcVisible = true
          this.fixedSideContent = false
          break
      }
    }
    else {
      if (size === 'S') {
        this.setSpans(12, 12)
        this.scVisible = false
      }
      else {
        this.setSpans(6, 6)
        this.scVisible = true
        this.mcVisible = true
      }
      this.fixedSideContent = false
    }
  }

  private setSpans(sc: number, mc: number) {
    if (this.scSpan !== sc || this.mcSpan !== mc)
      this.invalidated = true
    this.scSpan = sc
    this.mcSpan = mc
  }

  /** _shouldSetHeight (its _fixedSideContent typo is always undefined in SAPUI5, so it never counts). */
  shouldSetHeight() {
    const sameLine = this.scSpan + this.mcSpan === 12
    const both = Boolean(this.mcVisible && this.scVisible)
    const one = Boolean((!this.mcVisible && this.scVisible) || (this.mcVisible && !this.scVisible))
    return (sameLine && both) || one || this.settings.sideContentVisibility === 'NeverShow'
  }

  /** _getSideContentWidth */
  sideContentWidth() {
    switch (this.breakpoint) {
      case 'M': return this.settings.sideContentWidthM ?? ''
      case 'L': return this.settings.sideContentWidthL ?? ''
      case 'XL': return this.settings.sideContentWidthXL ?? ''
      default: return ''
    }
  }

  /** onBeforeRendering + DynamicSideContentRenderer + onAfterRendering for a fresh rendering. */
  render(windowWidth: number, containerWidth: number) {
    this.scVisible ??= this.settings.showSideContent
    this.mcVisible ??= this.settings.showMainContent
    if (!this.settings.containerQuery) {
      this.width = windowWidth
      this.setBreakpointFromWidth(windowWidth)
      this.setResizeData(this.breakpoint, this.settings.equalSplit)
    }
    // Invalidation in onBeforeRendering is part of this rendering.
    this.invalidated = false
    const setHeight = this.shouldSetHeight()
    const cell = (prefix: string, span: number, otherShown: boolean) => {
      const result: Ui5DynamicSideContentCell = { classes: [prefix], style: new Map() }
      let height = setHeight
      if (span && otherShown) {
        if (!this.sideContentWidth())
          result.classes.push(`sapUiDSCSpan${span}`)
      }
      else if (span) {
        result.classes.push('sapUiDSCSpan12')
        height = true
      }
      if (height)
        result.style.set('height', '100%')
      return result
    }
    this.main = cell('sapUiDSCM', this.mcSpan, this.settings.showSideContent && Boolean(this.scVisible))
    this.side = cell('sapUiDSCS', this.scSpan, this.settings.showMainContent && Boolean(this.mcVisible))
    this.rendered = true
    if (this.settings.containerQuery)
      this.adjustToScreenSize(windowWidth, containerWidth)
    this.changeGridState()
    this.applyScrollEnablement()
  }

  /**
   * _initScrolling: the vertical ScrollEnablement of each cell adds sapUiScrollDelegate and its overflow after every
   * rendering (a later _changeGridState may remove the class again, as in SAPUI5).
   */
  applyScrollEnablement() {
    for (const cell of [this.main, this.side]) {
      if (!cell.classes.includes('sapUiScrollDelegate'))
        cell.classes.push('sapUiScrollDelegate')
      cell.style.set('overflow', 'hidden auto')
    }
  }

  /** _adjustToScreenSize: window resize, or the parent width with containerQuery. */
  adjustToScreenSize(windowWidth: number, containerWidth: number) {
    this.width = this.settings.containerQuery ? containerWidth : windowWidth
    this.setResizeData(this.breakpointFromWidth(this.width), this.settings.equalSplit)
    this.changeGridState()
    this.setBreakpointFromWidth(this.width)
  }

  /** _changeGridState: the jQuery class / style updates of the two cells. */
  changeGridState() {
    if (!this.rendered)
      return
    const { main, side } = this
    const showMain = this.settings.showMainContent
    const showSide = this.settings.showSideContent
    const float = this.shouldSetHeight()
    const sideWidth = this.sideContentWidth()
    const add = (target: Ui5DynamicSideContentCell, name: string) => !target.classes.includes(name) && target.classes.push(name)
    const remove = (target: Ui5DynamicSideContentCell, name?: string) => target.classes = name ? target.classes.filter(value => value !== name) : []
    const css = (target: Ui5DynamicSideContentCell, values: Record<string, string>) => {
      for (const [name, value] of Object.entries(values)) {
        if (value === '')
          target.style.delete(name)
        else
          target.style.set(name, value)
      }
    }
    if (this.fixedSideContent && !sideWidth) {
      remove(side)
      add(side, 'sapUiDSCSCFixed')
      remove(main)
      add(main, 'sapUiDSCMCFixed')
    }
    else {
      remove(side, 'sapUiDSCSCFixed')
      remove(main, 'sapUiDSCMCFixed')
    }
    if (this.scVisible && this.mcVisible && showSide && showMain) {
      if (!this.fixedSideContent && (!sideWidth || this.settings.equalSplit)) {
        remove(main)
        add(main, `sapUiDSCSpan${this.mcSpan}`)
        remove(side)
        add(side, `sapUiDSCSpan${this.scSpan}`)
      }
      remove(main, 'sapUiHidden')
      remove(side, 'sapUiHidden')
      const width = sideWidth && float && !this.settings.equalSplit
      css(side, { width: width ? sideWidth : '', float: float ? 'left' : 'none', height: float ? '100%' : 'auto' })
      css(main, { width: width ? `calc(100% - ${sideWidth})` : '', float: float ? 'left' : 'none', height: float ? '100%' : 'auto' })
    }
    else if (!this.scVisible && !this.mcVisible) {
      add(main, 'sapUiHidden')
      add(side, 'sapUiHidden')
    }
    else if ((this.mcVisible && showMain) || (!showMain && !showSide)) {
      remove(main)
      add(main, 'sapUiDSCSpan12')
      css(main, { width: '' })
      add(side, 'sapUiHidden')
    }
    else if (this.scVisible && showSide) {
      remove(side)
      add(side, 'sapUiDSCSpan12')
      css(side, { width: '' })
      add(main, 'sapUiHidden')
    }
    add(main, 'sapUiDSCM')
    add(side, 'sapUiDSCS')
  }

  /** setShowSideContent / setShowMainContent (no re-rendering). */
  setShowSideContent(value: boolean) {
    if (value === this.settings.showSideContent)
      return
    this.settings.showSideContent = value
    this.scVisible = value
    if (this.rendered) {
      this.setResizeData(this.breakpoint, this.settings.equalSplit)
      if (this.breakpoint === 'S')
        this.mcVisible = true
      this.changeGridState()
    }
  }

  setShowMainContent(value: boolean) {
    if (value === this.settings.showMainContent)
      return
    this.settings.showMainContent = value
    this.mcVisible = value
    if (this.rendered) {
      this.setResizeData(this.breakpoint, this.settings.equalSplit)
      if (this.breakpoint === 'S')
        this.scVisible = true
      this.changeGridState()
    }
  }

  /** setSideContentVisibility (no re-rendering). */
  setSideContentVisibility(value: Ui5SideContentVisibility) {
    this.settings.sideContentVisibility = value
    if (this.rendered) {
      this.setResizeData(this.breakpoint, false)
      this.changeGridState()
    }
  }

  /** setEqualSplit (no re-rendering). */
  setEqualSplit(value: boolean) {
    this.mcVisible = true
    this.scVisible = true
    this.settings.equalSplit = value
    if (this.breakpoint) {
      this.setResizeData(this.breakpoint, value)
      this.changeGridState()
    }
  }

  /** toggle: on S, switch between main and side content. */
  toggle() {
    if (this.breakpoint !== 'S')
      return
    if (!this.settings.showMainContent) {
      this.settings.showMainContent = true
      this.mcVisible = false
    }
    if (!this.settings.showSideContent) {
      this.settings.showSideContent = true
      this.scVisible = false
    }
    if (this.mcVisible && !this.scVisible) {
      this.scVisible = true
      this.mcVisible = false
    }
    else if (!this.mcVisible && this.scVisible) {
      this.mcVisible = true
      this.scVisible = false
    }
    this.changeGridState()
  }

  isSideContentVisible() {
    return this.breakpoint === 'S' ? Boolean(this.scVisible) && this.settings.showSideContent : this.settings.showSideContent
  }

  isMainContentVisible() {
    return this.breakpoint === 'S' ? Boolean(this.mcVisible) && this.settings.showMainContent : this.settings.showMainContent
  }
}

export interface Ui5DynamicSideContentProps {
  id?: string
  showSideContent?: boolean
  showMainContent?: boolean
  sideContentVisibility?: Ui5SideContentVisibility
  sideContentFallDown?: Ui5SideContentFallDown
  /** Side content width (sap.ui.core.CSSSize) on M / L / XL; the main content takes the rest. */
  sideContentWidthM?: string | null
  sideContentWidthL?: string | null
  sideContentWidthXL?: string | null
  equalSplit?: boolean
  /** The breakpoint follows the parent width instead of the window width. */
  containerQuery?: boolean
  sideContentPosition?: Ui5SideContentPosition
}

export interface Ui5DynamicSideContentBreakpointChangedEvent {
  readonly type: 'breakpointChanged'
  readonly parameters: { currentBreakpoint: Ui5DynamicSideContentBreakpoint }
  getParameter: (name: 'currentBreakpoint') => Ui5DynamicSideContentBreakpoint
}

type Setter<T> = (value: T) => Ui5DynamicSideContentPublicApi
export interface Ui5DynamicSideContentPublicApi {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getShowSideContent: () => boolean
  setShowSideContent: Setter<boolean>
  getShowMainContent: () => boolean
  setShowMainContent: Setter<boolean>
  getSideContentVisibility: () => Ui5SideContentVisibility
  setSideContentVisibility: Setter<Ui5SideContentVisibility>
  getSideContentFallDown: () => Ui5SideContentFallDown
  setSideContentFallDown: Setter<Ui5SideContentFallDown>
  getSideContentWidthM: () => string | null
  setSideContentWidthM: Setter<string | null>
  getSideContentWidthL: () => string | null
  setSideContentWidthL: Setter<string | null>
  getSideContentWidthXL: () => string | null
  setSideContentWidthXL: Setter<string | null>
  getEqualSplit: () => boolean
  setEqualSplit: Setter<boolean>
  getContainerQuery: () => boolean
  setContainerQuery: Setter<boolean>
  getSideContentPosition: () => Ui5SideContentPosition
  setSideContentPosition: Setter<Ui5SideContentPosition>
  toggle: () => Ui5DynamicSideContentPublicApi
  getCurrentBreakpoint: () => Ui5DynamicSideContentBreakpoint | undefined
  isSideContentVisible: () => boolean
  isMainContentVisible: () => boolean
  getScrollDelegate: (control: HTMLElement | { getDomRef: () => HTMLElement | null }) => HTMLElement | undefined
}
