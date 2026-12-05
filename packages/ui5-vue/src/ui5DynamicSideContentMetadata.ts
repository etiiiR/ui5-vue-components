import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

const size = (name: string) => ({ name, type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Appearance' })

/** Public sap.ui.layout.DynamicSideContent metadata from the pinned OpenUI5 1.153.0 source (Apache-2.0). */
export const ui5DynamicSideContentMetadata = createMetadata(
  'sap.ui.layout.DynamicSideContent',
  'sap.ui.layout',
  ui5ControlMetadata,
  {
    showSideContent: { name: 'showSideContent', type: 'boolean', defaultValue: true, group: 'Appearance' },
    showMainContent: { name: 'showMainContent', type: 'boolean', defaultValue: true, group: 'Appearance' },
    sideContentVisibility: { name: 'sideContentVisibility', type: 'sap.ui.layout.SideContentVisibility', defaultValue: 'ShowAboveS', group: 'Appearance' },
    sideContentFallDown: { name: 'sideContentFallDown', type: 'sap.ui.layout.SideContentFallDown', defaultValue: 'OnMinimumWidth', group: 'Appearance' },
    sideContentWidthM: size('sideContentWidthM'),
    sideContentWidthL: size('sideContentWidthL'),
    sideContentWidthXL: size('sideContentWidthXL'),
    equalSplit: { name: 'equalSplit', type: 'boolean', defaultValue: false, group: 'Appearance' },
    containerQuery: { name: 'containerQuery', type: 'boolean', defaultValue: false, group: 'Behavior' },
    sideContentPosition: { name: 'sideContentPosition', type: 'sap.ui.layout.SideContentPosition', defaultValue: 'End', group: 'Appearance' },
    mcSpan: { name: 'mcSpan', type: 'int', defaultValue: 0, visibility: 'hidden' },
    scSpan: { name: 'scSpan', type: 'int', defaultValue: 0, visibility: 'hidden' },
  },
  {
    mainContent: { name: 'mainContent', type: 'sap.ui.core.Control', multiple: true, singularName: 'mainContent' },
    sideContent: { name: 'sideContent', type: 'sap.ui.core.Control', multiple: true, singularName: 'sideContent' },
  },
  {},
  { breakpointChanged: { name: 'breakpointChanged', parameters: { currentBreakpoint: { name: 'currentBreakpoint', type: 'string' } } } },
  {},
  ['toggle', 'getCurrentBreakpoint', 'isSideContentVisible', 'isMainContentVisible', 'getScrollDelegate'],
  { stereotype: 'control', defaultAggregationName: 'mainContent' },
)
