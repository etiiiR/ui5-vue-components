import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.ObjectNumber metadata from OpenUI5 1.154.0. */
export const ui5ObjectNumberMetadata = createMetadata(
  'sap.m.ObjectNumber',
  'sap.m',
  ui5ControlMetadata,
  {
    number: { name: 'number', type: 'string', defaultValue: null, group: 'Data' },
    numberUnit: { name: 'numberUnit', type: 'string', defaultValue: null, group: 'Misc', deprecated: true },
    emphasized: { name: 'emphasized', type: 'boolean', defaultValue: true, group: 'Appearance' },
    state: { name: 'state', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Misc' },
    unit: { name: 'unit', type: 'string', defaultValue: null, group: 'Data', since: '1.16.1' },
    displayMode: { name: 'displayMode', type: 'sap.m.ObjectNumberDisplayMode', defaultValue: 'Default', group: 'Misc', since: '1.154' },
    maxPrecision: { name: 'maxPrecision', type: 'int', defaultValue: null, group: 'Appearance', since: '1.154' },
    useSymbol: { name: 'useSymbol', type: 'boolean', defaultValue: true, group: 'Appearance', since: '1.154' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance' },
    active: { name: 'active', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.86' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133.0' },
    inverted: { name: 'inverted', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.86' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance', since: '1.89' },
  },
  {},
  {
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
  },
  { press: { name: 'press', type: 'sap.ui.base.Event' } },
  {},
  ['getAccessibilityInfo', '_getStateText', '_isActive', '_isClickable', '_hasExternalLabelling', '_getAriaLabelledBy', '_generateSelfLabellingIds'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent'] },
)
