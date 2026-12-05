import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.ObjectMarker metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ObjectMarkerMetadata = createMetadata(
  'sap.m.ObjectMarker',
  'sap.m',
  ui5ControlMetadata,
  {
    type: { name: 'type', type: 'sap.m.ObjectMarkerType', defaultValue: null, group: 'Misc' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133.0' },
    visibility: { name: 'visibility', type: 'sap.m.ObjectMarkerVisibility', defaultValue: null, group: 'Misc' },
    additionalInfo: { name: 'additionalInfo', type: 'string', defaultValue: '', group: 'Misc' },
  },
  { _innerControl: { name: '_innerControl', type: 'sap.ui.core.Control', multiple: false, visibility: 'hidden' } },
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  { press: { name: 'press', type: 'sap.ui.base.Event', parameters: { type: { name: 'type', type: 'sap.m.ObjectMarkerType' } } } },
  {},
  ['getAccessibilityInfo'],
  { stereotype: 'control' },
)
