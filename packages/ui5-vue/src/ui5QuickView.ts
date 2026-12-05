import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5QuickViewBaseEvent, Ui5QuickViewBaseProps, Ui5QuickViewBasePublicApi } from './ui5QuickViewBase'

export type Ui5QuickViewPlacement = 'Left' | 'Right' | 'Top' | 'Bottom' | 'Vertical' | 'VerticalPreferedTop' | 'VerticalPreferredTop' | 'VerticalPreferedBottom' | 'VerticalPreferredBottom' | 'Horizontal' | 'HorizontalPreferedRight' | 'HorizontalPreferredRight' | 'HorizontalPreferedLeft' | 'HorizontalPreferredLeft' | 'PreferredLeftOrFlip' | 'PreferredRightOrFlip' | 'PreferredTopOrFlip' | 'PreferredBottomOrFlip' | 'Auto'
export type Ui5QuickViewAnchor = HTMLElement | { getDomRef: () => HTMLElement | null }
export interface Ui5QuickViewProps extends Ui5QuickViewBaseProps {
  placement?: Ui5QuickViewPlacement
  width?: string
}
export interface Ui5QuickViewPopupEvent {
  type: 'afterOpen' | 'afterClose' | 'beforeOpen' | 'beforeClose'
  target: Ui5QuickViewPublicApi
  parameters: { openBy: Ui5QuickViewAnchor | null, origin?: HTMLElement }
  getId: () => string
  getSource: () => Ui5QuickViewPublicApi
  getParameters: () => Ui5QuickViewPopupEvent['parameters']
}
export interface Ui5QuickViewPublicApi extends Omit<Ui5QuickViewBasePublicApi, 'getDomRef'> {
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  getPlacement: () => Ui5QuickViewPlacement
  setPlacement: (value: Ui5QuickViewPlacement) => Ui5QuickViewPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5QuickViewPublicApi
  openBy: (anchor: Ui5QuickViewAnchor) => Ui5QuickViewPublicApi
  close: (origin?: HTMLElement) => Ui5QuickViewPublicApi
  isOpen: () => boolean
}
export type Ui5QuickViewEvent = Ui5QuickViewBaseEvent | Ui5QuickViewPopupEvent
