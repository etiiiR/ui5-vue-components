import type { Ui5RadioButtonProps, Ui5RadioButtonValueState } from './ui5RadioButton'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export type Ui5RadioButtonGroupTextDirection = 'Inherit' | 'LTR' | 'RTL'
export interface Ui5RadioButtonGroupButton extends Omit<Ui5RadioButtonProps, 'groupName' | 'selected' | 'tabIndex'> {
  id?: string
  text?: string | null
  visible?: boolean
  /** A style class of the RadioButton root (addStyleClass). */
  class?: string
}

export interface Ui5RadioButtonGroupProps {
  id?: string
  width?: string | null
  columns?: number
  editable?: boolean
  valueState?: Ui5RadioButtonValueState
  selectedIndex?: number
  enabled?: boolean
  textDirection?: Ui5RadioButtonGroupTextDirection
  required?: boolean
  valueStateText?: string | null
  buttons?: Ui5RadioButtonGroupButton[]
  ariaLabel?: string
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  tooltip?: string | null
}

export interface Ui5RadioButtonGroupSelectEvent {
  type: 'select'
  parameters: Readonly<{ selectedIndex: number }>
  getId: () => 'select'
  getParameter: (name: 'selectedIndex') => number
  getParameters: () => Readonly<{ selectedIndex: number }>
}

export interface Ui5RadioButtonGroupPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  focus: () => void
  getSelectedIndex: () => number
  setSelectedIndex: (index: number) => Ui5RadioButtonGroupPublicApi
  getSelectedButton: () => Ui5RadioButtonGroupButton | undefined
  setSelectedButton: (button: Ui5RadioButtonGroupButton | string | null) => Ui5RadioButtonGroupPublicApi
  getButtons: () => Ui5RadioButtonGroupButton[]
  addButton: (button: Ui5RadioButtonGroupButton) => Ui5RadioButtonGroupPublicApi
  insertButton: (button: Ui5RadioButtonGroupButton, index: number) => Ui5RadioButtonGroupPublicApi
  removeButton: (buttonOrIndex: Ui5RadioButtonGroupButton | string | number) => Ui5RadioButtonGroupButton | undefined
  removeAllButtons: () => Ui5RadioButtonGroupButton[]
  destroyButtons: () => Ui5RadioButtonGroupPublicApi
  indexOfButton: (button: Ui5RadioButtonGroupButton | string) => number
  getFormFormattedValue: () => string | undefined
  getFormValueProperty: () => 'selectedIndex'
  getFormObservingProperties: () => ['selectedIndex']
  getFormRenderAsControl: () => false
}

export const ui5RadioButtonGroupMetadata = createMetadata(
  'sap.m.RadioButtonGroup',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    columns: { name: 'columns', type: 'int', defaultValue: 1, group: 'Appearance' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior' },
    valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Data' },
    valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc', visibility: 'hidden' },
    selectedIndex: { name: 'selectedIndex', type: 'int', defaultValue: 0, group: 'Data' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.153' },
  },
  { buttons: { name: 'buttons', type: 'sap.m.RadioButton', multiple: true, singularName: 'button', bindable: true } },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  { select: { name: 'select', type: 'sap.ui.base.Event', parameters: { selectedIndex: { name: 'selectedIndex', type: 'int' } } } },
  {},
  ['focus', 'getSelectedButton', 'setSelectedButton', 'getFormFormattedValue', 'getFormValueProperty', 'getFormObservingProperties', 'getFormRenderAsControl'],
  { defaultAggregationName: 'buttons', interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent'] },
)
