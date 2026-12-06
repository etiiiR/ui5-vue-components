import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import FlexibleColumnLayoutSample from '../../../src/samples/FlexibleColumnLayoutSample.vue'
import sampleSource from '../../../src/samples/FlexibleColumnLayoutSample.vue?raw'
import Ui5FlexibleColumnLayout from './Ui5FlexibleColumnLayout.vue'

const source = sampleSource.replace(/import type .*\n(?:import .*\n)+/, [
  'import type { Ui5FlexibleColumnLayoutType } from \'@ui5-vue/components\'',
  'import { Ui5Button, Ui5FlexibleColumnLayout, Ui5Page } from \'@ui5-vue/components\'',
  'import { shallowRef, useTemplateRef } from \'vue\'',
  '',
].join('\n'))

const meta = {
  title: 'sap.f/FlexibleColumnLayout',
  id: 'layout-flexiblecolumnlayout',
  component: Ui5FlexibleColumnLayout,
  parameters: { docs: { source: { code: source, language: 'html' } } },
} satisfies Meta
export default meta

type Story = StoryObj<typeof meta>

export const OneColumn: Story = {
  render: () => h(FlexibleColumnLayoutSample, { initialLayout: 'OneColumn' }),
}

export const TwoColumns: Story = {
  render: () => h(FlexibleColumnLayoutSample, { initialLayout: 'TwoColumnsMidExpanded' }),
}

export const ThreeColumns: Story = {
  render: () => h(FlexibleColumnLayoutSample, { initialLayout: 'ThreeColumnsMidExpanded' }),
}
