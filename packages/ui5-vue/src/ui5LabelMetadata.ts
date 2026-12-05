import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.Label metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5LabelMetadata = createMetadata(
  'sap.m.Label',
  'sap.m',
  ui5ControlMetadata,
  {
    design: { name: 'design', type: 'sap.m.LabelDesign', defaultValue: 'Standard', group: 'Appearance' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Misc' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '', group: 'Dimension' },
    required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc' },
    displayOnly: { name: 'displayOnly', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.50' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.50' },
    wrappingType: { name: 'wrappingType', type: 'sap.m.WrappingType', defaultValue: 'Normal', group: 'Appearance', since: '1.60' },
    vAlign: { name: 'vAlign', type: 'sap.ui.core.VerticalAlign', defaultValue: 'Inherit', group: 'Appearance', since: '1.54' },
    showColon: { name: 'showColon', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.98' },
    highlightAccKeysRef: { name: 'highlightAccKeysRef', type: 'boolean', defaultValue: false, visibility: 'hidden' },
  },
  {},
  { labelFor: { name: 'labelFor', type: 'sap.ui.core.Control', multiple: false } },
  {},
  {},
  ['getAccessibilityInfo', 'getOverflowToolbarConfig', 'getTextsToBeHyphenated', 'getDomRefsForHyphenatedTexts', 'getLabelForRendering', 'hasLabelableHTMLElement', 'isRequired', 'isDisplayOnly', 'isWrapping', 'setIsInColumnHeaderContext', 'getHighlightAccKeysRef', '_getToolbarInteractive'],
  { stereotype: 'control', interfaces: ['sap.ui.core.Label', 'sap.ui.core.IShrinkable', 'sap.m.IOverflowToolbarContent', 'sap.m.IToolbarInteractiveControl', 'sap.m.IHyphenation', 'sap.ui.core.IAccessKeySupport', 'sap.ui.core.ILabelable'] },
)
