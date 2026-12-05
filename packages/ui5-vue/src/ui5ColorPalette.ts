import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export const ui5ColorPaletteDefaultColors = [
  'gold',
  'darkorange',
  'indianred',
  'darkmagenta',
  'cornflowerblue',
  'deepskyblue',
  'darkcyan',
  'olivedrab',
  'darkslategray',
  'azure',
  'white',
  'lightgray',
  'darkgray',
  'dimgray',
  'black',
] as const

export interface Ui5ColorPaletteProps {
  id?: string
  visible?: boolean
  colors?: string[]
  selectedColor?: string | null
  _isInPopover?: boolean
}

export interface Ui5ColorPaletteColorSelectEvent {
  readonly type: 'colorSelect'
  readonly target: Ui5ColorPalettePublicApi
  readonly parameters: Readonly<{ value: string | null, defaultAction: boolean }>
  getId: () => 'colorSelect'
  getSource: () => Ui5ColorPalettePublicApi
  getParameter: (name: 'value' | 'defaultAction') => string | boolean | null | undefined
  getParameters: () => Readonly<{ value: string | null, defaultAction: boolean }>
}

export interface Ui5ColorPalettePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ColorPalettePublicApi
  getColors: () => string[]
  setColors: (value: string[]) => Ui5ColorPalettePublicApi
  getSelectedColor: () => string | null
  setSelectedColor: (value: string | null) => Ui5ColorPalettePublicApi
  getProperty: (name: keyof Ui5ColorPaletteProps) => unknown
  setProperty: (name: keyof Ui5ColorPaletteProps, value: unknown) => Ui5ColorPalettePublicApi
  pushToRecentColors: (value: string) => Ui5ColorPalettePublicApi
  setColorPickerSelectedColor: (value: string) => Ui5ColorPalettePublicApi
  _setDefaultColor: (value: string | null) => Ui5ColorPalettePublicApi
  _getDefaultColor: () => string | null
  _setShowDefaultColorButton: (value: boolean) => Ui5ColorPalettePublicApi
  _getShowDefaultColorButton: () => boolean
  _setShowMoreColorsButton: (value: boolean) => Ui5ColorPalettePublicApi
  _getShowMoreColorsButton: () => boolean
  _setShowRecentColorsSection: (value: boolean) => Ui5ColorPalettePublicApi
  _getShowRecentColorsSection: () => boolean
  _getRecentColors: () => string[]
  _setDisplayMode: (value: string) => Ui5ColorPalettePublicApi
  _getDisplayMode: () => string
}

export interface Ui5ColorPaletteNamedColor {
  name: string
  hex: string
}
