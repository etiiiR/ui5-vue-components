import type { Ui5ComboBoxBaseProperty, Ui5ComboBoxBaseProps, Ui5ComboBoxBasePublicApi, Ui5ComboBoxItem } from './ui5ComboBoxBase'
import type { Ui5ManagedObjectEvent } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { ui5ComboBoxBaseMetadata } from './ui5ComboBoxBase'
import { createMetadata } from './ui5InputBaseMetadata'

export interface Ui5ComboBoxProperties extends Ui5ComboBoxBaseProps {
  selectedKey?: string
  selectedItemId?: string
  filterSecondaryValues?: boolean
}

export type Ui5ComboBoxProperty = Ui5ComboBoxBaseProperty | keyof Pick<Ui5ComboBoxProperties, 'selectedKey' | 'selectedItemId' | 'filterSecondaryValues'>

export interface Ui5ComboBoxChangeEvent {
  value: string
  itemPressed: boolean
}

export interface Ui5ComboBoxChangeManagedEvent extends Omit<Ui5ManagedObjectEvent, 'target' | 'getSource'> {
  readonly type: 'change'
  readonly target: Ui5ComboBoxPublicApi
  getSource: () => Ui5ComboBoxPublicApi
}

export type Ui5ComboBoxChangeEventHandler = (event: Ui5ComboBoxChangeManagedEvent, data?: unknown) => unknown

export interface Ui5ComboBoxSelectionChangeEventParameters {
  selectedItem?: Ui5ComboBoxItem | null
}

export interface Ui5ComboBoxSelectionChangeEvent extends Omit<Ui5ManagedObjectEvent, 'target' | 'getSource'> {
  readonly type: 'selectionChange'
  readonly target: Ui5ComboBoxPublicApi
  getSource: () => Ui5ComboBoxPublicApi
}

export type Ui5ComboBoxSelectionChangeEventHandler = (event: Ui5ComboBoxSelectionChangeEvent, data?: unknown) => unknown

export interface Ui5ComboBoxPublicApi extends Ui5ComboBoxBasePublicApi {
  getSelectedKey: () => string
  setSelectedKey: (key: string) => Ui5ComboBoxPublicApi
  getSelectedItemId: () => string
  setSelectedItemId: (id: string | undefined) => Ui5ComboBoxPublicApi
  getSelectedItem: () => Ui5ComboBoxItem | null
  setSelectedItem: (item: Ui5ComboBoxItem | string | null) => Ui5ComboBoxPublicApi
  attachChange: ((handler: Ui5ComboBoxChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi)
    & ((data: unknown, handler: Ui5ComboBoxChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi)
  detachChange: (handler: Ui5ComboBoxChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi
  fireChange: (parameters?: Partial<Ui5ComboBoxChangeEvent>) => Ui5ComboBoxPublicApi
  attachSelectionChange: ((handler: Ui5ComboBoxSelectionChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi)
    & ((data: unknown, handler: Ui5ComboBoxSelectionChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi)
  detachSelectionChange: (handler: Ui5ComboBoxSelectionChangeEventHandler, listener?: unknown) => Ui5ComboBoxPublicApi
  fireSelectionChange: (parameters?: Ui5ComboBoxSelectionChangeEventParameters) => Ui5ComboBoxPublicApi
  getFilterSecondaryValues: () => boolean
  setFilterSecondaryValues: (enabled: boolean) => Ui5ComboBoxPublicApi
  getItemByText: (text: string) => Ui5ComboBoxItem | null
  getVisibleItems: () => Ui5ComboBoxItem[]
  getDomRef: () => HTMLElement | null
  getInputDomRef: () => HTMLInputElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
}

export interface Ui5ComboBoxEventListeners {
  'update:modelValue': [value: string]
  'update:value': [value: string]
  'update:selectedKey': [value: string]
  'update:selectedItemId': [value: string]
  'update:filterSecondaryValues': [value: boolean]
  'update:showSecondaryValues': [value: boolean]
  'update:showClearIcon': [value: boolean]
  'update:maxPickerHeight': [value: string | null]
  'update:items': [items: Ui5ComboBoxItem[]]
  'input': [value: string, event: Event]
  'change': [event: Ui5ComboBoxChangeEvent]
  'selectionChange': [item: Ui5ComboBoxItem | null]
  'loadItems': []
  'propertyChange': [property: string, value: unknown]
  'focus': [event: FocusEvent]
  'blur': [event: FocusEvent]
  'keydown': [event: KeyboardEvent]
}

export const ui5ComboBoxMetadata = createMetadata(
  'sap.m.ComboBox',
  'sap.m',
  ui5ComboBoxBaseMetadata,
  {
    selectedKey: { name: 'selectedKey', type: 'string', defaultValue: '', group: 'Data' },
    selectedItemId: { name: 'selectedItemId', type: 'string', defaultValue: '', group: 'Misc' },
    filterSecondaryValues: { name: 'filterSecondaryValues', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.46' },
    _open: { name: '_open', type: 'boolean', defaultValue: false, visibility: 'hidden' },
  },
  {},
  {
    selectedItem: { name: 'selectedItem', type: 'sap.ui.core.Item', multiple: false },
  },
  {
    change: {
      name: 'change',
      type: 'sap.m.ComboBox.ChangeEvent',
      parameters: {
        value: { name: 'value', type: 'string' },
        itemPressed: { name: 'itemPressed', type: 'boolean' },
      },
    },
    selectionChange: {
      name: 'selectionChange',
      type: 'sap.m.ComboBox.SelectionChangeEvent',
      parameters: { selectedItem: { name: 'selectedItem', type: 'sap.ui.core.Item' } },
    },
  },
  {},
  [
    'getSelectedKey',
    'setSelectedKey',
    'getSelectedItemId',
    'setSelectedItemId',
    'getSelectedItem',
    'setSelectedItem',
    'getFilterSecondaryValues',
    'setFilterSecondaryValues',
    'getItemByText',
    'getVisibleItems',
    'getDomRef',
    'getInputDomRef',
    'getAccessibilityInfo',
  ],
  { stereotype: 'control' },
)
