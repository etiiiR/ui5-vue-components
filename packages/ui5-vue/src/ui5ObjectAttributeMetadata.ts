import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ObjectAttribute metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ObjectAttributeMetadata = createMetadata(
  'sap.m.ObjectAttribute',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Misc' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Misc' },
    active: { name: 'active', type: 'boolean', defaultValue: null, group: 'Misc' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133.0' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    ariaHasPopup: { name: 'ariaHasPopup', type: 'sap.ui.core.aria.HasPopup', defaultValue: 'None', group: 'Accessibility', since: '1.97.0' },
  },
  {
    customContent: { name: 'customContent', type: 'sap.ui.core.Control', multiple: false },
    _textControl: { name: '_textControl', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' },
  },
  {},
  { press: { name: 'press', type: 'sap.m.ObjectAttribute.PressEvent', parameters: { domRef: { name: 'domRef', type: 'string' } } } },
  {},
  ['getPopupAnchorDomRef', 'getFocusDomRef', '_isEmpty', '_isClickable', '_isSimulatedLink'],
  { stereotype: 'control' },
)
