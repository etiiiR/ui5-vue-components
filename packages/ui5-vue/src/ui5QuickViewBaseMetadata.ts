import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5QuickViewBaseMetadata = createMetadata(
  'sap.m.QuickViewBase',
  'sap.m',
  ui5ControlMetadata,
  {},
  { pages: { name: 'pages', type: 'sap.m.QuickViewPage', multiple: true, singularName: 'page' } },
  {},
  {
    navigate: { name: 'navigate', type: 'sap.m.NavContainer.NavigateEvent', allowPreventDefault: true, parameters: { from: { name: 'from', type: 'sap.ui.core.Control' }, fromId: { name: 'fromId', type: 'string' }, to: { name: 'to', type: 'sap.ui.core.Control' }, toId: { name: 'toId', type: 'string' }, firstTime: { name: 'firstTime', type: 'boolean' }, isTo: { name: 'isTo', type: 'boolean' }, isBack: { name: 'isBack', type: 'boolean' }, isBackToTop: { name: 'isBackToTop', type: 'boolean' }, isBackToPage: { name: 'isBackToPage', type: 'boolean' }, direction: { name: 'direction', type: 'string' }, navOrigin: { name: 'navOrigin', type: 'sap.ui.core.Control' } } },
    afterNavigate: { name: 'afterNavigate', type: 'sap.m.NavContainer.AfterNavigateEvent', parameters: { from: { name: 'from', type: 'sap.ui.core.Control' }, fromId: { name: 'fromId', type: 'string' }, to: { name: 'to', type: 'sap.ui.core.Control' }, toId: { name: 'toId', type: 'string' }, firstTime: { name: 'firstTime', type: 'boolean' }, isTo: { name: 'isTo', type: 'boolean' }, isBack: { name: 'isBack', type: 'boolean' }, isBackToTop: { name: 'isBackToTop', type: 'boolean' }, isBackToPage: { name: 'isBackToPage', type: 'boolean' }, direction: { name: 'direction', type: 'string' }, navOrigin: { name: 'navOrigin', type: 'sap.ui.core.Control' }, isTopPage: { name: 'isTopPage', type: 'boolean' } } },
  },
  {},
  ['navigateBack', 'getNavContainer'],
  { stereotype: 'control', defaultAggregationName: 'pages' },
)
