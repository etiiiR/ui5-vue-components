import type { Ui5WizardPublicApi } from '../../packages/ui5-vue/src/ui5Wizard'
import type { Ui5WizardStepPublicApi } from '../../packages/ui5-vue/src/ui5WizardStep'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Wizard from '../../packages/ui5-vue/src/Ui5Wizard.vue'
import Ui5WizardStep from '../../packages/ui5-vue/src/Ui5WizardStep.vue'

function createSteps() {
  return [
    { id: 'one', title: 'Account', validated: true },
    { id: 'two', title: 'Details', validated: false, optional: true },
    { id: 'three', title: 'Review', validated: true },
  ]
}

describe('sap.m.Wizard initial Vue API', () => {
  it('renders SAP Wizard progress navigation, step regions and defaults', () => {
    const wrapper = mount(Ui5Wizard, { props: { steps: createSteps() } })
    expect(wrapper.classes()).toContain('sapMWizardModeScroll')
    expect(wrapper.find('nav.sapMWizardProgressNav').exists()).toBe(true)
    expect(wrapper.findAll('.sapMWizardProgressNavStep')).toHaveLength(3)
    expect(wrapper.get('[aria-current="step"] .sapMWizardProgressNavStepTitle').text()).toBe('Account')
    expect(wrapper.findAll('.sapMWizardStep')).toHaveLength(3)
    expect(wrapper.find('#one-nextButton').exists()).toBe(true)
  })

  it('advances and returns through the validated linear flow with SAP events', async () => {
    const wrapper = mount(Ui5Wizard, { props: { steps: createSteps() } })
    const api = wrapper.vm as unknown as Ui5WizardPublicApi
    api.invalidateStep('one')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#one-nextButton').classes()).toContain('sapMWizardNextButtonHidden')
    api.nextStep()
    await wrapper.vm.$nextTick()
    expect(api.getProgress()).toBe(2)
    expect(api.getProgressStep()?.id).toBe('two')
    expect(wrapper.emitted('stepActivate')?.[0]?.[0]).toMatchObject({ parameters: { index: 2 } })
    expect(wrapper.emitted('navigationChange')?.[0]?.[0]).toMatchObject({ parameters: { step: { id: 'two' } } })
    api.previousStep()
    await wrapper.vm.$nextTick()
    expect(api.getProgress()).toBe(1)
  })

  it('fires WizardStep activate once on first activation and not when revisiting', async () => {
    const wrapper = mount(Ui5Wizard, { props: { steps: createSteps() } })
    const api = wrapper.vm as unknown as Ui5WizardPublicApi
    const [first, second] = wrapper.findAllComponents(Ui5WizardStep)

    expect(first?.classes()).toContain('sapMWizardStepActivated')
    expect(first?.emitted('activate')).toHaveLength(1)
    api.nextStep()
    await wrapper.vm.$nextTick()
    expect(second?.classes()).toContain('sapMWizardStepActivated')
    expect(second?.emitted('activate')).toHaveLength(1)

    api.goToStep('one')
    await wrapper.vm.$nextTick()
    api.goToStep('two')
    await wrapper.vm.$nextTick()
    expect(second?.emitted('activate')).toHaveLength(1)
  })

  it('supports direct current-step setting, completion and aggregation methods', async () => {
    const wrapper = mount(Ui5Wizard, { props: { steps: createSteps() } })
    const api = wrapper.vm as unknown as Ui5WizardPublicApi
    api.setCurrentStep('three')
    await wrapper.vm.$nextTick()
    expect(api.getCurrentStep()).toBe('three')
    expect(api.getProgress()).toBe(3)
    api.nextStep()
    expect(wrapper.emitted('complete')).toHaveLength(1)
    expect(api.isA(['sap.m.Wizard', 'sap.ui.core.Control'])).toBe(true)
    expect(api.removeAllSteps().map(step => step.id)).toEqual(['one', 'two', 'three'])
    expect(api.getSteps()).toEqual([])
  })

  it('follows WizardStep nextStep associations when branching is enabled', async () => {
    const wrapper = mount(Ui5Wizard, { props: {
      enableBranching: true,
      steps: [
        { id: 'one', title: 'Account', subsequentSteps: ['three'] },
        { id: 'two', title: 'Details' },
        { id: 'three', title: 'Review' },
      ],
    } })
    const api = wrapper.vm as unknown as Ui5WizardPublicApi
    const firstStep = wrapper.findComponent(Ui5WizardStep).vm as unknown as Ui5WizardStepPublicApi
    firstStep.setNextStep('three')
    await wrapper.vm.$nextTick()

    api.nextStep()
    await wrapper.vm.$nextTick()
    expect(api.getCurrentStep()).toBe('three')
    expect(api.getProgress()).toBe(2)
    expect(wrapper.get('[aria-current="step"] .sapMWizardProgressNavStepTitle').text()).toBe('Review')
    expect(wrapper.find('#two').exists()).toBe(true)
    expect(wrapper.get('.sapMWizardProgressNavStep:nth-child(2)').attributes('aria-disabled')).toBe('true')

    api.previousStep()
    expect(api.getCurrentStep()).toBe('one')
  })
})

describe('sap.m.Wizard step numbering and next button text', () => {
  it('prefixes step titles only in Page mode, sets the numbered invisible text and the localized next button text', () => {
    const scroll = mount(Ui5Wizard, { props: { steps: createSteps() } })
    const firstStep = scroll.findAllComponents(Ui5WizardStep)[0]!
    const firstId = firstStep.attributes('id')
    expect(scroll.get(`#${firstId}-Title`).text()).not.toMatch(/^\d+\. /)
    expect(scroll.get(`#${firstId}-NumberedTitle`).text()).toMatch(/^Step1 /)
    expect(scroll.get(`#${firstId}-nextButton`).text()).toBe('Step 2')
    const page = mount(Ui5Wizard, { props: { steps: createSteps(), renderMode: 'Page' } })
    const pageStepId = page.findAllComponents(Ui5WizardStep)[0]!.attributes('id')
    expect(page.get(`#${pageStepId}-Title`).text()).toMatch(/^1\. /)
  })
  it('renders the optional step label and the scrollable step container like WizardProgressNavigatorRenderer / Wizard', () => {
    const wrapper = mount(Ui5Wizard, { props: { id: 'wo', steps: [{ id: 'wo-a', title: 'Account', content: [] }, { id: 'wo-b', title: 'Details', optional: true, content: [] }] } })
    expect(wrapper.get('.sapMWizardProgressNavStepLabelOptional').text()).toBe('(Optional)')
    expect(wrapper.findAll('.sapMWizardProgressNavStepTitle')[1]!.classes()).toContain('sapMWizardProgressNavStepTitleOptional')
    const container = wrapper.get('.sapMWizardStepContainer')
    expect(container.classes()).toContain('sapUiScrollDelegate')
    expect(container.attributes('style')).toContain('overflow: hidden auto')
    wrapper.unmount()
  })
})
