export interface Ui5ProductSwitchItemProps {
  id?: string
  /** Icon URI (sap-icon://). */
  src?: string | null
  /** Image URL, rendered in a transparent square Avatar and winning over src. */
  imageSrc?: string | null
  title?: string | null
  subTitle?: string | null
  /** Navigation target for the host (data only, like SAPUI5). */
  targetSrc?: string | null
  target?: string | null
  tooltip?: string | null
}

export interface Ui5ProductSwitchProps {
  id?: string
  items?: Ui5ProductSwitchItemProps[]
  /** Association selectedItem: the id of the selected item. */
  selectedItem?: string | null
}

export interface Ui5ProductSwitchChangeEvent {
  itemPressed: Ui5ProductSwitchItemProps & { id: string }
}

export interface Ui5ProductSwitchPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
}

export type Ui5ProductSwitchLayout = 'layoutXS' | 'layoutS' | 'layoutM' | 'layoutL' | 'layoutXL'

/** GridContainer breakpoints (container width in px). */
export function ui5ProductSwitchLayoutFor(width: number): Ui5ProductSwitchLayout {
  if (width < 375)
    return 'layoutXS'
  if (width < 600)
    return 'layoutS'
  if (width < 1024)
    return 'layoutM'
  return width < 1440 ? 'layoutL' : 'layoutXL'
}

/** ProductSwitch#_gridContainerItemsUpdate: the default layout has three columns up to six items. */
export function ui5ProductSwitchColumns(count: number, layout: Ui5ProductSwitchLayout) {
  if (layout === 'layoutS' || layout === 'layoutXS')
    return 1
  // layoutM is fixed to three columns; the default layout (L, XL) follows the item count.
  return layout === 'layoutM' || count <= 6 ? 3 : 4
}
