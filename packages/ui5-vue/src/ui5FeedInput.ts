import type { Ui5AvatarShape, Ui5AvatarSize } from './ui5Avatar'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5FeedInputAction {
  id?: string
  icon: string
  tooltip?: string
  enabled?: boolean
}

export interface Ui5FeedInputProps {
  id?: string
  visible?: boolean
  enabled?: boolean
  rows?: number
  showExceededText?: boolean
  maxLength?: number
  growing?: boolean
  growingMaxLines?: number
  placeholder?: string | null
  value?: string | null
  icon?: string | null
  iconDisplayShape?: Ui5AvatarShape
  iconInitials?: string
  iconSize?: Ui5AvatarSize
  showIcon?: boolean
  iconDensityAware?: boolean
  buttonTooltip?: string | null
  ariaLabelForPicture?: string | null
  actions?: Ui5FeedInputAction[]
}

export interface Ui5FeedInputPostEvent {
  readonly type: 'post'
  readonly target: Ui5FeedInputPublicApi
  readonly parameters: Readonly<{ value: string }>
  getId: () => 'post'
  getSource: () => Ui5FeedInputPublicApi
  getParameter: (name: 'value') => string | undefined
  getParameters: () => Readonly<{ value: string }>
}

export interface Ui5FeedInputPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5FeedInputPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5FeedInputPublicApi
  getRows: () => number
  setRows: (value: number) => Ui5FeedInputPublicApi
  getShowExceededText: () => boolean
  setShowExceededText: (value: boolean) => Ui5FeedInputPublicApi
  getMaxLength: () => number
  setMaxLength: (value: number) => Ui5FeedInputPublicApi
  getGrowing: () => boolean
  setGrowing: (value: boolean) => Ui5FeedInputPublicApi
  getGrowingMaxLines: () => number
  setGrowingMaxLines: (value: number) => Ui5FeedInputPublicApi
  getPlaceholder: () => string
  setPlaceholder: (value: string | null) => Ui5FeedInputPublicApi
  getValue: () => string | null
  setValue: (value: string | null) => Ui5FeedInputPublicApi
  getIcon: () => string | null
  setIcon: (value: string | null) => Ui5FeedInputPublicApi
  getIconDisplayShape: () => Ui5AvatarShape
  setIconDisplayShape: (value: Ui5AvatarShape) => Ui5FeedInputPublicApi
  getIconInitials: () => string
  setIconInitials: (value: string) => Ui5FeedInputPublicApi
  getIconSize: () => Ui5AvatarSize
  setIconSize: (value: Ui5AvatarSize) => Ui5FeedInputPublicApi
  getShowIcon: () => boolean
  setShowIcon: (value: boolean) => Ui5FeedInputPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5FeedInputPublicApi
  getButtonTooltip: () => string | null
  setButtonTooltip: (value: string | null) => Ui5FeedInputPublicApi
  getAriaLabelForPicture: () => string | null
  setAriaLabelForPicture: (value: string | null) => Ui5FeedInputPublicApi
  getProperty: (name: keyof Ui5FeedInputProps) => unknown
  setProperty: (name: keyof Ui5FeedInputProps, value: unknown) => Ui5FeedInputPublicApi
  enablePostButton: (value?: boolean) => Ui5FeedInputPublicApi
  firePost: (parameters?: { value?: string }) => Ui5FeedInputPublicApi
  getActions: () => Ui5FeedInputAction[]
  addAction: (value: Ui5FeedInputAction) => Ui5FeedInputPublicApi
  insertAction: (value: Ui5FeedInputAction, index: number) => Ui5FeedInputPublicApi
  removeAction: (value: number | Ui5FeedInputAction) => Ui5FeedInputAction | null
  removeAllActions: () => Ui5FeedInputAction[]
}
