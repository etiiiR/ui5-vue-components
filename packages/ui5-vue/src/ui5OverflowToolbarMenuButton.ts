import type { Ui5ButtonTooltip } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5MenuButtonProps, Ui5MenuButtonPublicApi } from './ui5MenuButton'

export interface Ui5OverflowToolbarMenuButtonProps extends Ui5MenuButtonProps {
  /** Set by an OverflowToolbar while this item is shown in its overflow menu. */
  inOverflow?: boolean
}

export interface Ui5OverflowToolbarMenuButtonConfig {
  canOverflow: true
  onBeforeEnterOverflow: () => void
  onAfterExitOverflow: () => void
}

export interface Ui5OverflowToolbarMenuButtonPublicApi extends Ui5MenuButtonPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getText: () => string
  setText: (value: string | null) => Ui5OverflowToolbarMenuButtonPublicApi
  getTooltip: () => Ui5ButtonTooltip
  setTooltip: (value: Ui5ButtonTooltip) => Ui5OverflowToolbarMenuButtonPublicApi
  setIcon: (value: string | null) => Ui5OverflowToolbarMenuButtonPublicApi
  setProperty: <Name extends keyof Ui5MenuButtonProps>(name: Name, value: Ui5MenuButtonProps[Name]) => Ui5OverflowToolbarMenuButtonPublicApi
  getOverflowToolbarConfig: () => Ui5OverflowToolbarMenuButtonConfig
}
