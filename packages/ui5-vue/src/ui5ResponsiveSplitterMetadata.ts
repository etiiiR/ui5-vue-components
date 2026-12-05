import { createMetadata, ui5ControlMetadata, ui5ElementMetadata } from './ui5InputBaseMetadata'

/** Public sap.ui.layout.ResponsiveSplitter, PaneContainer and SplitPane metadata (SAPUI5 1.153.0). */
export const ui5ResponsiveSplitterMetadata = createMetadata(
  'sap.ui.layout.ResponsiveSplitter',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
  },
  { rootPaneContainer: { name: 'rootPaneContainer', type: 'sap.ui.layout.PaneContainer', multiple: false } },
  { defaultPane: { name: 'defaultPane', type: 'sap.ui.layout.SplitPane', multiple: false } },
  {},
  {},
  [],
  { stereotype: 'control', defaultAggregationName: 'rootPaneContainer' },
)

export const ui5PaneContainerMetadata = createMetadata(
  'sap.ui.layout.PaneContainer',
  'sap.ui.layout',
  ui5ElementMetadata,
  { orientation: { name: 'orientation', type: 'sap.ui.core.Orientation', defaultValue: 'Horizontal', group: 'Behavior' } },
  { panes: { name: 'panes', type: 'sap.ui.core.Element', multiple: true, singularName: 'pane' } },
  {},
  { resize: { name: 'resize', parameters: { oldSizes: { name: 'oldSizes', type: 'float[]' }, newSizes: { name: 'newSizes', type: 'float[]' } } } },
  {},
  [],
  { stereotype: 'element', defaultAggregationName: 'panes' },
)

export const ui5SplitPaneMetadata = createMetadata(
  'sap.ui.layout.SplitPane',
  'sap.ui.layout',
  ui5ElementMetadata,
  {
    demandPane: { name: 'demandPane', type: 'boolean', defaultValue: true, group: 'Behavior' },
    requiredParentWidth: { name: 'requiredParentWidth', type: 'int', defaultValue: 800 },
  },
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: false, singularName: 'content' } },
  {},
  {},
  {},
  [],
  { stereotype: 'element', defaultAggregationName: 'content' },
)
