import type { Ui5ValueState } from './ui5InputBase'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export type Ui5StepInputStepMode = 'AdditionAndSubtraction' | 'Multiple'
export type Ui5StepInputValidationMode = 'FocusOut' | 'LiveChange'

export interface Ui5StepInputProps {
  id?: string
  modelValue?: number | null
  value?: number
  min?: number
  max?: number
  step?: number
  stepMode?: Ui5StepInputStepMode
  largerStep?: number
  displayValuePrecision?: number
  name?: string | null
  placeholder?: string | null
  required?: boolean
  width?: string | null
  valueState?: Ui5ValueState
  valueStateText?: string | null
  editable?: boolean
  enabled?: boolean
  description?: string | null
  fieldWidth?: string
  textAlign?: 'Begin' | 'Center' | 'End' | 'Left' | 'Right' | 'Initial'
  validationMode?: Ui5StepInputValidationMode
  ariaLabel?: string
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  tooltip?: string | null
}

export interface Ui5StepInputChangeEvent {
  type: 'change'
  parameters: Readonly<{ value: string }>
  getId: () => 'change'
  getParameter: (name: 'value') => string
  getParameters: () => Readonly<{ value: string }>
}

export interface Ui5StepInputPublicApi {
  getId: () => string
  getMetadata: () => typeof ui5StepInputMetadata
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLInputElement | null
  getIdForLabel: () => string
  getAccessibilityInfo: () => {
    type: string
    description: string
    focusable: boolean
    enabled: boolean
    editable: boolean
  }
  focus: () => void
  getValue: () => number
  setValue: (value: number) => Ui5StepInputPublicApi
  getMin: () => number | undefined
  setMin: (value?: number) => Ui5StepInputPublicApi
  getMax: () => number | undefined
  setMax: (value?: number) => Ui5StepInputPublicApi
  getStep: () => number
  setStep: (value: number) => Ui5StepInputPublicApi
  getStepMode: () => Ui5StepInputStepMode
  setStepMode: (value: Ui5StepInputStepMode) => Ui5StepInputPublicApi
  getLargerStep: () => number
  setLargerStep: (value: number) => Ui5StepInputPublicApi
  getDisplayValuePrecision: () => number
  setDisplayValuePrecision: (value: number) => Ui5StepInputPublicApi
  increment: (multiplier?: number) => Ui5StepInputPublicApi
  decrement: (multiplier?: number) => Ui5StepInputPublicApi
}

export const ui5StepInputMetadata = createMetadata(
  'sap.m.StepInput',
  'sap.m',
  ui5ControlMetadata,
  {
    min: { name: 'min', type: 'float', defaultValue: undefined, group: 'Data' },
    max: { name: 'max', type: 'float', defaultValue: undefined, group: 'Data' },
    step: { name: 'step', type: 'float', defaultValue: 1, group: 'Data' },
    stepMode: { name: 'stepMode', type: 'sap.m.StepInputStepModeType', defaultValue: 'AdditionAndSubtraction', group: 'Data', since: '1.54' },
    largerStep: { name: 'largerStep', type: 'float', defaultValue: 2, group: 'Data' },
    value: { name: 'value', type: 'float', defaultValue: 0, group: 'Data' },
    name: { name: 'name', type: 'string', defaultValue: null, group: 'Misc', since: '1.44.15' },
    placeholder: { name: 'placeholder', type: 'string', defaultValue: null, group: 'Misc', since: '1.44.15' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.44.15' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Data' },
    valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc', since: '1.52' },
    editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior' },
    enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
    displayValuePrecision: { name: 'displayValuePrecision', type: 'int', defaultValue: 0, group: 'Data', since: '1.46' },
    description: { name: 'description', type: 'string', defaultValue: null, group: 'Misc', since: '1.54' },
    fieldWidth: { name: 'fieldWidth', type: 'sap.ui.core.CSSSize', defaultValue: '50%', group: 'Appearance', since: '1.54' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'End', group: 'Appearance', since: '1.54' },
    validationMode: { name: 'validationMode', type: 'sap.m.StepInputValidationMode', defaultValue: 'FocusOut', group: 'Misc', since: '1.54' },
  },
  { _numericInput: { name: '_numericInput', type: 'sap.m.NumericInput', multiple: false, visibility: 'hidden' } },
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
  },
  { change: { name: 'change', type: 'sap.m.StepInput.ChangeEvent', parameters: { value: { name: 'value', type: 'string' } } } },
  {},
  ['focus'],
  { interfaces: ['sap.ui.core.IFormContent'] },
)
