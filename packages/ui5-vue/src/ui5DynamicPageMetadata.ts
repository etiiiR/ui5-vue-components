import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5DynamicPageMetadata = createMetadata(
  'sap.f.DynamicPage',
  'sap.f',
  ui5ControlMetadata,
  {
    preserveHeaderStateOnScroll: { name: 'preserveHeaderStateOnScroll', type: 'boolean', defaultValue: false, group: 'Behavior' },
    headerExpanded: { name: 'headerExpanded', type: 'boolean', defaultValue: true, group: 'Behavior' },
    headerPinned: { name: 'headerPinned', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.93' },
    toggleHeaderOnTitleClick: { name: 'toggleHeaderOnTitleClick', type: 'boolean', defaultValue: true, group: 'Behavior' },
    showFooter: { name: 'showFooter', type: 'boolean', defaultValue: false, group: 'Behavior' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.PageBackgroundDesign', defaultValue: 'Standard', group: 'Appearance', since: '1.68' },
    fitContent: { name: 'fitContent', type: 'boolean', defaultValue: false, group: 'Behavior' },
  },
  {
    title: { name: 'title', type: 'sap.f.DynamicPageTitle', multiple: false },
    header: { name: 'header', type: 'sap.f.DynamicPageHeader', multiple: false },
    content: { name: 'content', type: 'sap.ui.core.Control', multiple: false },
    footer: { name: 'footer', type: 'sap.m.IBar', multiple: false },
    landmarkInfo: { name: 'landmarkInfo', type: 'sap.f.DynamicPageAccessibleLandmarkInfo', multiple: false, since: '1.61' },
  },
  {
    stickySubheaderProvider: { name: 'stickySubheaderProvider', type: 'sap.f.IDynamicPageStickyContent', multiple: false, since: '1.65' },
  },
  {
    pinnedStateChange: {
      name: 'pinnedStateChange',
      type: 'sap.ui.base.Event',
      since: '1.93',
      parameters: { pinned: { name: 'pinned', type: 'boolean' } },
    },
    breakpointChange: {
      name: 'breakpointChange',
      type: 'sap.ui.base.Event',
      since: '1.147',
      parameters: {
        currentRange: { name: 'currentRange', type: 'sap.f.DynamicPageMediaRange' },
        currentWidth: { name: 'currentWidth', type: 'int' },
      },
    },
  },
  {},
  ['getScrollDelegate', 'setHeaderExpanded', 'setStickySubheaderProvider'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
