import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.Text metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5TextMetadata = createMetadata(
  'sap.m.Text',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data', bindable: true },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    wrapping: { name: 'wrapping', type: 'boolean', defaultValue: true, group: 'Appearance' },
    wrappingType: { name: 'wrappingType', type: 'sap.m.WrappingType', defaultValue: 'Normal', group: 'Appearance', since: '1.60' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
    maxLines: { name: 'maxLines', type: 'int', defaultValue: null, group: 'Appearance', since: '1.13.2' },
    renderWhitespace: { name: 'renderWhitespace', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.51' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance', since: '1.87' },
  },
  {},
  {},
  {},
  {},
  ['getAccessibilityInfo', 'getTextDomRef', 'hasMaxLines', 'getTextsToBeHyphenated', 'getDomRefsForHyphenatedTexts', 'getFormFormattedValue', 'getFormValueProperty', 'getFormObservingProperties', 'getFormRenderAsControl', 'hasLabelableHTMLElement', '_getToolbarInteractive'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IShrinkable', 'sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent', 'sap.m.IHyphenation', 'sap.m.IToolbarInteractiveControl', 'sap.ui.core.ILabelable'] },
)
