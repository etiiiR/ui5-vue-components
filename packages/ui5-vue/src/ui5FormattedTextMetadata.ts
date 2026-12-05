import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.FormattedText metadata based on OpenUI5 1.153.0. */
export const ui5FormattedTextMetadata = createMetadata(
  'sap.m.FormattedText',
  'sap.m',
  ui5ControlMetadata,
  {
    htmlText: { name: 'htmlText', type: 'string', defaultValue: '', group: 'Misc', since: '1.38.0' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    convertLinksToAnchorTags: { name: 'convertLinksToAnchorTags', type: 'sap.m.LinkConversion', defaultValue: 'None', group: 'Behavior', since: '1.45.5' },
    convertedLinksDefaultTarget: { name: 'convertedLinksDefaultTarget', type: 'string', defaultValue: '_blank', group: 'Behavior', since: '1.45.5' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.86.0' },
    textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Begin', group: 'Appearance', since: '1.86.0' },
    disableStyleAttribute: { name: 'disableStyleAttribute', type: 'boolean', defaultValue: false, group: 'Appearance' },
  },
  { controls: { name: 'controls', type: 'sap.m.Link', multiple: true, singularName: 'control' } },
  {},
  {},
  {},
  ['getFocusDomRef', 'getAccessibilityInfo'],
  { stereotype: 'control' },
)
