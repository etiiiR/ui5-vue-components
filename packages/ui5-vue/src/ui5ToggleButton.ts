import type { Ui5ButtonProps, Ui5ButtonPublicApi } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5ToggleButtonProps extends Ui5ButtonProps {
  pressed?: boolean
}

export interface Ui5ToggleButtonPressEvent {
  readonly type: 'press'
  readonly target: Ui5ToggleButtonPublicApi
  readonly parameters: Readonly<{ pressed: boolean }>
  getId: () => 'press'
  getSource: () => Ui5ToggleButtonPublicApi
  getParameter: (name: 'pressed') => boolean
  getParameters: () => Readonly<{ pressed: boolean }>
}

export type Ui5ToggleButtonPressEventHandler = (event: Ui5ToggleButtonPressEvent, data?: unknown) => unknown

// Press listeners receive the ToggleButton event (with `pressed`), so the Button signatures are replaced.
export interface Ui5ToggleButtonPublicApi extends Omit<Ui5ButtonPublicApi, 'attachPress' | 'detachPress' | 'firePress'> {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPressed: () => boolean
  setPressed: (value: boolean) => Ui5ToggleButtonPublicApi
  firePress: () => Ui5ToggleButtonPublicApi
  attachPress: ((handler: Ui5ToggleButtonPressEventHandler, listener?: unknown) => Ui5ToggleButtonPublicApi) & ((data: unknown, handler: Ui5ToggleButtonPressEventHandler, listener?: unknown) => Ui5ToggleButtonPublicApi)
  detachPress: (handler: Ui5ToggleButtonPressEventHandler, listener?: unknown) => Ui5ToggleButtonPublicApi
  _getToolbarInteractive: () => true
}
