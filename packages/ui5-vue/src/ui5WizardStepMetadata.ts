import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

/** Metadata from the pinned OpenUI5 `sap.m.WizardStep` source. */
export const ui5WizardStepMetadata = createMetadata(
  'sap.m.WizardStep',
  'sap.m',
  ui5ControlMetadata,
  {
    title: { name: 'title', type: 'string', defaultValue: '', group: 'Appearance' },
    icon: { name: 'icon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance' },
    validated: { name: 'validated', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.32' },
    optional: { name: 'optional', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.54' },
    _titleLevel: { name: '_titleLevel', type: 'sap.ui.core.TitleLevel', defaultValue: 'H3', group: 'Appearance', visibility: 'hidden' },
  },
  {
    content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content' },
    _nextButton: { name: '_nextButton', type: 'sap.m.Button', multiple: false, visibility: 'hidden' },
  },
  {
    subsequentSteps: { name: 'subsequentSteps', type: 'sap.m.WizardStep', multiple: true, singularName: 'subsequentStep', since: '1.32' },
    nextStep: { name: 'nextStep', type: 'sap.m.WizardStep', multiple: false, since: '1.32' },
  },
  {
    complete: { name: 'complete', type: 'sap.ui.base.Event' },
    activate: { name: 'activate', type: 'sap.ui.base.Event' },
  },
  {},
  ['setWizardContext', '_getNumberInvisibleText', '_setNumberInvisibleText', 'setLast', 'setButtonVisibility', 'displayButton', '_activate', '_deactivate', '_complete', 'hasListeners'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)
