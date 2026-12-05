import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5WizardStep from './Ui5WizardStep.vue'

const meta = { title: 'sap.m/WizardStep', component: Ui5WizardStep, args: { id: 'wizard-step', title: 'Enter details', stepIndex: 0, visible: true } } satisfies Meta<typeof Ui5WizardStep>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = { render: args => ({ setup: () => () => h('div', { style: { width: '43rem' } }, [h(Ui5WizardStep, args, { default: () => h('span', { class: 'sapMText sapUiSelectable sapMTextMaxWidth', dir: 'auto', style: { textAlign: 'left' } }, 'Provide your customer information.') })]) }) }
export const Optional: Story = { args: { optional: true } }
export const Invalid: Story = { args: { validated: false } }
export const CustomTitleLevel: Story = { args: { titleLevel: 'H2' } }
