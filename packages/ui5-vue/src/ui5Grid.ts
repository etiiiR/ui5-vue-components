import type { Ui5GridData } from './ui5GridData'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5GridPosition = 'Left' | 'Center' | 'Right'
export type Ui5GridMedia = 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop'

export interface Ui5GridProps {
  id?: string
  /** Grid#width (sap.ui.core.CSSSize, default 100%). */
  width?: string
  /** Grid#vSpacing / hSpacing (rem): 0, 0.5, 1 or 2; other values fall back to 1. */
  vSpacing?: number
  hSpacing?: number
  position?: Ui5GridPosition
  /** Grid#defaultSpan (GridSpan, default "XL3 L3 M6 S12"). */
  defaultSpan?: string
  /** Grid#defaultIndent (GridIndent, default "XL0 L0 M0 S0"). */
  defaultIndent?: string
  /** Grid#containerQuery: the media class follows the Grid width instead of the window width. */
  containerQuery?: boolean
  ariaLabelledBy?: string[]
}

export interface Ui5GridMediaChangedEvent {
  readonly type: 'mediaChanged'
  readonly parameters: { media: Ui5GridMedia }
  getParameter: (name: 'media') => Ui5GridMedia
}

export interface Ui5GridPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getWidth: () => string
  setWidth: (value: string) => Ui5GridPublicApi
  getVSpacing: () => number
  setVSpacing: (value: number) => Ui5GridPublicApi
  getHSpacing: () => number
  setHSpacing: (value: number) => Ui5GridPublicApi
  getPosition: () => Ui5GridPosition
  setPosition: (value: Ui5GridPosition) => Ui5GridPublicApi
  getDefaultSpan: () => string
  setDefaultSpan: (value: string) => Ui5GridPublicApi
  getDefaultIndent: () => string
  setDefaultIndent: (value: string) => Ui5GridPublicApi
  getContainerQuery: () => boolean
  setContainerQuery: (value: boolean) => Ui5GridPublicApi
  getAccessibilityInfo: () => { children: unknown[] }
}

/** Device.media SAP_STANDARD_EXTENDED breakpoints (600 / 1024 / 1440). */
export const GRID_BREAKPOINTS = [600, 1024, 1440] as const
/** Device.media range of a window width (Control#_getCurrentMediaContainerRange). */
export function gridMediaForWindow(width: number): Ui5GridMedia {
  return width < GRID_BREAKPOINTS[0] ? 'Phone' : width < GRID_BREAKPOINTS[1] ? 'Tablet' : width < GRID_BREAKPOINTS[2] ? 'Desktop' : 'LargeDesktop'
}
/** Grid#_onParentResize (containerQuery): the breakpoints are inclusive upper bounds of the container width. */
export function gridMediaForContainer(width: number): Ui5GridMedia {
  return width <= GRID_BREAKPOINTS[0] ? 'Phone' : width <= GRID_BREAKPOINTS[1] ? 'Tablet' : width <= GRID_BREAKPOINTS[2] ? 'Desktop' : 'LargeDesktop'
}

/** GridRenderer: the spacing class suffix (0.5 -> "05"; anything but 0, 0.5, 1, 2 -> 1). */
export function gridSpacing(value: number): 0 | '05' | 1 | 2 {
  if (value === 0.5)
    return '05'
  return value === 0 || value === 1 || value === 2 ? value : 1
}

/** GridRenderer root classes and the width style (width minus the horizontal spacing). */
export function gridRootRendering(props: { width: string, vSpacing: number, hSpacing: number, position: string }, media: Ui5GridMedia) {
  const hSpacing = gridSpacing(props.hSpacing)
  const classes = ['sapUiRespGrid', `sapUiRespGridMedia-Std-${media}`, `sapUiRespGridHSpace${hSpacing}`, `sapUiRespGridVSpace${gridSpacing(props.vSpacing)}`]
  const position = props.position.toUpperCase()
  if (position === 'CENTER')
    classes.push('sapUiRespGridPosCenter')
  else if (position === 'RIGHT')
    classes.push('sapUiRespGridPosRight')
  let width: string | undefined
  if (props.width !== '100%' && props.width !== 'auto' && props.width !== 'inherit')
    width = hSpacing === 0 ? props.width : `calc(${props.width} - ${hSpacing}rem)`
  return { classes, width }
}

const INDENT_PATTERN = /^(XL(?:\d|1[01]))? ?(L(?:\d|1[01]))? ?(M(?:\d|1[01]))? ?(S(?:\d|1[01]))?$/i
const SPAN_PATTERN = /^(XL(?:[1-9]|1[0-2]))? ?(L(?:[1-9]|1[0-2]))? ?(M(?:[1-9]|1[0-2]))? ?(S(?:[1-9]|1[0-2]))?$/i
const INITIAL_SPAN = ['', 'XL3', 'L3', 'M6', 'S12']
const INITIAL_INDENT = ['', 'XL0', 'L0', 'M0', 'S0']

export interface Ui5GridItemContext {
  defaultSpan: string
  defaultIndent: string
  /** Grid#_getSpanXLChanged / _getIndentXLChanged: defaultSpan / defaultIndent were set with an XL value. */
  spanXLChanged: boolean
  indentXLChanged: boolean
}

const num = (value: unknown) => typeof value === 'number' ? value : null

/** GridRenderer: the classes of the wrapper around one content control (span, indent, line breaks, visibility, moves). */
export function gridItemClasses(layout: Ui5GridData | null, grid: Ui5GridItemContext, controlVisible = true): string[] {
  const classes: string[] = []
  const add = (value: string) => classes.push(value)
  const defaultSpan = SPAN_PATTERN.exec(grid.defaultSpan)
  const defaultIndent = INDENT_PATTERN.exec(grid.defaultIndent)
  let defaultIndentXLChanged = grid.indentXLChanged
  if (!controlVisible)
    add('sapUiRespGridSpanInvisible')
  if (layout) {
    const get = (name: string) => layout.getProperty(name as never) as unknown
    let cellSpanXLChanged = false
    if (get('linebreak') === true) {
      add('sapUiRespGridBreak')
    }
    else {
      let breakXLChanged = false
      if (get('linebreakXL') === true) {
        breakXLChanged = true
        add('sapUiRespGridBreakXL')
      }
      if (get('linebreakL') === true) {
        if (!breakXLChanged && !layout._getLinebreakXLChanged())
          add('sapUiRespGridBreakXL')
        add('sapUiRespGridBreakL')
      }
      if (get('linebreakM') === true)
        add('sapUiRespGridBreakM')
      if (get('linebreakS') === true)
        add('sapUiRespGridBreakS')
    }
    let spanL: string | number | undefined
    const spanValue = get('span') as string | null
    let span: RegExpExecArray | null
    if (!spanValue) {
      span = defaultSpan
    }
    else {
      span = SPAN_PATTERN.exec(spanValue)
      if (/XL/i.test(spanValue))
        cellSpanXLChanged = true
    }
    if (span) {
      const [spanXL, spanLarge, spanM, spanS] = ['spanXL', 'spanL', 'spanM', 'spanS'].map(name => num(get(name)))
      for (let index = 1; index < span.length; index++) {
        let value = span[index] || defaultSpan?.[index] || INITIAL_SPAN[index]!
        if (value.startsWith('L'))
          spanL = value.slice(1, 3)
        value = value.toUpperCase()
        if (value.startsWith('XL') && spanXL !== null && spanXL > 0 && spanXL < 13) {
          add(`sapUiRespGridSpanXL${spanXL}`)
          cellSpanXLChanged = true
        }
        else if (value.startsWith('L') && spanLarge !== null && spanLarge > 0 && spanLarge < 13) {
          add(`sapUiRespGridSpanL${spanLarge}`)
          spanL = spanLarge
        }
        else if (value.startsWith('M') && spanM !== null && spanM > 0 && spanM < 13) {
          add(`sapUiRespGridSpanM${spanM}`)
        }
        else if (value.startsWith('S') && spanS !== null && spanS > 0 && spanS < 13) {
          add(`sapUiRespGridSpanS${spanS}`)
        }
        else if (!value.startsWith('XL') || grid.spanXLChanged || cellSpanXLChanged) {
          add(`sapUiRespGridSpan${value}`)
        }
      }
      if (!grid.spanXLChanged && !cellSpanXLChanged)
        add(`sapUiRespGridSpanXL${spanL}`)
    }
    let indentL: string | number | undefined
    const indentValue = get('indent') as string | null
    let indent: RegExpExecArray | null
    if (!indentValue) {
      indent = defaultIndent
    }
    else {
      indent = INDENT_PATTERN.exec(indentValue)
      if (/XL/i.test(indentValue))
        defaultIndentXLChanged = true
    }
    if (!indent)
      indent = defaultIndent
    if (indent) {
      const [indentXL, indentLarge, indentM, indentS] = ['indentXL', 'indentL', 'indentM', 'indentS'].map(name => num(get(name)))
      for (let index = 1; index < indent.length; index++) {
        let value = indent[index] || (defaultIndent?.[index] ? defaultIndent[index]! : INITIAL_INDENT[index]!)
        if (!value)
          continue
        value = value.toUpperCase()
        if (value.startsWith('L'))
          indentL = value.slice(1, 3)
        if (value.startsWith('XL') && indentXL !== null && indentXL > 0 && indentXL < 12) {
          add(`sapUiRespGridIndentXL${indentXL}`)
          defaultIndentXLChanged = true
        }
        else if (value.startsWith('L') && indentLarge !== null && indentLarge > 0 && indentLarge < 12) {
          add(`sapUiRespGridIndentL${indentLarge}`)
          indentL = indentLarge
        }
        else if (value.startsWith('M') && indentM !== null && indentM > 0 && indentM < 12) {
          add(`sapUiRespGridIndentM${indentM}`)
        }
        else if (value.startsWith('S') && indentS !== null && indentS > 0 && indentS < 12) {
          add(`sapUiRespGridIndentS${indentS}`)
        }
        else if (!/^(?:XL0)? ?(?:L0)? ?(?:M0)? ?(?:S0)?$/.test(value)) {
          add(`sapUiRespGridIndent${value}`)
        }
      }
      if (!defaultIndentXLChanged && indentL && Number(indentL) > 0)
        add(`sapUiRespGridIndentXL${indentL}`)
    }
    for (const [property, suffix] of [['visibleXL', 'XL'], ['visibleL', 'L'], ['visibleM', 'M'], ['visibleS', 'S']] as const) {
      if (!get(property))
        add(`sapUiRespGridHidden${suffix}`)
    }
    for (const [property, prefix] of [['moveBackwards', 'Bwd'], ['moveForward', 'Fwd']] as const) {
      const move = get(property) as string | null
      const parts = move ? INDENT_PATTERN.exec(move) : null
      for (const part of parts?.slice(1) ?? []) {
        if (part)
          add(`sapUiRespGrid${prefix}${part.toUpperCase()}`)
      }
    }
    // GridData#_sStylesInternal (set by layouts such as the Form ResponsiveGridLayout).
    const internal = layout._getStylesInternal?.()
    if (typeof internal === 'string')
      internal.split(' ').forEach(add)
    return classes
  }
  // No GridData: the default span and indent; an XL value missing from them is derived from the L value ("X" + "L3").
  for (let index = 1; index < 5; index++) {
    let value = defaultSpan ? defaultSpan[index] : INITIAL_SPAN[index]
    if (!value)
      value = index === 1 && defaultSpan?.[index + 1] ? `X${defaultSpan[index + 1]}` : INITIAL_SPAN[index]!
    add(`sapUiRespGridSpan${value.toUpperCase()}`)
  }
  if (defaultIndent) {
    for (let index = 1; index < 5; index++) {
      let value = defaultIndent[index]
      if (!value)
        value = index === 1 && defaultIndent[index + 1] ? `X${defaultIndent[index + 1]}` : INITIAL_INDENT[index]!
      if ((!value.startsWith('X') && value.charAt(1) !== '0') || (value.startsWith('X') && value.charAt(2) !== '0'))
        add(`sapUiRespGridIndent${value.toUpperCase()}`)
    }
  }
  return classes
}
