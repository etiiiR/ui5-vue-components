import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.Splitter metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5SplitterMetadata = createMetadata(
  'sap.ui.layout.Splitter',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    orientation: { name: 'orientation', type: 'sap.ui.core.Orientation', defaultValue: 'Horizontal', group: 'Behavior' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
  },
  { contentAreas: { name: 'contentAreas', type: 'sap.ui.core.Control', multiple: true, singularName: 'contentArea' } },
  {},
  { resize: { name: 'resize', parameters: { id: { name: 'id', type: 'string' }, oldSizes: { name: 'oldSizes', type: 'int[]' }, newSizes: { name: 'newSizes', type: 'int[]' } } } },
  {},
  ['triggerResize', 'resetContentAreasSizes', 'getCalculatedSizes', 'enableAutoResize', 'disableAutoResize', 'enableLiveResize', 'disableLiveResize', 'enableKeyboardSupport', 'disableKeyboardSupport', 'getFocusDomRef'],
  { stereotype: 'control', defaultAggregationName: 'contentAreas' },
)
