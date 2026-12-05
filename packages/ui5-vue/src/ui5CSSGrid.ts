import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** sap.ui.layout.cssgrid.CSSGridAutoFlow */
export type Ui5CSSGridAutoFlow = 'Row' | 'Column' | 'RowDense' | 'ColumnDense'

/** sap.ui.layout.cssgrid.GridSettings (also the properties of GridBasicLayout and CSSGrid itself). */
export interface Ui5CSSGridSettings {
  gridTemplateColumns?: string
  gridTemplateRows?: string
  gridRowGap?: string
  gridColumnGap?: string
  gridGap?: string
  gridAutoRows?: string
  gridAutoColumns?: string
  gridAutoFlow?: Ui5CSSGridAutoFlow
}

/** The sap.ui.layout.cssgrid.GridLayoutBase implementations a CSSGrid customLayout can be. */
export type Ui5CSSGridLayout
  = ({ type: 'GridBasicLayout' } & Ui5CSSGridSettings)
    | { type: 'GridBoxLayout', boxMinWidth?: string, boxWidth?: string, boxesPerRowConfig?: string }
    | { type: 'GridResponsiveLayout', containerQuery?: boolean, layout?: Ui5CSSGridSettings, layoutS?: Ui5CSSGridSettings, layoutM?: Ui5CSSGridSettings, layoutL?: Ui5CSSGridSettings, layoutXL?: Ui5CSSGridSettings }
    | { type: 'ResponsiveColumnLayout' }

/** Item layoutData: GridItemLayoutData settings, or ResponsiveColumnItemLayoutData (columns / rows). */
export interface Ui5CSSGridItemLayoutData {
  gridColumnStart?: string
  gridColumnEnd?: string
  gridRowStart?: string
  gridRowEnd?: string
  gridColumn?: string
  gridRow?: string
}
export interface Ui5ResponsiveColumnItemLayoutData {
  type: 'ResponsiveColumnItemLayoutData'
  columns?: number
  rows?: number
}

const GRID_PROPERTIES: ReadonlyArray<[keyof Ui5CSSGridSettings, string]> = [
  ['gridTemplateColumns', 'grid-template-columns'],
  ['gridTemplateRows', 'grid-template-rows'],
  ['gridGap', 'grid-gap'],
  ['gridColumnGap', 'grid-column-gap'],
  ['gridRowGap', 'grid-row-gap'],
  ['gridAutoRows', 'grid-auto-rows'],
  ['gridAutoColumns', 'grid-auto-columns'],
  ['gridAutoFlow', 'grid-auto-flow'],
]
const AUTO_FLOW: Record<Ui5CSSGridAutoFlow, string> = { Row: 'row', Column: 'column', RowDense: 'row dense', ColumnDense: 'column dense' }

/** GridLayoutBase#addGridStyles (static layouts) / #_setGridLayout (responsive ones): the CSS grid properties of settings. */
export function cssGridSettingsStyle(settings: Ui5CSSGridSettings | null | undefined): Array<[string, string]> {
  if (!settings)
    return []
  const result: Array<[string, string]> = []
  for (const [property, css] of GRID_PROPERTIES) {
    const value = property === 'gridAutoFlow' ? AUTO_FLOW[settings.gridAutoFlow ?? 'Row'] : settings[property] ?? ''
    if (value !== '')
      result.push([css, value])
  }
  return result
}

/** Device.media "StdExt" range of a width: Phone < 600, Tablet < 1024, Desktop < 1440, LargeDesktop. */
export type Ui5CSSGridRange = 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop'
export function cssGridRange(width: number): Ui5CSSGridRange {
  return width < 600 ? 'Phone' : width < 1024 ? 'Tablet' : width < 1440 ? 'Desktop' : 'LargeDesktop'
}
const RANGE_SUFFIX: Record<Ui5CSSGridRange, 'S' | 'M' | 'L' | 'XL'> = { Phone: 'S', Tablet: 'M', Desktop: 'L', LargeDesktop: 'XL' }

/** GridResponsiveLayout#setActiveLayout: the size class and the settings of the range (falling back to layout). */
export function cssGridResponsiveState(layout: Extract<Ui5CSSGridLayout, { type: 'GridResponsiveLayout' }>, range: Ui5CSSGridRange) {
  const name = `layout${RANGE_SUFFIX[range]}` as 'layoutS' | 'layoutM' | 'layoutL' | 'layoutXL'
  const activeLayout = layout[name] ? name : 'layout'
  return { sizeClass: `sapUiLayoutCSSGrid${RANGE_SUFFIX[range]}`, activeLayout, settings: layout[activeLayout] ?? null }
}

const SPAN_PATTERN = /^(XL(?:[1-9]|1[0-2]))? ?(L(?:[1-9]|1[0-2]))? ?(M(?:[1-9]|1[0-2]))? ?(S(?:[1-9]|1[0-2]))?$/i
/** GridBoxLayout: template columns from the box width, and the boxes-per-row span classes when there is none. */
export function cssGridBoxLayout(layout: Extract<Ui5CSSGridLayout, { type: 'GridBoxLayout' }>) {
  const hasBoxWidth = Boolean(layout.boxWidth || layout.boxMinWidth)
  const gridTemplateColumns = layout.boxWidth ? `repeat(auto-fit, ${layout.boxWidth})` : layout.boxMinWidth ? `repeat(auto-fit, minmax(${layout.boxMinWidth}, 1fr))` : ''
  const spanClasses: string[] = []
  if (!hasBoxWidth) {
    const span = SPAN_PATTERN.exec(layout.boxesPerRowConfig || 'XL7 L6 M4 S2')
    const found: Record<string, string> = {}
    for (const part of span?.slice(1) ?? []) {
      if (!part)
        continue
      const value = part.toUpperCase()
      const key = value.startsWith('XL') ? 'XL' : value.charAt(0)
      const count = Number.parseInt(value.slice(key.length))
      if (count > 0 && count < 13)
        found[key] = `sapUiLayoutCSSGridBoxLayoutSpan${value}`
    }
    spanClasses.push(found.XL ?? 'sapUiLayoutCSSGridBoxLayoutSpanXL7', found.L ?? 'sapUiLayoutCSSGridBoxLayoutSpanL6', found.M ?? 'sapUiLayoutCSSGridBoxLayoutSpanM4', found.S ?? 'sapUiLayoutCSSGridBoxLayoutSpanS2')
  }
  return { hasBoxWidth, settings: { gridTemplateColumns, gridGap: '0.5rem 0.5rem' } satisfies Ui5CSSGridSettings, spanClasses }
}
export function cssGridBoxSizeClass(width: number) {
  return `sapUiLayoutCSSGridBoxLayoutSize${RANGE_SUFFIX[cssGridRange(width)]}`
}

/** ResponsiveColumnLayout "RCLRangeSet" (600 / 1024 / 1280 / 1440 / 1680 / 1920). */
export function cssGridResponsiveColumnRange(width: number) {
  const limits: Array<[number, string]> = [[600, 'S'], [1024, 'M'], [1280, 'ML'], [1440, 'L'], [1680, 'XL'], [1920, 'XXL']]
  return limits.find(([limit]) => width < limit)?.[1] ?? 'XXXL'
}

const ITEM_PROPERTIES: ReadonlyArray<[keyof Ui5CSSGridItemLayoutData, string]> = [
  ['gridColumnStart', 'grid-column-start'],
  ['gridColumnEnd', 'grid-column-end'],
  ['gridRowStart', 'grid-row-start'],
  ['gridRowEnd', 'grid-row-end'],
  ['gridColumn', 'grid-column'],
  ['gridRow', 'grid-row'],
]
/** GridItemLayoutData#setItemStyles / ResponsiveColumnItemLayoutData#setItemStyles: the inline styles of one item. */
export function cssGridItemStyle(layoutData: Ui5CSSGridItemLayoutData | Ui5ResponsiveColumnItemLayoutData | null | undefined): Array<[string, string]> {
  if (!layoutData)
    return []
  if ('type' in layoutData && layoutData.type === 'ResponsiveColumnItemLayoutData')
    return [['grid-row', `span ${layoutData.rows ?? 1}`], ['grid-column', `span ${layoutData.columns ?? 1}`]]
  const data = layoutData as Ui5CSSGridItemLayoutData
  // The properties are applied one by one to the element style; an empty value removes the property, and removing the
  // grid-column / grid-row shorthand also removes its start / end longhands (so those only survive with the shorthand).
  const styles = new Map<string, string>()
  const longhands: Record<string, string[]> = { 'grid-column': ['grid-column-start', 'grid-column-end'], 'grid-row': ['grid-row-start', 'grid-row-end'] }
  for (const [property, css] of ITEM_PROPERTIES) {
    const value = data[property]
    if (value === '0' || value) {
      for (const longhand of longhands[css] ?? [])
        styles.delete(longhand)
      styles.set(css, value)
    }
    else {
      styles.delete(css)
      for (const longhand of longhands[css] ?? [])
        styles.delete(longhand)
    }
  }
  return [...styles]
}

export interface Ui5CSSGridProps extends Ui5CSSGridSettings {
  id?: string
  width?: string
  customLayout?: Ui5CSSGridLayout | null
}

export interface Ui5CSSGridLayoutChangeEvent {
  readonly type: 'layoutChange'
  readonly parameters: { layout: string }
  getParameter: (name: 'layout') => string
}

export interface Ui5CSSGridPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getWidth: () => string
  setWidth: (value: string) => Ui5CSSGridPublicApi
  getGridTemplateColumns: () => string
  setGridTemplateColumns: (value: string) => Ui5CSSGridPublicApi
  getGridTemplateRows: () => string
  setGridTemplateRows: (value: string) => Ui5CSSGridPublicApi
  getGridRowGap: () => string
  setGridRowGap: (value: string) => Ui5CSSGridPublicApi
  getGridColumnGap: () => string
  setGridColumnGap: (value: string) => Ui5CSSGridPublicApi
  getGridGap: () => string
  setGridGap: (value: string) => Ui5CSSGridPublicApi
  getGridAutoRows: () => string
  setGridAutoRows: (value: string) => Ui5CSSGridPublicApi
  getGridAutoColumns: () => string
  setGridAutoColumns: (value: string) => Ui5CSSGridPublicApi
  getGridAutoFlow: () => Ui5CSSGridAutoFlow
  setGridAutoFlow: (value: Ui5CSSGridAutoFlow) => Ui5CSSGridPublicApi
  getCustomLayout: () => Ui5CSSGridLayout | null
  setCustomLayout: (value: Ui5CSSGridLayout | null) => Ui5CSSGridPublicApi
  /** IGridConfigurable#getGridDomRefs / #getGridLayoutConfiguration */
  getGridDomRefs: () => HTMLElement[]
  getGridLayoutConfiguration: () => Ui5CSSGridLayout
}

/**
 * GridLayoutBase#addGridStyles / #setItemStyles of a layout: the container classes (sapUiLayoutCSSGrid and the layout's
 * size / span classes), the display:grid settings styles, the active responsive layout name and the item class.
 */
export function cssGridLayoutRendering(layout: Ui5CSSGridLayout, widths: { gridWidth: number, parentWidth: number, windowWidth: number }) {
  const classes = ['sapUiLayoutCSSGrid']
  let settings: Ui5CSSGridSettings | null = null
  let layoutName: string | null = null
  if (layout.type === 'GridBasicLayout') {
    settings = layout
  }
  else if (layout.type === 'GridBoxLayout') {
    const box = cssGridBoxLayout(layout)
    classes.push(...box.spanClasses, 'sapUiLayoutCSSGridBoxLayoutContainer')
    if (!box.hasBoxWidth && widths.gridWidth)
      classes.push(cssGridBoxSizeClass(widths.gridWidth))
    settings = box.settings
  }
  else if (layout.type === 'GridResponsiveLayout') {
    const state = cssGridResponsiveState(layout, cssGridRange(layout.containerQuery ? widths.gridWidth : widths.windowWidth))
    classes.push(state.sizeClass)
    settings = state.settings
    layoutName = state.activeLayout
  }
  else {
    classes.push('sapUiLayoutCSSGridRCL')
    if (widths.parentWidth) {
      layoutName = cssGridResponsiveColumnRange(widths.parentWidth)
      classes.push(`sapUiLayoutCSSGridRCL-Layout${layoutName}`)
    }
  }
  const style: Record<string, string> = { display: 'grid' }
  for (const [name, value] of cssGridSettingsStyle(settings))
    style[name] = value
  return { classes, style, layoutName, itemClass: layout.type === 'GridBoxLayout' ? 'sapUiLayoutCSSGridItem' : undefined }
}
