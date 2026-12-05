import { createMetadata, ui5InputBaseMetadata } from './ui5InputBaseMetadata'

export const ui5MaskInputMetadata = createMetadata(
  'sap.m.MaskInput',
  'sap.m',
  ui5InputBaseMetadata,
  {
    placeholderSymbol: { name: 'placeholderSymbol', type: 'string', defaultValue: '_', group: 'Misc' },
    mask: { name: 'mask', type: 'string', defaultValue: null, group: 'Misc' },
    showClearIcon: { name: 'showClearIcon', type: 'boolean', defaultValue: false, since: '1.96.0' },
    effectiveShowClearIcon: { name: 'effectiveShowClearIcon', type: 'boolean', defaultValue: false, visibility: 'hidden' },
  },
  { rules: { name: 'rules', type: 'sap.m.MaskInputRule', multiple: true, singularName: 'rule' } },
  {},
  {
    liveChange: { name: 'liveChange', type: 'sap.m.MaskInput.LiveChangeEvent', parameters: { value: { name: 'value', type: 'string' }, previousValue: { name: 'previousValue', type: 'string' } } },
    submit: { name: 'submit', type: 'sap.m.MaskInput.SubmitEvent', parameters: { value: { name: 'value', type: 'string' } } },
  },
  {},
  ['getDOMValue', 'setValue', 'getDomRef', 'getFocusDomRef', 'getMask', 'setMask', 'getPlaceholderSymbol', 'setPlaceholderSymbol', 'getRules', 'addRule', 'insertRule', 'removeRule', 'removeAllRules'],
  { stereotype: 'control' },
)
