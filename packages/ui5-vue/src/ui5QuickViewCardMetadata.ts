import { createMetadata } from './ui5InputBaseMetadata'
import { ui5QuickViewBaseMetadata } from './ui5QuickViewBaseMetadata'

export const ui5QuickViewCardMetadata = createMetadata(
  'sap.m.QuickViewCard',
  'sap.m',
  ui5QuickViewBaseMetadata,
  { showVerticalScrollBar: { name: 'showVerticalScrollBar', type: 'boolean', defaultValue: true, group: 'Behavior' } },
  {},
  {},
  {},
  {},
  [],
  { stereotype: 'control' },
)
