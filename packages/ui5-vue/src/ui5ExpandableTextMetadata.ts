import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5ExpandableTextMetadata = createMetadata(
  'sap.m.ExpandableText',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data', bindable: true },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    wrappingType: { name: 'wrappingType', type: 'sap.m.WrappingType', defaultValue: 'Normal', group: 'Appearance' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance' },
    renderWhitespace: { name: 'renderWhitespace', type: 'boolean', defaultValue: false, group: 'Appearance' },
    overflowMode: { name: 'overflowMode', type: 'sap.m.ExpandableTextOverflowMode', defaultValue: 'InPlace', group: 'Appearance' },
    maxCharacters: { name: 'maxCharacters', type: 'int', defaultValue: 100, group: 'Appearance' },
    expanded: { name: 'expanded', type: 'boolean', defaultValue: false, group: 'Appearance', visibility: 'hidden' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance' },
  },
  {
    _showMoreLink: { name: '_showMoreLink', type: 'sap.m.Link', multiple: false, visibility: 'hidden' },
    _ariaLabelledBy: { name: '_ariaLabelledBy', type: 'sap.ui.core.InvisibleText', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  ['getTextDomRef', 'hasLabelableHTMLElement', 'getAccessibilityInfo'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.m.IHyphenation', 'sap.ui.core.ILabelable'] },
)
