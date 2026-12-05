import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5App from './Ui5App.vue'

const meta = {
  title: 'sap.m/App',
  component: Ui5App,
  args: { pages: [{ id: 'home', title: 'Home' }, { id: 'details', title: 'Details' }], initialPage: 'home' },
  render: args => ({
    components: { Ui5App },
    setup: () => ({ args }),
    template: '<div style="height:24rem;border:1px solid #89919a"><Ui5App v-bind="args" v-slot:page="{ page, navigate }"><main style="padding:1rem"><h2>{{ page.title }}</h2><button @click="navigate(\'details\')">Open details</button></main></Ui5App></div>',
  }),
} satisfies Meta<typeof Ui5App>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
