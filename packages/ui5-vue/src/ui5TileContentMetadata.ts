import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.m.TileContent metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5TileContentMetadata = createMetadata(
  'sap.m.TileContent',
  'sap.m',
  ui5ControlMetadata,
  {
    footer: { name: 'footer', type: 'string', defaultValue: null, group: 'Appearance' },
    footerColor: { name: 'footerColor', type: 'sap.m.ValueColor', defaultValue: 'Neutral', group: 'Appearance', since: '1.44' },
    size: { name: 'size', type: 'sap.m.Size', defaultValue: 'Auto', group: 'Appearance', deprecatedSince: '1.38.0' },
    unit: { name: 'unit', type: 'string', defaultValue: null, group: 'Data' },
    disabled: { name: 'disabled', type: 'boolean', defaultValue: false, group: 'Behavior' },
    frameType: { name: 'frameType', type: 'sap.m.FrameType', defaultValue: 'Auto', group: 'Appearance' },
    priority: { name: 'priority', type: 'sap.m.Priority', defaultValue: 'None', group: 'Misc', since: '1.96' },
    priorityText: { name: 'priorityText', type: 'string', defaultValue: null, group: 'Misc', since: '1.103' },
    additionalPriority: { name: 'additionalPriority', type: 'sap.m.Priority', defaultValue: 'None', group: 'Misc', since: '1.151' },
    additionalPriorityText: { name: 'additionalPriorityText', type: 'string', defaultValue: null, group: 'Misc', since: '1.151' },
    state: { name: 'state', type: 'sap.m.LoadState', defaultValue: 'Loaded', group: 'Misc', since: '1.100.0' },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: false, bindable: true } },
  {},
  {},
  {},
  ['getAltText', 'getTooltip_AsString', 'setRenderFooter', 'setRenderContent', 'setPriority', 'setPriorityText'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
