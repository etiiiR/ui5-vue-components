import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.ObjectStatus metadata from the pinned OpenUI5 1.153.0 source. */
export const ui5ObjectStatusMetadata = createMetadata(
  'sap.m.ObjectStatus',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: null, group: 'Data' },
    text: { name: 'text', type: 'string', defaultValue: null, group: 'Data' },
    active: { name: 'active', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.54' },
    reactiveAreaMode: { name: 'reactiveAreaMode', type: 'sap.m.ReactiveAreaMode', defaultValue: 'Inline', group: 'Appearance', since: '1.133' },
    state: { name: 'state', type: 'string', defaultValue: 'None', group: 'Misc' },
    inverted: { name: 'inverted', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.66' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: null, group: 'Misc' },
    iconDensityAware: { name: 'iconDensityAware', type: 'boolean', defaultValue: true, group: 'Appearance' },
    textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance' },
    emptyIndicatorMode: { name: 'emptyIndicatorMode', type: 'sap.m.EmptyIndicatorMode', defaultValue: 'Off', group: 'Appearance', since: '1.89' },
    stateAnnouncementText: { name: 'stateAnnouncementText', type: 'string', defaultValue: null, group: 'Misc', since: '1.110' },
  },
  {},
  {
    ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  { press: { name: 'press', type: 'sap.ui.base.Event' } },
  {},
  ['getAccessibilityInfo', '_getStateText', 'isActive', 'isEmpty', '_shouldRenderEmptyIndicator', '_hasExternalLabelling', '_generateSelfLabellingIds', '_isClickable', 'getFormFormattedValue', 'getFormValueProperty', 'getFormObservingProperties', 'getFormRenderAsControl'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent'] },
)
