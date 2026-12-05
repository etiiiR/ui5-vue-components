import type { VNodeChild } from 'vue'
import type { Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5GenericTileMode = 'ContentMode' | 'HeaderMode' | 'IconMode' | 'ArticleMode' | 'ActionMode' | 'LineMode'
export type Ui5GenericTileScope = 'Display' | 'Actions' | 'ActionMore' | 'ActionRemove'
export type Ui5GenericTileState = 'Loaded' | 'Loading' | 'Failed' | 'Disabled'
export type Ui5GenericTileFrameType = 'OneByOne' | 'TwoByOne' | 'TwoThirds' | 'Auto' | 'OneByHalf' | 'TwoByHalf' | 'Stretch'
export type Ui5GenericTileDropLayout = 'Horizontal' | 'Vertical'
export interface Ui5GenericTileDropRect {
  x: number
  y: number
  top: number
  left: number
  right: number
  bottom: number
  width: number
  height: number
}
export type Ui5GenericTileProperty = 'visible' | 'mode' | 'header' | 'subheader' | 'failedText' | 'size' | 'frameType' | 'systemInfo' | 'appShortcut' | 'backgroundImage' | 'headerImage' | 'state' | 'imageDescription' | 'scope' | 'sizeBehavior' | 'ariaLabel' | 'ariaRole' | 'ariaRoleDescription' | 'url' | 'enableNavigationButton' | 'pressEnabled' | 'navigationButtonText' | 'wrappingType' | 'width' | 'additionalTooltip' | 'tileIcon' | 'backgroundColor' | 'valueColor' | 'iconLoaded' | 'renderOnThemeChange' | 'tileBadge' | 'dropAreaOffset'
export type Ui5GenericTileControlProperty = 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds'
export type Ui5GenericTilePropertyApi = {
  [Key in Ui5GenericTileProperty as `get${Capitalize<Key>}`]: () => Exclude<Ui5GenericTileProps[Key], undefined>
} & {
  [Key in Ui5GenericTileProperty as `set${Capitalize<Key>}`]: (value: Exclude<Ui5GenericTileProps[Key], undefined>) => Ui5GenericTilePublicApi
}

export interface Ui5GenericTileProps {
  /** Internal: ActionTile uses the GenericTile API with its native subclass renderer. */
  _actionTile?: boolean
  _actionTileHeaderImage?: boolean
  enableDynamicHeight?: boolean
  enableIconFrame?: boolean
  priority?: 'None' | 'Low' | 'Medium' | 'High' | 'VeryHigh'
  priorityText?: string | null
  badgeIcon?: string
  badgeValueState?: 'None' | 'Success' | 'Warning' | 'Error' | 'Information'

  id?: string
  models?: Record<string, object>
  bindingContexts?: Record<string, unknown>
  ui5CloneBindings?: Record<string, Ui5BindingInfo>
  ui5CloneEvents?: Record<string, Array<{ handler: (...args: unknown[]) => unknown, listener?: unknown, data: unknown, once: boolean }>>
  ui5ClonePressListeners?: Array<{ handler: Ui5GenericTilePressHandler, listener?: unknown }>
  objectBindings?: Record<string, Ui5BindingInput>
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: 'Medium' | 'Small' | 'Large' | 'Section' | 'Auto'
  fieldGroupIds?: string[]
  customData?: unknown[]
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  layoutData?: unknown | null
  fieldHelpDisplay?: unknown | null
  tooltip?: string | null
  mode?: Ui5GenericTileMode
  header?: string | null
  subheader?: string | null
  failedText?: string | null
  size?: 'Auto' | 'XS' | 'S' | 'M' | 'L' | 'Responsive'
  frameType?: Ui5GenericTileFrameType
  systemInfo?: string | null
  appShortcut?: string | null
  backgroundImage?: string | null
  headerImage?: string | null
  state?: Ui5GenericTileState
  imageDescription?: string | null
  scope?: Ui5GenericTileScope
  sizeBehavior?: 'Responsive' | 'Small'
  ariaLabel?: string | null
  ariaRole?: string | null
  ariaRoleDescription?: string | null
  url?: string | null
  enableNavigationButton?: boolean
  pressEnabled?: boolean
  navigationButtonText?: string | null
  wrappingType?: 'Normal' | 'Hyphenated'
  width?: string | null
  additionalTooltip?: string | null
  tileIcon?: string | null
  backgroundColor?: string | null
  valueColor?: string
  iconLoaded?: boolean
  renderOnThemeChange?: boolean
  tileBadge?: string
  dropAreaOffset?: number
  /** Internal: GenericTile#showActionsView, set by sap.m.SlideTile in Actions scope. */
  _showActionsView?: boolean
  /** Internal: SlideTile#_removeChildAria removes the tile's role and aria-roledescription. */
  _inSlideTile?: boolean
  badge?: Ui5GenericTileBadge | null
  icon?: VNodeChild | null
  tileContent?: VNodeChild[]
  actionButtons?: VNodeChild[]
  linkTileContents?: VNodeChild[]
}

export type Ui5TileInfoColor = 'Indication1' | 'Indication2' | 'Indication3' | 'Indication4' | 'Indication5' | 'Indication6' | 'Indication7' | 'Indication8' | 'Indication9' | 'Indication10' | 'CriticalTextColor' | 'WarningBackground' | 'WarningBorderColor' | 'BrandColor' | 'InformationBorderColor' | 'InformationBackgroundColor' | 'NeutralElementColor' | 'NeutralBackgroundColor' | 'NeutralBorderColor'

/** Vue data mapping for the renderless sap.m.TileInfo aggregation. */
export interface Ui5GenericTileBadge {
  src?: string | null
  text?: string
  textColor?: Ui5TileInfoColor
  backgroundColor?: Ui5TileInfoColor
  borderColor?: Ui5TileInfoColor
}

export interface Ui5GenericTilePressEvent {
  readonly type: 'press'
  readonly target: Ui5GenericTilePublicApi
  readonly parameters: Readonly<Ui5GenericTilePressParameters>
  getSource: () => Ui5GenericTilePublicApi
  getParameter: <Name extends keyof Ui5GenericTilePressParameters>(name: Name) => Ui5GenericTilePressParameters[Name] | undefined
  getParameters: () => Readonly<Ui5GenericTilePressParameters>
}

export interface Ui5GenericTileManagedEvent {
  readonly type: string
  readonly target: Ui5GenericTilePublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5GenericTilePublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  isBubblingCancelled: () => boolean
}

type Ui5GenericTileCoreEventName = 'validationSuccess' | 'validationError' | 'parseError' | 'formatError' | 'modelContextChange' | 'validateFieldGroup'
type Ui5GenericTileCoreEventApi = {
  [Name in Ui5GenericTileCoreEventName as `attach${Capitalize<Name>}`]: (...args: [handler: (event: Ui5GenericTileManagedEvent, data?: unknown) => unknown, listener?: unknown] | [data: unknown, handler: (event: Ui5GenericTileManagedEvent, data?: unknown) => unknown, listener?: unknown]) => Ui5GenericTilePublicApi
} & {
  [Name in Ui5GenericTileCoreEventName as `detach${Capitalize<Name>}`]: (handler: (...args: unknown[]) => unknown, listener?: unknown) => Ui5GenericTilePublicApi
} & {
  [Name in Ui5GenericTileCoreEventName as `fire${Capitalize<Name>}`]: (parameters?: Record<string, unknown>) => Ui5GenericTilePublicApi | boolean
}

export type Ui5GenericTilePressAction = 'Press' | 'Remove' | 'More'

export interface Ui5GenericTilePressParameters {
  scope: Ui5GenericTileScope
  action: Ui5GenericTilePressAction
  domRef: HTMLElement | null
}

export type Ui5GenericTilePressHandler = (event: Ui5GenericTilePressEvent, data?: unknown) => unknown

export interface Ui5GenericTilePublicApi extends Ui5GenericTilePropertyApi, Ui5GenericTileCoreEventApi {
  getId: () => string
  getParent: () => unknown | null
  setParent: (parent: unknown | null, aggregationName?: string, suppressInvalidate?: boolean) => Ui5GenericTilePublicApi
  getTooltip: () => string | null
  setTooltip: (tooltip: string | null) => Ui5GenericTilePublicApi
  destroyTooltip: () => Ui5GenericTilePublicApi
  getTooltip_AsString: () => string
  getTooltip_Text: () => string | null
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getGridItemRole: () => string | undefined
  setGridItemRole: (role: string) => void
  getDropAreaRect: (layout: Ui5GenericTileDropLayout) => Ui5GenericTileDropRect
  getAriaText: (hideSizeAnnouncement?: boolean) => string
  isInActionRemoveScope: () => boolean
  getProperty: {
    (name: Ui5GenericTileProperty): string | number | boolean | null
    (name: string): unknown
  }
  setProperty: {
    (name: Ui5GenericTileProperty | Ui5GenericTileControlProperty, value: unknown): Ui5GenericTilePublicApi
    (name: string, value: unknown): Ui5GenericTilePublicApi
  }
  getOriginInfo: () => undefined
  getInterface: (name?: string) => Ui5GenericTilePublicApi | undefined
  isDestroyed: () => boolean
  destroy: () => Ui5GenericTilePublicApi
  applySettings: (settings?: Record<string, unknown> | null, scope?: unknown) => Ui5GenericTilePublicApi
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5GenericTilePublicApi | undefined
  }
  bindProperty: (name: string, info: unknown) => Ui5GenericTilePublicApi
  unbindProperty: (name: string) => Ui5GenericTilePublicApi
  bindBadge: (info: Ui5BindingInput) => Ui5GenericTilePublicApi
  unbindBadge: () => Ui5GenericTilePublicApi
  bindAggregation: (name: string, info: unknown) => Ui5GenericTilePublicApi
  unbindAggregation: (name: string) => Ui5GenericTilePublicApi
  bindTileContent: (info: Ui5BindingInput, template?: unknown) => Ui5GenericTilePublicApi
  unbindTileContent: () => Ui5GenericTilePublicApi
  bindActionButtons: (info: Ui5BindingInput, template?: unknown) => Ui5GenericTilePublicApi
  unbindActionButtons: () => Ui5GenericTilePublicApi
  bindObject: (info: unknown, modelName?: string) => Ui5GenericTilePublicApi
  unbindObject: (modelName?: string) => Ui5GenericTilePublicApi
  bindContext: (info: unknown, modelName?: string) => Ui5GenericTilePublicApi
  unbindContext: (modelName?: string) => Ui5GenericTilePublicApi
  bindElement: (info: unknown, modelName?: string) => Ui5GenericTilePublicApi
  unbindElement: (modelName?: string) => Ui5GenericTilePublicApi
  getObjectBinding: (modelName?: string) => unknown
  getElementBinding: (modelName?: string) => unknown
  getBinding: (name: string) => unknown
  getBindingInfo: (name: string) => unknown
  isBound: (name?: string) => boolean
  getModel: (modelName?: string) => object | undefined
  setModel: (model: object | null, modelName?: string) => Ui5GenericTilePublicApi
  getOwnModels: () => ReadonlyMap<string, object>
  hasModel: (modelName?: string) => boolean
  getBindingContext: (modelName?: string) => unknown
  setBindingContext: (context: unknown, modelName?: string) => Ui5GenericTilePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[]
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown> | null) => VNodeChild
  isFocusable: () => boolean
  focus: () => void
  getIdForLabel: () => string
  allowTextSelection: (allow: boolean) => Ui5GenericTilePublicApi
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5GenericTilePublicApi
  addStyleClass: (styleClass: string | null | undefined) => Ui5GenericTilePublicApi
  removeStyleClass: (styleClass: string | null | undefined) => Ui5GenericTilePublicApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => Ui5GenericTilePublicApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
  attachEvent: (eventId: string, handlerOrData: unknown, handler?: unknown, listener?: unknown) => Ui5GenericTilePublicApi
  attachEventOnce: (eventId: string, handlerOrData: unknown, handler?: unknown, listener?: unknown) => Ui5GenericTilePublicApi
  detachEvent: (eventId: string, handler: (...args: unknown[]) => unknown, listener?: unknown) => Ui5GenericTilePublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5GenericTilePublicApi | boolean
  hasListeners: (eventId?: string) => boolean
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5GenericTilePublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5GenericTilePublicApi
  addEventDelegate: (delegate: Record<string, unknown>, listener?: unknown) => Ui5GenericTilePublicApi
  removeEventDelegate: (delegate: Record<string, unknown>, listener?: unknown) => Ui5GenericTilePublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5GenericTilePublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5GenericTilePublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5GenericTilePublicApi
  getBusyIndicatorSize: () => string
  setBusyIndicatorSize: (value: string) => Ui5GenericTilePublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5GenericTilePublicApi
  checkFieldGroupIds: (ids?: string[]) => boolean
  triggerValidateFieldGroup: () => Ui5GenericTilePublicApi
  getControlsByFieldGroupId: (id: string) => unknown[]
  getControlsByFieldGroup: (id: string) => unknown[]
  getFieldHelpDisplay: () => unknown
  setFieldHelpDisplay: (value: unknown) => Ui5GenericTilePublicApi
  data: (...args: unknown[]) => unknown
  getCustomData: () => unknown[]
  addCustomData: (value: unknown) => Ui5GenericTilePublicApi
  insertCustomData: (value: unknown, index: number) => Ui5GenericTilePublicApi
  indexOfCustomData: (value: unknown) => number
  removeCustomData: (value: unknown) => unknown | null
  removeAllCustomData: () => unknown[]
  destroyCustomData: () => Ui5GenericTilePublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5GenericTilePublicApi
  insertDependent: (value: unknown, index: number) => Ui5GenericTilePublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5GenericTilePublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5GenericTilePublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5GenericTilePublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5GenericTilePublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5GenericTilePublicApi
  destroyLayoutData: () => Ui5GenericTilePublicApi
  getTileContent: () => VNodeChild[]
  setTileContent: (content: VNodeChild[]) => Ui5GenericTilePublicApi
  addTileContent: (content: VNodeChild) => Ui5GenericTilePublicApi
  insertTileContent: (content: VNodeChild, index: number) => Ui5GenericTilePublicApi
  indexOfTileContent: (content: VNodeChild) => number
  removeTileContent: (contentOrIndex: VNodeChild | number) => VNodeChild | null
  removeAllTileContent: () => VNodeChild[]
  destroyTileContent: () => Ui5GenericTilePublicApi
  getActionButtons: () => VNodeChild[]
  setActionButtons: (buttons: VNodeChild[]) => Ui5GenericTilePublicApi
  addActionButton: (button: VNodeChild) => Ui5GenericTilePublicApi
  insertActionButton: (button: VNodeChild, index: number) => Ui5GenericTilePublicApi
  indexOfActionButton: (button: VNodeChild) => number
  removeActionButton: (buttonOrIndex: VNodeChild | number) => VNodeChild | null
  removeAllActionButtons: () => VNodeChild[]
  destroyActionButtons: () => Ui5GenericTilePublicApi
  getLinkTileContents: () => VNodeChild[]
  setLinkTileContents: (contents: VNodeChild[]) => Ui5GenericTilePublicApi
  addLinkTileContent: (content: VNodeChild) => Ui5GenericTilePublicApi
  insertLinkTileContent: (content: VNodeChild, index: number) => Ui5GenericTilePublicApi
  indexOfLinkTileContent: (content: VNodeChild) => number
  removeLinkTileContent: (contentOrIndex: VNodeChild | number) => VNodeChild | null
  removeAllLinkTileContents: () => VNodeChild[]
  destroyLinkTileContents: () => Ui5GenericTilePublicApi
  getBadge: () => Ui5GenericTileBadge | null
  setBadge: (badge: Ui5GenericTileBadge | null) => Ui5GenericTilePublicApi
  destroyBadge: () => Ui5GenericTilePublicApi
  getIcon: () => VNodeChild | null
  setIcon: (icon: VNodeChild | null) => Ui5GenericTilePublicApi
  destroyIcon: () => Ui5GenericTilePublicApi
  attachPress: (handler: Ui5GenericTilePressHandler, listener?: unknown) => Ui5GenericTilePublicApi
  detachPress: (handler: Ui5GenericTilePressHandler, listener?: unknown) => Ui5GenericTilePublicApi
  firePress: () => Ui5GenericTilePublicApi
}
