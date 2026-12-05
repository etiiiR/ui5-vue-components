import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'

export type Ui5SegmentedButtonContentMode = 'EqualSized' | 'ContentFit'
export type Ui5SegmentedButtonTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5SegmentedButtonBusyIndicatorSize = 'Auto' | 'Small' | 'Medium' | 'Large' | 'Section'
export type Ui5SegmentedButtonAssociationValue = string | { getId: () => string }

export interface Ui5SegmentedButtonItem {
  id?: string
  key?: string
  text?: string
  icon?: string
  enabled?: boolean
  visible?: boolean
  width?: string | null
  tooltip?: Ui5ElementTooltip
  layoutData?: object | null
  textDirection?: Ui5SegmentedButtonTextDirection
  class?: string | string[] | Record<string, boolean>
}

export interface Ui5SegmentedButtonProps {
  id?: string
  /** Internal: SegmentedButton#_bForcedSelectMode / _toSelectMode (PlanningCalendarHeader with more than four views). */
  _forcedSelectMode?: boolean
  width?: string | null
  enabled?: boolean
  visible?: boolean
  selectedKey?: string
  contentMode?: Ui5SegmentedButtonContentMode
  items?: Ui5SegmentedButtonItem[]
  /** @deprecated Use items. */
  buttons?: Ui5SegmentedButtonItem[]
  tooltip?: Ui5ElementTooltip
  layoutData?: object | null
  ariaLabel?: string
  ariaLabelledBy?: Ui5SegmentedButtonAssociationValue | Ui5SegmentedButtonAssociationValue[]
  ariaDescribedBy?: Ui5SegmentedButtonAssociationValue | Ui5SegmentedButtonAssociationValue[]
  fieldGroupIds?: string[]
  busy?: boolean
  blocked?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5SegmentedButtonBusyIndicatorSize
}

export interface Ui5SegmentedButtonValidateFieldGroupEvent {
  type: 'validateFieldGroup'
  target: Ui5SegmentedButtonPublicApi
  parameters: { fieldGroupIds: string[] }
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5SegmentedButtonPublicApi
  getParameter: (name: 'fieldGroupIds') => string[]
  getParameters: () => Ui5SegmentedButtonValidateFieldGroupEvent['parameters']
}

export interface Ui5SegmentedButtonSelectionChangeEvent {
  type: 'selectionChange'
  target: Ui5SegmentedButtonPublicApi
  parameters: { item: Ui5SegmentedButtonItem, previousItem?: Ui5SegmentedButtonItem, selectedKey: string, previousKey: string }
  getId: () => 'selectionChange'
  getSource: () => Ui5SegmentedButtonPublicApi
  getParameter: (name: 'item' | 'previousItem' | 'selectedKey' | 'previousKey') => Ui5SegmentedButtonItem | string | undefined
  getParameters: () => Ui5SegmentedButtonSelectionChangeEvent['parameters']
}

export interface Ui5SegmentedButtonSelectEvent {
  type: 'select'
  target: Ui5SegmentedButtonPublicApi
  parameters: { button: Ui5SegmentedButtonItem, id: string, key: string }
  getId: () => 'select'
  getSource: () => Ui5SegmentedButtonPublicApi
  getParameter: (name: 'button' | 'id' | 'key') => Ui5SegmentedButtonItem | string | undefined
  getParameters: () => Ui5SegmentedButtonSelectEvent['parameters']
}

export interface Ui5SegmentedButtonOverflowToolbarConfig {
  canOverflow: true
  listenForEvents: ['selectionChange']
  autoCloseEvents: ['selectionChange']
  propsUnrelatedToSize: ['enabled', 'selectedKey']
  invalidationEvents: ['_containerWidthChanged']
  onBeforeEnterOverflow: (control: Ui5SegmentedButtonPublicApi) => void
  onAfterExitOverflow: (control: Ui5SegmentedButtonPublicApi) => void
}

export interface Ui5SegmentedButtonPublicApi extends Ui5ControlStyleClassApi<Ui5SegmentedButtonPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  isFocusable: () => boolean
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  focus: () => void
  allowTextSelection: (allow: boolean) => Ui5SegmentedButtonPublicApi
  getItems: () => Ui5SegmentedButtonItem[]
  getSelectedKey: () => string
  setSelectedKey: (key: string) => Ui5SegmentedButtonPublicApi
  getSelectedItem: () => string | null
  setSelectedItem: (item: Ui5SegmentedButtonItem | string | null) => Ui5SegmentedButtonPublicApi
  getWidth: () => string | null
  setWidth: (width: string | null) => Ui5SegmentedButtonPublicApi
  getEnabled: () => boolean
  setEnabled: (enabled: boolean) => Ui5SegmentedButtonPublicApi
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5SegmentedButtonPublicApi
  prop: { (name: string): unknown, (name: string, value: unknown): unknown }
  attachSelect: (handler: (event: Ui5SegmentedButtonSelectEvent, data?: unknown) => unknown, listener?: unknown) => Ui5SegmentedButtonPublicApi
  detachSelect: (handler: (event: Ui5SegmentedButtonSelectEvent, data?: unknown) => unknown, listener?: unknown) => Ui5SegmentedButtonPublicApi
  attachSelectionChange: (handler: (event: Ui5SegmentedButtonSelectionChangeEvent, data?: unknown) => unknown, listener?: unknown) => Ui5SegmentedButtonPublicApi
  detachSelectionChange: (handler: (event: Ui5SegmentedButtonSelectionChangeEvent, data?: unknown) => unknown, listener?: unknown) => Ui5SegmentedButtonPublicApi
  getVisible: () => boolean
  setVisible: (visible: boolean | null) => Ui5SegmentedButtonPublicApi
  getBusy: () => boolean
  setBusy: (busy: boolean) => Ui5SegmentedButtonPublicApi
  isBusy: () => boolean
  getBlocked: () => boolean
  setBlocked: (blocked: boolean) => Ui5SegmentedButtonPublicApi
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (delay: number) => Ui5SegmentedButtonPublicApi
  getBusyIndicatorSize: () => Ui5SegmentedButtonBusyIndicatorSize
  setBusyIndicatorSize: (size: Ui5SegmentedButtonBusyIndicatorSize) => Ui5SegmentedButtonPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5SegmentedButtonPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5SegmentedButtonPublicApi[]
  triggerValidateFieldGroup: (ids: string[]) => void
  attachValidateFieldGroup: (handler: (event: Ui5SegmentedButtonValidateFieldGroupEvent, data?: unknown) => unknown, listener?: unknown, data?: unknown) => Ui5SegmentedButtonPublicApi
  detachValidateFieldGroup: (handler: (event: Ui5SegmentedButtonValidateFieldGroupEvent, data?: unknown) => unknown, listener?: unknown) => Ui5SegmentedButtonPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (tooltip: Ui5ElementTooltip) => Ui5SegmentedButtonPublicApi
  destroyTooltip: () => Ui5SegmentedButtonPublicApi
  getLayoutData: () => unknown
  setLayoutData: (layoutData: unknown) => Ui5SegmentedButtonPublicApi
  destroyLayoutData: () => Ui5SegmentedButtonPublicApi
  getAggregation: (name: string, defaultForCreation?: unknown) => unknown
  setAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5SegmentedButtonPublicApi
  getContentMode: () => Ui5SegmentedButtonContentMode
  setContentMode: (mode: Ui5SegmentedButtonContentMode) => Ui5SegmentedButtonPublicApi
  addItem: (item: Ui5SegmentedButtonItem) => Ui5SegmentedButtonPublicApi
  insertItem: (item: Ui5SegmentedButtonItem, index: number) => Ui5SegmentedButtonPublicApi
  removeItem: (item: Ui5SegmentedButtonItem | string | number) => Ui5SegmentedButtonItem | undefined
  removeAllItems: () => Ui5SegmentedButtonItem[]
  indexOfItem: (item: Ui5SegmentedButtonItem | string) => number
  createButton: (text: string | null, icon?: string | null, enabled?: boolean, textDirection?: Ui5SegmentedButtonTextDirection) => Ui5SegmentedButtonItem
  getButtons: () => Ui5SegmentedButtonItem[]
  addButton: (button: Ui5SegmentedButtonItem) => Ui5SegmentedButtonPublicApi
  insertButton: (button: Ui5SegmentedButtonItem, index: number) => Ui5SegmentedButtonPublicApi
  removeButton: (button: Ui5SegmentedButtonItem | string | number) => Ui5SegmentedButtonItem | undefined
  removeAllButtons: () => Ui5SegmentedButtonItem[]
  getSelectedButton: () => string | null
  setSelectedButton: (button: Ui5SegmentedButtonItem | string | null) => Ui5SegmentedButtonPublicApi
  getAssociation: (name: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (name: string, value: Ui5SegmentedButtonAssociationValue | null, suppressInvalidate?: boolean) => Ui5SegmentedButtonPublicApi
  addAssociation: (name: string, value: Ui5SegmentedButtonAssociationValue, suppressInvalidate?: boolean) => Ui5SegmentedButtonPublicApi
  removeAssociation: (name: string, valueOrIndex: Ui5SegmentedButtonAssociationValue | number, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (name: string, suppressInvalidate?: boolean) => string[]
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5SegmentedButtonAssociationValue) => Ui5SegmentedButtonPublicApi
  removeAriaLabelledBy: (valueOrIndex: Ui5SegmentedButtonAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5SegmentedButtonAssociationValue) => Ui5SegmentedButtonPublicApi
  removeAriaDescribedBy: (valueOrIndex: Ui5SegmentedButtonAssociationValue | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getAccessibilityInfo: () => { role: 'listbox', type: 'Segmented Button', description: string, focusable: boolean, enabled: boolean }
  getFormFormattedValue: () => string | undefined
  getFormValueProperty: () => 'selectedKey'
  getFormObservingProperties: () => ['selectedKey']
  getFormRenderAsControl: () => false
  getFormDoNotAdjustWidth: () => true
  _getToolbarInteractive: () => true
  getOverflowToolbarConfig: () => Ui5SegmentedButtonOverflowToolbarConfig
}
