import type { VNodeChild } from 'vue'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5CarouselMetadata = createMetadata(
  'sap.m.Carousel',
  'sap.m',
  ui5ControlMetadata,
  {
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    loop: { name: 'loop', type: 'boolean', defaultValue: false, group: 'Misc' },
    showPageIndicator: { name: 'showPageIndicator', type: 'boolean', defaultValue: true, group: 'Appearance' },
    pageIndicatorPlacement: { name: 'pageIndicatorPlacement', type: 'sap.m.CarouselPageIndicatorPlacementType', defaultValue: 'Bottom', group: 'Appearance' },
    showBusyIndicator: { name: 'showBusyIndicator', type: 'boolean', defaultValue: true, group: 'Appearance', deprecatedSince: '1.18.7' },
    arrowsPlacement: { name: 'arrowsPlacement', type: 'sap.m.CarouselArrowsPlacement', defaultValue: 'Content', group: 'Appearance' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Translucent', group: 'Appearance', since: '1.110' },
    pageIndicatorBackgroundDesign: { name: 'pageIndicatorBackgroundDesign', type: 'sap.m.BackgroundDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.115' },
    pageIndicatorBorderDesign: { name: 'pageIndicatorBorderDesign', type: 'sap.m.BorderDesign', defaultValue: 'Solid', group: 'Appearance', since: '1.115' },
  },
  {
    pages: { name: 'pages', type: 'sap.ui.core.Control', multiple: true, singularName: 'page' },
    customLayout: { name: 'customLayout', type: 'sap.m.CarouselLayout', multiple: false },
  },
  {
    activePage: { name: 'activePage', type: 'sap.ui.core.Control', multiple: false },
    ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  {
    loadPage: { name: 'loadPage', parameters: { pageId: { name: 'pageId', type: 'string' } }, deprecatedSince: '1.18.7' },
    unloadPage: { name: 'unloadPage', parameters: { pageId: { name: 'pageId', type: 'string' } }, deprecatedSince: '1.18.7' },
    pageChanged: { name: 'pageChanged', parameters: { oldActivePageId: { name: 'oldActivePageId', type: 'string' }, newActivePageId: { name: 'newActivePageId', type: 'string' }, activePages: { name: 'activePages', type: 'array' } } },
    beforePageChanged: { name: 'beforePageChanged', parameters: { activePages: { name: 'activePages', type: 'array' } } },
  },
  {},
  ['getFocusDomRef', 'next', 'previous', 'setActivePage'],
  { stereotype: 'control', defaultAggregationName: 'pages' },
)

export type Ui5CarouselSlotContent = VNodeChild
