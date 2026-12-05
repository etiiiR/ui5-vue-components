import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** sap.m.DraftIndicator metadata based on the pinned OpenUI5 1.153.0 source. */
export const ui5DraftIndicatorMetadata = createMetadata(
  'sap.m.DraftIndicator',
  'sap.m',
  ui5ControlMetadata,
  {
    state: { name: 'state', type: 'sap.m.DraftIndicatorState', defaultValue: 'Clear', group: 'Behavior' },
    minDisplayTime: { name: 'minDisplayTime', type: 'int', defaultValue: 1500, group: 'Behavior' },
  },
  {
    _label: { name: '_label', type: 'sap.m.Label', multiple: false, visibility: 'hidden' },
  },
  {},
  {},
  {},
  ['getState', 'setState', 'getMinDisplayTime', 'setMinDisplayTime', 'showDraftSaving', 'showDraftSaved', 'clearDraftState'],
  { stereotype: 'control' },
)
