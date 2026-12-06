<script setup lang="ts">
import type { Ui5WizardEvent, Ui5WizardProps, Ui5WizardPublicApi, Ui5WizardStepDefinition } from './ui5Wizard'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { ui5ShellMessages } from './ui5ShellMessages'
import { getUi5WizardMessage } from './ui5WizardMessages'
import { ui5WizardMetadata } from './ui5WizardMetadata'
import Ui5WizardStep from './Ui5WizardStep.vue'

const props = withDefaults(defineProps<Ui5WizardProps>(), {
  width: 'auto',
  height: '100%',
  showNextButton: true,
  finishButtonText: 'Review',
  enableBranching: false,
  backgroundDesign: 'Standard',
  renderMode: 'Scroll',
  stepTitleLevel: 'H3',
  steps: () => [],
})
const emit = defineEmits<{
  'update:steps': [steps: Ui5WizardStepDefinition[]]
  'update:currentStep': [stepId: string]
  'stepActivate': [event: Ui5WizardEvent]
  'navigationChange': [event: Ui5WizardEvent]
  'complete': [event: Ui5WizardEvent]
}>()
const id = props.id || `ui5-wizard-${useId()}`
const root = ref<HTMLElement | null>(null)
const steps = ref(props.steps.map(step => ({ validated: true, optional: false, ...step })))
const currentIndex = ref(0)
const reachedIndex = ref(0)
const branchPath = ref<number[]>(steps.value.length ? [0] : [])
let api!: Ui5WizardPublicApi
const currentStep = computed(() => steps.value[currentIndex.value] ?? null)
watch(() => props.steps, (value) => {
  const previousPath = branchPath.value.map(index => steps.value[index]?.id).filter((stepId): stepId is string => Boolean(stepId))
  steps.value = value.map(step => ({ validated: true, optional: false, ...step }))
  currentIndex.value = Math.min(currentIndex.value, Math.max(0, steps.value.length - 1))
  reachedIndex.value = Math.min(reachedIndex.value, Math.max(0, steps.value.length - 1))
  branchPath.value = previousPath.map(stepId => steps.value.findIndex(step => step.id === stepId)).filter(index => index >= 0)
  if (steps.value.length && !branchPath.value.length)
    branchPath.value = [0]
})
function makeEvent(type: Ui5WizardEvent['type'], parameters: Record<string, unknown>): Ui5WizardEvent {
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void
function fire(type: Ui5WizardEvent['type'], parameters: Record<string, unknown> = {}) {
  emitDynamic(type, makeEvent(type, parameters))
}
function indexOf(step: string | Ui5WizardStepDefinition) {
  return steps.value.findIndex(item => item === step || item.id === (typeof step === 'string' ? step : step.id))
}
function updateStepTitle(stepId: string, title: string) {
  const step = steps.value.find(item => item.id === stepId)
  if (!step || step.title === title)
    return
  step.title = title
  emit('update:steps', [...steps.value])
}
function updateStepAssociation(stepId: string, name: 'nextStep' | 'subsequentSteps', value: string | null | string[]) {
  const step = steps.value.find(item => item.id === stepId)
  if (!step)
    return
  if (name === 'nextStep') {
    const nextIndex = value == null ? -1 : indexOf(value as string)
    const isVisited = props.enableBranching
      ? branchPath.value.includes(nextIndex)
      : nextIndex >= 0 && nextIndex <= reachedIndex.value
    if (nextIndex >= 0 && isVisited) {
      throw new Error('The step that you are trying to activate has already been visited. You are creating a loop inside the wizard.')
    }
    step.nextStep = value as string | null
  }
  else {
    step.subsequentSteps = [...(value as string[])]
  }
  emit('update:steps', [...steps.value])
}
const localeLanguage = useUi5LocaleLanguage()
const messages = useUi5Messages(ui5ShellMessages)
// Wizard#getFinishButtonText: the default "Review" is replaced by the localized WIZARD_FINISH text.
function getFinishButtonText() {
  return props.finishButtonText === 'Review' ? getUi5WizardMessage('WIZARD_FINISH') : props.finishButtonText
}
function wizardStepContext(step: Ui5WizardStepDefinition, index: number) {
  const reviewStep = props.enableBranching
    ? step.nextStep == null && !step.subsequentSteps?.length
    : index === steps.value.length - 1
  return {
    bLast: index === currentIndex.value,
    bReviewStep: reviewStep,
    // Wizard#_getNextButtonText
    sButtonText: reviewStep ? getFinishButtonText() : `${getUi5SapMMessage(localeLanguage.value, 'WIZARD_STEP')} ${index + 2}`,
    bParentAllowsButtonShow: props.showNextButton,
  }
}
function activate(index: number, announce = true, markReached = true) {
  if (index < 0 || index >= steps.value.length)
    return
  const previousIndex = currentIndex.value
  currentIndex.value = index
  if (markReached) {
    if (props.enableBranching) {
      const pathIndex = branchPath.value.indexOf(index)
      branchPath.value = pathIndex >= 0
        ? branchPath.value.slice(0, pathIndex + 1)
        : [...branchPath.value.slice(0, branchPath.value.indexOf(previousIndex) + 1), index]
    }
    else {
      reachedIndex.value = Math.max(reachedIndex.value, index)
    }
  }
  const step = steps.value[index]!
  emit('update:currentStep', step.id)
  if (announce) {
    fire('stepActivate', { index: index + 1 })
    fire('navigationChange', { step })
  }
}
function validateStep(step: string | Ui5WizardStepDefinition) {
  const index = indexOf(step)
  if (index >= 0)
    steps.value[index]!.validated = true
  return api
}
function invalidateStep(step: string | Ui5WizardStepDefinition) {
  const index = indexOf(step)
  if (index >= 0)
    steps.value[index]!.validated = false
  return api
}
function nextStep() {
  if (!steps.value.length)
    return api
  const step = currentStep.value!
  step.validated = true
  if (props.enableBranching) {
    if (step.nextStep == null) {
      if (step.subsequentSteps?.length)
        throw new Error('The wizard is in branching mode, and the nextStep association is not set.')
      fire('complete')
      return api
    }
    const targetIndex = indexOf(step.nextStep)
    if (targetIndex < 0)
      throw new Error('The next step that you have defined is not part of the wizard steps aggregation.')
    if (step.subsequentSteps?.length && !step.subsequentSteps.includes(step.nextStep))
      throw new Error('The next step that you have defined is not contained inside the subsequentSteps association of the current step.')
    if (branchPath.value.includes(targetIndex))
      throw new Error('The step that you are trying to activate has already been visited. You are creating a loop inside the wizard.')
    activate(targetIndex)
  }
  else if (currentIndex.value === steps.value.length - 1) {
    fire('complete')
  }
  else {
    activate(currentIndex.value + 1)
  }
  return api
}
function previousStep() {
  if (props.enableBranching && branchPath.value.length > 1)
    activate(branchPath.value[branchPath.value.length - 2]!)
  else if (currentIndex.value > 0)
    discardProgress(steps.value[currentIndex.value - 1]!)
  return api
}
function goToStep(step: string | Ui5WizardStepDefinition, _focusFirstStepElement = true) {
  const index = indexOf(step)
  if (index >= 0 && (props.enableBranching ? branchPath.value.includes(index) : index <= reachedIndex.value))
    activate(index)
  return api
}
function discardProgress(step: string | Ui5WizardStepDefinition, preserveNextStep = false) {
  const index = indexOf(step)
  if (index < 0 || index > currentIndex.value)
    return api
  const newLast = Math.min(steps.value.length - 1, index + (preserveNextStep ? 1 : 0))
  for (let current = newLast + 1; current < steps.value.length; current++)
    steps.value[current]!.validated = true
  reachedIndex.value = newLast
  activate(index, true, false)
  return api
}
function addStep(step: Ui5WizardStepDefinition) {
  if (steps.value.length < 8) {
    steps.value.push({ validated: true, optional: false, ...step })
    emit('update:steps', [...steps.value])
  }
  return api
}
function insertStep(_step: Ui5WizardStepDefinition, _index: number): Ui5WizardPublicApi {
  throw new Error('Dynamic step insertion is not supported by sap.m.Wizard.')
}
function removeStep(_step: string | Ui5WizardStepDefinition): Ui5WizardStepDefinition | null {
  throw new Error('Dynamic step removal is not supported by sap.m.Wizard.')
}
function removeAllSteps() {
  const removed = [...steps.value]
  steps.value = []
  currentIndex.value = 0
  reachedIndex.value = 0
  emit('update:steps', [])
  return removed
}
function destroySteps() {
  removeAllSteps()
  return api
}
function setCurrentStep(step: string | Ui5WizardStepDefinition) {
  const index = indexOf(step)
  if (index >= 0)
    activate(index)
  return api
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5WizardMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5WizardMetadata.isA(type)) : ui5WizardMetadata.isA(name),
  getSteps: () => [...steps.value],
  getProgress: () => props.enableBranching ? Math.max(1, branchPath.value.indexOf(currentIndex.value) + 1) : currentIndex.value + 1,
  getProgressStep: () => currentStep.value,
  getCurrentStep: () => currentStep.value?.id ?? null,
  setCurrentStep,
  validateStep,
  invalidateStep,
  nextStep,
  previousStep,
  goToStep,
  discardProgress,
  addStep,
  insertStep,
  removeStep,
  removeAllSteps,
  destroySteps,
}
defineExpose(withUi5ControlBase(api, ui5WizardMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    :id="id" ref="root" class="sapMWizard" :class="[`sapMWizardBg${props.backgroundDesign}`, `sapMWizardMode${props.renderMode}`]"
    :style="{ width: props.width, height: props.height }" role="region" :aria-label="messages.wizard"
  >
    <nav class="sapMWizardProgressNav sapContrastPlus" :aria-label="messages.wizardProgress" :data-sap-ui-wpn-step-count="steps.length" data-sap-ui-customfastnavgroup="true">
      <ul class="sapMWizardProgressNavList" role="list" :aria-controls="`${id}-step-container`">
        <li
          v-for="(step, index) in steps" :key="step.id" class="sapMWizardProgressNavStep"
          :class="{ sapMWizardProgressNavStepCurrent: index === currentIndex, sapMWizardProgressNavStepActivated: props.enableBranching ? branchPath.includes(index) : index <= reachedIndex }"
          :data-sap-ui-wpn-step="props.enableBranching ? branchPath.indexOf(index) + 1 || undefined : index + 1" :data-sap-ui-wpn-step-current="index === currentIndex ? 'true' : undefined"
          :data-sap-ui-wpn-step-active="(props.enableBranching ? branchPath.includes(index) : index <= reachedIndex) ? 'true' : undefined" :aria-current="index === currentIndex ? 'step' : undefined"
          :aria-posinset="props.enableBranching ? branchPath.indexOf(index) + 1 || undefined : index + 1" :aria-setsize="props.enableBranching ? branchPath.length : steps.length" :aria-disabled="props.enableBranching ? !branchPath.includes(index) : index > reachedIndex" :tabindex="(props.enableBranching ? branchPath.includes(index) : index <= reachedIndex) ? 0 : -1"
          role="listitem" @click="goToStep(step)" @keydown.enter.prevent="goToStep(step)" @keydown.space.prevent="goToStep(step)"
        >
          <div class="sapMWizardProgressNavStepContainer">
            <span class="sapMWizardProgressNavStepCircle">{{ index + 1 }}</span>
            <span class="sapMWizardProgressNavStepTitleContainer">
              <span class="sapMWizardProgressNavStepTitle" :class="{ sapMWizardProgressNavStepTitleOptional: step.optional }">{{ step.title }}</span>
              <span v-if="step.optional" class="sapMWizardProgressNavStepLabelOptional">{{ getUi5WizardMessage('WIZARD_STEP_OPTIONAL_STEP_TEXT') }}</span>
            </span>
          </div>
        </li>
      </ul>
    </nav>
    <!-- Wizard#_initStepContainer: a ScrollEnablement container (sapUiScrollDelegate, overflow hidden auto). -->
    <section :id="`${id}-step-container`" class="sapMWizardStepContainer sapUiResponsivePadding--content sapUiScrollDelegate" style="overflow: hidden auto">
      <template v-for="(step, index) in steps" :key="step.id">
        <Ui5WizardStep
          v-if="props.renderMode === 'Scroll' || index === currentIndex" :id="step.id" :title="step.title"
          :icon="step.icon" :validated="step.validated" :optional="step.optional" :step-index="props.renderMode === 'Page' ? index + 1 : null" :_step-number="index + 1"
          :active="props.enableBranching ? branchPath.includes(index) : index <= reachedIndex" :wizard-context="wizardStepContext(step, index)"
          :title-level="props.stepTitleLevel === 'Auto' ? 'H3' : props.stepTitleLevel" :content="step.content"
          :next-step="step.nextStep" :subsequent-steps="step.subsequentSteps"
          @update:title="value => updateStepTitle(step.id, value)"
          @update:next-step="value => updateStepAssociation(step.id, 'nextStep', value)"
          @update:subsequent-steps="value => updateStepAssociation(step.id, 'subsequentSteps', value)"
          @complete="nextStep"
        >
          <slot name="stepContent" :step="step" :index="index" :active="index === currentIndex">
            <component :is="node" v-for="(node, nodeIndex) in step.content || []" :key="node.key ?? nodeIndex" />
          </slot>
        </Ui5WizardStep>
      </template>
    </section>
  </div>
</template>
