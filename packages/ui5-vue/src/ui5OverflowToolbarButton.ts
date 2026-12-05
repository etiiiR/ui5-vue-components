import type { Ui5ButtonEvent, Ui5ButtonProps, Ui5ButtonPublicApi, Ui5ButtonTooltip } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5OverflowToolbarButtonProps extends Ui5ButtonProps {
  /** Vue context state set by an OverflowToolbar when the item enters its menu. */
  inOverflow?: boolean
}

export interface Ui5OverflowToolbarButtonConfig {
  canOverflow: true
  propsUnrelatedToSize: readonly ['enabled', 'type', 'accesskey']
  autoCloseEvents: readonly ['press']
  onBeforeEnterOverflow: () => void
  onAfterExitOverflow: () => void
}

export interface Ui5OverflowToolbarButtonPressEvent extends Omit<Ui5ButtonEvent, 'target' | 'getSource'> {
  readonly target: Ui5OverflowToolbarButtonPublicApi
  getSource: () => Ui5OverflowToolbarButtonPublicApi
}

export interface Ui5OverflowToolbarButtonPublicApi extends Ui5ButtonPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: <Name extends keyof Ui5ButtonProps>(name: Name) => Ui5ButtonProps[Name]
  setProperty: <Name extends keyof Ui5ButtonProps>(name: Name, value: Ui5ButtonProps[Name]) => Ui5OverflowToolbarButtonPublicApi
  getText: () => string
  setText: (value: string) => Ui5OverflowToolbarButtonPublicApi
  getTooltip: () => Ui5ButtonTooltip
  setTooltip: (value: Ui5ButtonTooltip) => Ui5OverflowToolbarButtonPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  getOverflowToolbarConfig: () => Ui5OverflowToolbarButtonConfig
}
