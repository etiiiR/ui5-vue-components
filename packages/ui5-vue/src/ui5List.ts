import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListBaseEventType, Ui5ListBaseProps, Ui5ListBasePublicApi, Ui5ListItem, Ui5ListMode } from './ui5ListBase'

export type Ui5ListBackgroundDesign = 'Solid' | 'Translucent' | 'Transparent'
export interface Ui5ListProps extends Ui5ListBaseProps {
  backgroundDesign?: Ui5ListBackgroundDesign
}
export type Ui5ListPublicApi = Ui5ListBasePublicApi & {
  getMetadata: () => Ui5ManagedObjectMetadata
  getAriaRole: () => 'list' | 'listbox'
  applyAriaRole: (role: 'list' | 'listbox') => Ui5ListPublicApi
  getBackgroundDesign: () => Ui5ListBackgroundDesign
  setBackgroundDesign: (design: Ui5ListBackgroundDesign) => Ui5ListPublicApi
  setSkipGroupHeaderFocus: (skip: boolean) => Ui5ListPublicApi
  getSkipGroupHeaderFocus: () => boolean
}
export interface Ui5ListEvent {
  type: Ui5ListBaseEventType
  target: Ui5ListPublicApi
  parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5ListPublicApi
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type { Ui5ListItem, Ui5ListMode }
