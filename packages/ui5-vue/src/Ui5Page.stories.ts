import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Text from './Ui5Text.vue'

const components = { Ui5Bar, Ui5Button, Ui5Page, Ui5SearchField, Ui5Text }
const footer = '<template #footer><Ui5Bar><template #right><Ui5Button text="Save" type="Emphasized" /><Ui5Button text="Cancel" /></template></Ui5Bar></template>'

const meta = {
  title: 'sap.m/Page',
  component: Ui5Page,
  render: args => ({
    components,
    setup: () => ({ args }),
    template: `<div style="height:24rem"><Ui5Page v-bind="args"><Ui5Text text="Page content"/>${footer}</Ui5Page></div>`,
  }),
} satisfies Meta<typeof Ui5Page>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { title: 'Page title' } }
export const Blank: Story = {
  args: {},
  render: args => ({ components, setup: () => ({ args }), template: '<div style="height:24rem"><Ui5Page v-bind="args"><Ui5Text text="Page content"/></Ui5Page></div>' }),
}
export const Navigation: Story = { args: { title: 'Page title', showNavButton: true } }
export const TitleCenter: Story = { args: { title: 'Page title', showNavButton: true, titleAlignment: 'Center' } }
export const SubHeaderAndHeaderContent: Story = {
  args: { title: 'Page title', showNavButton: true },
  render: args => ({
    components,
    setup: () => ({ args }),
    template: `<div style="height:24rem"><Ui5Page v-bind="args"><template #headerContent><Ui5Button icon="sap-icon://action" tooltip="Share" /></template><template #subHeader><Ui5Bar><template #middle><Ui5SearchField width="100%" /></template></Ui5Bar></template><Ui5Text text="Page content"/>${footer}</Ui5Page></div>`,
  }),
}
export const FloatingFooter: Story = { args: { title: 'Page title', floatingFooter: true } }
export const ListBackground: Story = { args: { title: 'Page title', backgroundDesign: 'List' } }
export const Compact: Story = {
  args: { title: 'Compact page' },
  decorators: [story => ({ components: { story }, template: '<div class="sapUiSizeCompact"><story /></div>' })],
}
