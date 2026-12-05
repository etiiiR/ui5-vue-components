import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { createMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

/** sap.ui.layout.GridData settings (SAPUI5 1.153): the layoutData of a sap.ui.layout.Grid content control. */
export interface Ui5GridDataSettings {
  id?: string
  /** GridSpan, e.g. "XL3 L4 M6 S12". */
  span?: string | null
  spanXL?: number | null
  spanL?: number | null
  spanM?: number | null
  spanS?: number | null
  /** GridIndent, e.g. "L2 M1". */
  indent?: string | null
  indentXL?: number | null
  indentL?: number | null
  indentM?: number | null
  indentS?: number | null
  visibleXL?: boolean
  visibleL?: boolean
  visibleM?: boolean
  visibleS?: boolean
  moveBackwards?: string | null
  moveForward?: string | null
  linebreak?: boolean
  linebreakXL?: boolean
  linebreakL?: boolean
  linebreakM?: boolean
  linebreakS?: boolean
  /** Deprecated aliases (spanLarge = spanL, visibleOnLarge = visibleL, ...). */
  spanLarge?: number | null
  spanMedium?: number | null
  spanSmall?: number | null
  indentLarge?: number | null
  indentMedium?: number | null
  indentSmall?: number | null
  visibleOnLarge?: boolean
  visibleOnMedium?: boolean
  visibleOnSmall?: boolean
}

type Ui5GridDataValues = Required<Omit<Ui5GridDataSettings, 'id' | 'spanLarge' | 'spanMedium' | 'spanSmall' | 'indentLarge' | 'indentMedium' | 'indentSmall' | 'visibleOnLarge' | 'visibleOnMedium' | 'visibleOnSmall'>>

const ui5LayoutDataMetadata = createMetadata('sap.ui.core.LayoutData', 'sap.ui.core', ui5ElementMetadata, {}, {}, {}, {}, {}, ['invalidate', 'setLayoutData'], { stereotype: 'element', abstract: true })
const int = (name: string, deprecated = false) => ({ name, type: 'int', defaultValue: null, group: 'Behavior', ...(deprecated ? { deprecated: true } : {}) })
const bool = (name: string, defaultValue: boolean, group = 'Behavior', deprecated = false) => ({ name, type: 'boolean', defaultValue, group, ...(deprecated ? { deprecated: true } : {}) })

/** Public sap.ui.layout.GridData metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5GridDataMetadata = createMetadata(
  'sap.ui.layout.GridData',
  'sap.ui.layout',
  ui5LayoutDataMetadata,
  {
    span: { name: 'span', type: 'sap.ui.layout.GridSpan', defaultValue: null, group: 'Behavior' },
    spanXL: int('spanXL'),
    spanL: int('spanL'),
    spanM: int('spanM'),
    spanS: int('spanS'),
    indent: { name: 'indent', type: 'sap.ui.layout.GridIndent', defaultValue: null, group: 'Behavior' },
    indentXL: int('indentXL'),
    indentL: int('indentL'),
    indentM: int('indentM'),
    indentS: int('indentS'),
    visibleXL: bool('visibleXL', true),
    visibleL: bool('visibleL', true),
    visibleM: bool('visibleM', true),
    visibleS: bool('visibleS', true),
    moveBackwards: { name: 'moveBackwards', type: 'sap.ui.layout.GridIndent', defaultValue: null, group: 'Misc' },
    moveForward: { name: 'moveForward', type: 'sap.ui.layout.GridIndent', defaultValue: null, group: 'Misc' },
    linebreak: bool('linebreak', false, 'Misc'),
    linebreakXL: bool('linebreakXL', false, 'Misc'),
    linebreakL: bool('linebreakL', false, 'Misc'),
    linebreakM: bool('linebreakM', false, 'Misc'),
    linebreakS: bool('linebreakS', false, 'Misc'),
    spanLarge: int('spanLarge', true),
    spanMedium: int('spanMedium', true),
    spanSmall: int('spanSmall', true),
    indentLarge: int('indentLarge', true),
    indentMedium: int('indentMedium', true),
    indentSmall: int('indentSmall', true),
    visibleOnLarge: bool('visibleOnLarge', true, 'Behavior', true),
    visibleOnMedium: bool('visibleOnMedium', true, 'Behavior', true),
    visibleOnSmall: bool('visibleOnSmall', true, 'Behavior', true),
  },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'element' },
)

type Ui5GridDataAccessors = {
  [K in keyof Ui5GridDataValues as `get${Capitalize<K>}`]: () => Ui5GridDataValues[K]
} & {
  [K in keyof Ui5GridDataValues as `set${Capitalize<K>}`]: (value: Ui5GridDataValues[K]) => Ui5GridData
}

export type Ui5GridData = Ui5GridDataAccessors & {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getId: () => string
  getProperty: <K extends keyof Ui5GridDataValues>(name: K) => Ui5GridDataValues[K]
  setProperty: <K extends keyof Ui5GridDataValues>(name: K, value: Ui5GridDataValues[K]) => Ui5GridData
  /** GridData#_getLinebreakXLChanged: linebreakXL was set explicitly (setLinebreakXL). */
  _getLinebreakXLChanged: () => boolean
  /** GridData#_setStylesInternal: extra wrapper classes set by layouts such as the Form ResponsiveGridLayout. */
  _setStylesInternal: (styles: string | undefined) => Ui5GridData
  _getStylesInternal: () => string | undefined
}

let gridDataCount = 0
const aliases: Record<string, keyof Ui5GridDataValues> = { spanLarge: 'spanL', spanMedium: 'spanM', spanSmall: 'spanS', indentLarge: 'indentL', indentMedium: 'indentM', indentSmall: 'indentS', visibleOnLarge: 'visibleL', visibleOnMedium: 'visibleM', visibleOnSmall: 'visibleS' }
const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)

/** new sap.ui.layout.GridData(settings): an object with the GridData property accessors (deprecated aliases map onto spanL, ...). */
export function createUi5GridData(settings: Ui5GridDataSettings = {}): Ui5GridData {
  const id = settings.id ?? `__data${gridDataCount++}`
  const values: Record<string, unknown> = {}
  for (const [name, entry] of Object.entries(ui5GridDataMetadata.getAllProperties())) {
    if (!aliases[name])
      values[name] = (entry as { defaultValue: unknown }).defaultValue
  }
  let linebreakXLChanged = false
  let stylesInternal: string | undefined
  const data = {
    getMetadata: () => ui5GridDataMetadata,
    isA: (name: string | string[]) => Array.isArray(name) ? name.some(type => ui5GridDataMetadata.isA(type)) : ui5GridDataMetadata.isA(name),
    getId: () => id,
    getProperty: (name: string) => values[aliases[name] ?? name],
    setProperty(name: string, value: unknown) {
      values[aliases[name] ?? name] = value
      if ((aliases[name] ?? name) === 'linebreakXL')
        linebreakXLChanged = true
      return data
    },
    _getLinebreakXLChanged: () => linebreakXLChanged,
    _setStylesInternal(styles: string | undefined) {
      stylesInternal = styles && styles.length > 0 ? styles : undefined
      return data
    },
    _getStylesInternal: () => stylesInternal,
  } as unknown as Ui5GridData & Record<string, unknown>
  for (const name of [...Object.keys(values), ...Object.keys(aliases)]) {
    data[`get${capitalize(name)}`] = () => data.getProperty(name as keyof Ui5GridDataValues)
    data[`set${capitalize(name)}`] = (value: never) => data.setProperty(name as keyof Ui5GridDataValues, value)
  }
  for (const [name, value] of Object.entries(settings)) {
    if (name !== 'id' && value !== undefined)
      data.setProperty(name as keyof Ui5GridDataValues, value as never)
  }
  return data
}

/** A child's layoutData: a GridData object, or GridData settings (converted once per settings object). */
const converted = new WeakMap<object, Ui5GridData>()
export function toUi5GridData(value: unknown): Ui5GridData | null {
  if (!value || typeof value !== 'object')
    return null
  const candidate = value as Partial<Ui5GridData>
  if (typeof candidate.isA === 'function')
    return candidate.isA('sap.ui.layout.GridData') ? candidate as Ui5GridData : null
  let data = converted.get(value)
  if (!data) {
    data = createUi5GridData(value as Ui5GridDataSettings)
    converted.set(value, data)
  }
  return data
}
