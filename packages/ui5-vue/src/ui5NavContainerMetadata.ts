import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5NavContainerMetadata = createMetadata(
  'sap.m.NavContainer',
  'sap.m',
  ui5ControlMetadata,
  {
    autoFocus: { name: 'autoFocus', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.30' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Dimension' },
    visible: { name: 'visible', type: 'boolean', defaultValue: true, group: 'Appearance' },
    defaultTransitionName: { name: 'defaultTransitionName', type: 'string', defaultValue: 'slide', group: 'Appearance', since: '1.7.1' },
  },
  { pages: { name: 'pages', type: 'sap.ui.core.Control', multiple: true, singularName: 'page' } },
  { initialPage: { name: 'initialPage', type: 'sap.ui.core.Control', multiple: false } },
  {
    navigate: { name: 'navigate', type: 'sap.m.NavContainer.NavigateEvent', allowPreventDefault: true, parameters: { from: { name: 'from', type: 'sap.ui.core.Control' }, fromId: { name: 'fromId', type: 'string' }, to: { name: 'to', type: 'sap.ui.core.Control' }, toId: { name: 'toId', type: 'string' }, firstTime: { name: 'firstTime', type: 'boolean' }, isTo: { name: 'isTo', type: 'boolean' }, isBack: { name: 'isBack', type: 'boolean' }, isBackToTop: { name: 'isBackToTop', type: 'boolean' }, isBackToPage: { name: 'isBackToPage', type: 'boolean' }, direction: { name: 'direction', type: 'string' } } },
    afterNavigate: { name: 'afterNavigate', type: 'sap.m.NavContainer.AfterNavigateEvent', parameters: { from: { name: 'from', type: 'sap.ui.core.Control' }, fromId: { name: 'fromId', type: 'string' }, to: { name: 'to', type: 'sap.ui.core.Control' }, toId: { name: 'toId', type: 'string' }, firstTime: { name: 'firstTime', type: 'boolean' }, isTo: { name: 'isTo', type: 'boolean' }, isBack: { name: 'isBack', type: 'boolean' }, isBackToTop: { name: 'isBackToTop', type: 'boolean' }, isBackToPage: { name: 'isBackToPage', type: 'boolean' }, direction: { name: 'direction', type: 'string' } } },
    navigationFinished: { name: 'navigationFinished', type: 'sap.m.NavContainer.NavigationFinishedEvent', parameters: { fromId: { name: 'fromId', type: 'string' }, toId: { name: 'toId', type: 'string' }, firstTime: { name: 'firstTime', type: 'boolean' }, isTo: { name: 'isTo', type: 'boolean' }, isBack: { name: 'isBack', type: 'boolean' }, isBackToTop: { name: 'isBackToTop', type: 'boolean' }, isBackToPage: { name: 'isBackToPage', type: 'boolean' }, direction: { name: 'direction', type: 'string' } } },
  },
  {},
  ['getPage', 'getCurrentPage', 'getPreviousPage', 'currentPageIsTopPage', 'to', 'back', 'backToPage', 'backToTop', 'insertPreviousPage', 'focus'],
  { stereotype: 'control', interfaces: ['sap.ui.core.IPlaceholderSupport'], defaultAggregationName: 'pages' },
)
