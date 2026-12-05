import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import Ui5ToolHeader from './Ui5ToolHeader.vue'
import Ui5ToolHeaderUtilitySeparator from './Ui5ToolHeaderUtilitySeparator.vue'
import Ui5ToolPage from './Ui5ToolPage.vue'

const meta = {
  title: 'sap.tnt/ToolPage',
  component: Ui5ToolPage,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5ToolPage>
export default meta
type Story = StoryObj<typeof meta>

function header() {
  return h(Ui5ToolHeader, { id: 'th' }, () => [
    h(Ui5Button, { id: 'th-menu', icon: 'sap-icon://menu2', type: 'Transparent' }),
    h(Ui5Title, { id: 'th-title', text: 'Tool Page', level: 'H6' }),
    h(Ui5ToolbarSpacer),
    h(Ui5Button, { id: 'th-edit', text: 'Edit', type: 'Transparent' }),
    h(Ui5ToolHeaderUtilitySeparator),
    h(Ui5Button, { id: 'th-bell', icon: 'sap-icon://bell', type: 'Transparent' }),
  ])
}

/** Like the SAPUI5 1.153 reference: a ToolHeader (overflow button before the utility separator) and main content. */
export const Default: Story = {
  render: () => () => h('div', { style: 'height: 400px' }, [h(Ui5ToolPage, { id: 'tp' }, {
    header,
    mainContents: () => h(Ui5Text, { id: 'tp-text', text: 'Main content' }),
  })]),
}
/** Solid content background with a subheader. */
export const SubHeaderSolid: Story = {
  render: () => () => h('div', { style: 'height: 400px' }, [h(Ui5ToolPage, { id: 'tp', contentBackgroundDesign: 'Solid' }, {
    header,
    subHeader: () => h(Ui5ToolHeader, { id: 'tsh' }, () => [h(Ui5Title, { id: 'tsh-title', text: 'Sub header', level: 'H6' })]),
    mainContents: () => h(Ui5Text, { id: 'tp-text', text: 'Main content' }),
  })]),
}
