import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5PanelBackgroundDesign = 'Solid' | 'Transparent' | 'Translucent'
export type Ui5PanelAccessibleRole = 'Form' | 'Region' | 'Complementary' | 'None'

export interface Ui5PanelProps {
  id?: string
  headerText?: string
  width?: string
  height?: string
  expandable?: boolean
  expanded?: boolean
  expandAnimation?: boolean
  backgroundDesign?: Ui5PanelBackgroundDesign
  accessibleRole?: Ui5PanelAccessibleRole
  stickyHeader?: boolean
}

export interface Ui5PanelExpandEvent {
  type: 'expand'
  parameters: Readonly<{ expand: boolean, triggeredByInteraction: boolean }>
  getId: () => 'expand'
  getParameter: (name: 'expand' | 'triggeredByInteraction') => boolean
  getParameters: () => Readonly<{ expand: boolean, triggeredByInteraction: boolean }>
}

export interface Ui5PanelPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getHeaderText: () => string
  setHeaderText: (value: string) => Ui5PanelPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5PanelPublicApi
  getHeight: () => string
  setHeight: (value: string) => Ui5PanelPublicApi
  getExpandable: () => boolean
  setExpandable: (value: boolean) => Ui5PanelPublicApi
  getExpanded: () => boolean
  setExpanded: (value: boolean) => Ui5PanelPublicApi
  getBackgroundDesign: () => Ui5PanelBackgroundDesign
  setBackgroundDesign: (value: Ui5PanelBackgroundDesign) => Ui5PanelPublicApi
  getAccessibleRole: () => Ui5PanelAccessibleRole
  setAccessibleRole: (value: Ui5PanelAccessibleRole) => Ui5PanelPublicApi
  getStickyHeader: () => boolean
  setStickyHeader: (value: boolean) => Ui5PanelPublicApi
}
