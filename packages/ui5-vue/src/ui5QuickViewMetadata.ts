import { createMetadata } from './ui5InputBaseMetadata'
import { ui5QuickViewBaseMetadata } from './ui5QuickViewBaseMetadata'

export const ui5QuickViewMetadata = createMetadata(
  'sap.m.QuickView',
  'sap.m',
  ui5QuickViewBaseMetadata,
  {
    placement: { name: 'placement', type: 'sap.m.PlacementType', defaultValue: 'Right', group: 'Misc' },
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: '320px', group: 'Dimension' },
  },
  {},
  {},
  {
    afterOpen: { name: 'afterOpen', type: 'sap.m.QuickView.AfterOpenEvent', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    afterClose: { name: 'afterClose', type: 'sap.m.QuickView.AfterCloseEvent', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' }, origin: { name: 'origin', type: 'sap.m.Button' } } },
    beforeOpen: { name: 'beforeOpen', type: 'sap.m.QuickView.BeforeOpenEvent', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' } } },
    beforeClose: { name: 'beforeClose', type: 'sap.m.QuickView.BeforeCloseEvent', parameters: { openBy: { name: 'openBy', type: 'sap.ui.core.Control' }, origin: { name: 'origin', type: 'sap.m.Button' } } },
  },
  {},
  ['openBy', 'close'],
  { stereotype: 'control' },
)
