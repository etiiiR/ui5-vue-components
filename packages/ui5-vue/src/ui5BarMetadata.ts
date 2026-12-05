import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.Bar metadata based on the pinned OpenUI5 1.153.0 source. */
export const ui5BarMetadata = createMetadata(
  'sap.m.Bar',
  'sap.m',
  ui5ControlMetadata,
  {
    enableFlexBox: { name: 'enableFlexBox', type: 'boolean', defaultValue: false, group: 'Misc', deprecatedSince: '1.16.0' },
    translucent: { name: 'translucent', type: 'boolean', defaultValue: false, group: 'Appearance', deprecatedSince: '1.18.6' },
    design: { name: 'design', type: 'sap.m.BarDesign', defaultValue: 'Auto', group: 'Appearance', since: '1.22.0' },
    titleAlignment: { name: 'titleAlignment', type: 'sap.m.TitleAlignment', defaultValue: 'None', group: 'Misc', since: '1.85.0' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
  },
  {
    contentLeft: { name: 'contentLeft', type: 'sap.ui.core.Control', multiple: true, singularName: 'contentLeft' },
    contentMiddle: { name: 'contentMiddle', type: 'sap.ui.core.Control', multiple: true, singularName: 'contentMiddle' },
    contentRight: { name: 'contentRight', type: 'sap.ui.core.Control', multiple: true, singularName: 'contentRight' },
  },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  {},
  {},
  ['getHTMLTag', 'setHTMLTag', 'getContext', 'isContextSensitive', 'addContentLeft', 'insertContentLeft', 'removeContentLeft', 'removeAllContentLeft', 'destroyContentLeft', 'addContentMiddle', 'insertContentMiddle', 'removeContentMiddle', 'removeAllContentMiddle', 'destroyContentMiddle', 'addContentRight', 'insertContentRight', 'removeContentRight', 'removeAllContentRight', 'destroyContentRight'],
  { stereotype: 'control', defaultAggregationName: undefined, interfaces: ['sap.m.IBar'] },
)
