import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import DynamicPagePartsSample from '../../../src/samples/DynamicPagePartsSample.vue'
import source from '../../../src/samples/DynamicPagePartsSample.vue?raw'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'

const meta = {
  title: 'sap.f/DynamicPage/Parts',
  id: 'layout-dynamicpage-parts',
  component: Ui5DynamicPageTitle,
  parameters: { docs: { source: { code: source, language: 'html' } } },
} satisfies Meta
export default meta

export const Title: StoryObj<typeof meta> = {
  render: () => h(DynamicPagePartsSample, { part: 'title' }),
}

export const Header: StoryObj<typeof meta> = {
  render: () => h(DynamicPagePartsSample, { part: 'header' }),
}

export const Composed: StoryObj<typeof meta> = {
  render: () => h(DynamicPagePartsSample),
}
