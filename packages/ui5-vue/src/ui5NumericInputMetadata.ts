import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'
import { ui5StepInputMetadata } from './ui5StepInput'

const properties = ui5StepInputMetadata.getProperties()

export const ui5NumericInputMetadata = createMetadata(
  'sap.m.NumericInput',
  'sap.m',
  ui5ControlMetadata,
  {
    ...Object.fromEntries(Object.entries(properties).map(([name, { since: _since, ...entry }]) => [name, entry])),
    stepMode: { name: 'stepMode', type: 'sap.m.NumericInputStepModeType', defaultValue: 'AdditionAndSubtraction', group: 'Data' },
    validationMode: { name: 'validationMode', type: 'sap.m.NumericInputValidationMode', defaultValue: 'FocusOut', group: 'Misc' },
  },
  { _input: { name: '_input', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' } },
  ui5StepInputMetadata.getAssociations(),
  { change: { name: 'change', type: 'sap.m.NumericInput.ChangeEvent', parameters: { value: { name: 'value', type: 'string' } } } },
  {},
  ['focus', 'getIdForLabel'],
  { interfaces: ['sap.ui.core.IFormContent'] },
)
