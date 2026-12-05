import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NavContainer from './Ui5NavContainer.vue'

const meta = {
  title: 'sap.m/NavContainer',
  component: Ui5NavContainer,
  args: { pages: [{ id: 'home', title: 'Home' }, { id: 'details', title: 'Details' }, { id: 'settings', title: 'Settings' }], initialPage: 'home' },
  render: args => ({
    components: { Ui5NavContainer },
    setup: () => ({ args }),
    template: '<div style="width:36rem;height:20rem"><Ui5NavContainer v-bind="args" v-slot:page="{ page, navigate }"><div style="padding:2rem"><h2>{{ page.title }}</h2><button v-if="page.id === \'home\'" type="button" @click="navigate(\'details\')">Open details</button><button v-if="page.id === \'details\'" type="button" @click="navigate(\'settings\')">Open settings</button></div></Ui5NavContainer></div>',
  }),
} satisfies Meta<typeof Ui5NavContainer>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Fade: Story = { args: { defaultTransitionName: 'fade' } }
export const AutoFocusOff: Story = { args: { autoFocus: false } }
