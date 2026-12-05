import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5ColorPalettePopoverProps {
  id?: string
  defaultColor?: string | null
  colors?: string[]
  selectedColor?: string | null
  showDefaultColorButton?: boolean
  showMoreColorsButton?: boolean
  showRecentColorsSection?: boolean
  displayMode?: 'Default' | 'Large' | 'Simplified'
}

export interface Ui5ColorPalettePopoverColorSelectEvent {
  readonly type: 'colorSelect'
  readonly target: Ui5ColorPalettePopoverPublicApi
  readonly parameters: Readonly<{ value: string | null, defaultAction: boolean }>
  getId: () => 'colorSelect'
  getSource: () => Ui5ColorPalettePopoverPublicApi
  getParameter: (name: 'value' | 'defaultAction') => string | boolean | null | undefined
  getParameters: () => Readonly<{ value: string | null, defaultAction: boolean }>
}

export interface Ui5ColorPalettePopoverPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getDefaultColor: () => string | null
  setDefaultColor: (value: string | null) => Ui5ColorPalettePopoverPublicApi
  getColors: () => string[]
  setColors: (value: string[]) => Ui5ColorPalettePopoverPublicApi
  getSelectedColor: () => string | null
  setSelectedColor: (value: string | null) => Ui5ColorPalettePopoverPublicApi
  getShowDefaultColorButton: () => boolean
  setShowDefaultColorButton: (value: boolean) => Ui5ColorPalettePopoverPublicApi
  getShowMoreColorsButton: () => boolean
  setShowMoreColorsButton: (value: boolean) => Ui5ColorPalettePopoverPublicApi
  getShowRecentColorsSection: () => boolean
  setShowRecentColorsSection: (value: boolean) => Ui5ColorPalettePopoverPublicApi
  getDisplayMode: () => Ui5ColorPalettePopoverProps['displayMode']
  setDisplayMode: (value: NonNullable<Ui5ColorPalettePopoverProps['displayMode']>) => Ui5ColorPalettePopoverPublicApi
  getProperty: (name: keyof Ui5ColorPalettePopoverProps) => unknown
  setProperty: (name: keyof Ui5ColorPalettePopoverProps, value: unknown) => Ui5ColorPalettePopoverPublicApi
  openBy: (control: HTMLElement | { getDomRef: () => HTMLElement | null }) => Ui5ColorPalettePopoverPublicApi
  close: () => Ui5ColorPalettePopoverPublicApi
  setColorPickerSelectedColor: (color: string) => Ui5ColorPalettePopoverPublicApi
}
