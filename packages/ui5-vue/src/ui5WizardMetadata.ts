import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export const ui5WizardMetadata = createMetadata(
  'sap.m.Wizard',
  'sap.m',
  ui5ControlMetadata,
  {
    width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: 'auto', group: 'Appearance' },
    height: { name: 'height', type: 'sap.ui.core.CSSSize', defaultValue: '100%', group: 'Appearance' },
    showNextButton: { name: 'showNextButton', type: 'boolean', defaultValue: true, group: 'Behavior' },
    finishButtonText: { name: 'finishButtonText', type: 'string', defaultValue: 'Review', group: 'Appearance' },
    enableBranching: { name: 'enableBranching', type: 'boolean', defaultValue: false, group: 'Behavior', since: '1.32' },
    backgroundDesign: { name: 'backgroundDesign', type: 'sap.m.PageBackgroundDesign', defaultValue: 'Standard', group: 'Appearance' },
    renderMode: { name: 'renderMode', type: 'sap.m.WizardRenderMode', defaultValue: 'Scroll', group: 'Appearance', since: '1.84' },
    stepTitleLevel: { name: 'stepTitleLevel', type: 'sap.ui.core.TitleLevel', defaultValue: 'H3', group: 'Appearance', since: '1.115' },
  },
  { steps: { name: 'steps', type: 'sap.m.WizardStep', multiple: true, singularName: 'step' } },
  { currentStep: { name: 'currentStep', type: 'sap.m.WizardStep', multiple: false, since: '1.50' } },
  {
    stepActivate: { name: 'stepActivate', parameters: { index: { name: 'index', type: 'int' } } },
    navigationChange: { name: 'navigationChange', parameters: { step: { name: 'step', type: 'sap.m.WizardStep' } }, since: '1.101' },
    complete: { name: 'complete', parameters: {} },
  },
  {},
  ['validateStep', 'invalidateStep', 'nextStep', 'previousStep', 'getProgress', 'getProgressStep', 'goToStep', 'discardProgress', 'setCurrentStep', 'setShowNextButton', 'getFinishButtonText', 'addStep', 'insertStep', 'removeStep', 'removeAllSteps', 'destroySteps'],
  { stereotype: 'control', defaultAggregationName: 'steps' },
)
