import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5QuickViewBaseEvent, Ui5QuickViewBaseProps, Ui5QuickViewBasePublicApi } from './ui5QuickViewBase'

export interface Ui5QuickViewCardProps extends Ui5QuickViewBaseProps {
  showVerticalScrollBar?: boolean
}
export interface Ui5QuickViewCardPublicApi extends Ui5QuickViewBasePublicApi {
  getShowVerticalScrollBar: () => boolean
  setShowVerticalScrollBar: (value: boolean) => Ui5QuickViewCardPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
}
export type Ui5QuickViewCardEvent = Ui5QuickViewBaseEvent
