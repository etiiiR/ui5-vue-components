import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ToggleButtonPressEvent, Ui5ToggleButtonProps, Ui5ToggleButtonPublicApi } from './ui5ToggleButton'

export interface Ui5OverflowToolbarToggleButtonProps extends Ui5ToggleButtonProps {
  /** Vue context state set by an OverflowToolbar when the item enters its menu. */
  inOverflow?: boolean
}

export interface Ui5OverflowToolbarToggleButtonPressEvent extends Omit<Ui5ToggleButtonPressEvent, 'target' | 'getSource'> {
  readonly target: Ui5OverflowToolbarToggleButtonPublicApi
  getSource: () => Ui5OverflowToolbarToggleButtonPublicApi
}

export interface Ui5OverflowToolbarToggleButtonPublicApi extends Ui5ToggleButtonPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
}
