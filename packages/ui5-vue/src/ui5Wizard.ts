import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5WizardStepTitleLevel } from './ui5WizardStep'

export type Ui5WizardBackgroundDesign = 'Standard' | 'Solid' | 'Transparent' | 'List'
export type Ui5WizardRenderMode = 'Scroll' | 'Page'
export interface Ui5WizardStepDefinition {
  id: string
  title: string
  icon?: string
  validated?: boolean
  optional?: boolean
  content?: VNode[]
  nextStep?: string | null
  subsequentSteps?: string[]
}
export interface Ui5WizardProps {
  id?: string
  width?: string
  height?: string
  showNextButton?: boolean
  finishButtonText?: string
  enableBranching?: boolean
  backgroundDesign?: Ui5WizardBackgroundDesign
  renderMode?: Ui5WizardRenderMode
  stepTitleLevel?: Ui5WizardStepTitleLevel | 'Auto'
  steps?: Ui5WizardStepDefinition[]
}
export interface Ui5WizardEvent {
  type: 'stepActivate' | 'navigationChange' | 'complete'
  target: Ui5WizardPublicApi
  parameters: Record<string, unknown>
  getId: () => string
  getSource: () => Ui5WizardPublicApi
  getParameters: () => Record<string, unknown>
}
export interface Ui5WizardPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getSteps: () => Ui5WizardStepDefinition[]
  getProgress: () => number
  getProgressStep: () => Ui5WizardStepDefinition | null
  getCurrentStep: () => string | null
  setCurrentStep: (step: string | Ui5WizardStepDefinition) => Ui5WizardPublicApi
  validateStep: (step: string | Ui5WizardStepDefinition) => Ui5WizardPublicApi
  invalidateStep: (step: string | Ui5WizardStepDefinition) => Ui5WizardPublicApi
  nextStep: () => Ui5WizardPublicApi
  previousStep: () => Ui5WizardPublicApi
  goToStep: (step: string | Ui5WizardStepDefinition, focusFirstStepElement?: boolean) => Ui5WizardPublicApi
  discardProgress: (step: string | Ui5WizardStepDefinition, preserveNextStep?: boolean) => Ui5WizardPublicApi
  addStep: (step: Ui5WizardStepDefinition) => Ui5WizardPublicApi
  insertStep: (step: Ui5WizardStepDefinition, index: number) => Ui5WizardPublicApi
  removeStep: (step: string | Ui5WizardStepDefinition) => Ui5WizardStepDefinition | null
  removeAllSteps: () => Ui5WizardStepDefinition[]
  destroySteps: () => Ui5WizardPublicApi
}
