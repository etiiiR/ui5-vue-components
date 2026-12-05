import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ContentConfigType = 'Text' | 'Link'
export type Ui5LinkAccessibleRole = 'Default' | 'Button'

export interface Ui5ContentConfig {
  type?: Ui5ContentConfigType
  text?: string
  href?: string | null
  accessibleRole?: Ui5LinkAccessibleRole
}

export interface Ui5TileAttributeProps {
  id?: string
  visible?: boolean
  /** SAP `key`; named `attributeKey` because Vue reserves `key` for VNode identity. */
  attributeKey?: number
  label?: string | null
  contentConfig?: Ui5ContentConfig | null
  layoutData?: unknown
  tooltip?: Ui5ElementTooltip
}

export interface Ui5TileAttributePublicApi extends Ui5ControlStyleClassApi<Ui5TileAttributePublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5TileAttributePublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getKey: () => number
  setKey: (value: number) => Ui5TileAttributePublicApi
  getLabel: () => string | null
  setLabel: (value: string | null) => Ui5TileAttributePublicApi
  getContentConfig: () => Ui5ContentConfig | null
  setContentConfig: (value: Ui5ContentConfig | null) => Ui5TileAttributePublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5TileAttributePublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5TileAttributePublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5TileAttributePublicApi
  destroyLayoutData: () => Ui5TileAttributePublicApi
  getProperty: (name: 'key' | 'label' | 'visible') => number | string | boolean | null
  setProperty: (name: 'key' | 'label' | 'visible', value: number | string | boolean | null) => Ui5TileAttributePublicApi
  getAggregation: {
    (name: 'contentConfig'): Ui5ContentConfig | null
    (name: 'tooltip'): Ui5ElementTooltip
    (name: 'layoutData'): unknown
    (name: string): unknown
  }
  setAggregation: (name: string, value: unknown) => Ui5TileAttributePublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5TileAttributePublicApi
}
