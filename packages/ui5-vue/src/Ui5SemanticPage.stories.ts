import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Button from './Ui5Button.vue'
import Ui5SemanticDetailPage from './Ui5SemanticDetailPage.vue'
import Ui5SemanticFullscreenPage from './Ui5SemanticFullscreenPage.vue'
import Ui5SemanticMasterPage from './Ui5SemanticMasterPage.vue'
import Ui5SemanticPage from './Ui5SemanticPage.vue'
import Ui5Text from './Ui5Text.vue'

const meta = { title: 'sap.m/semantic/SemanticPage', component: Ui5SemanticPage, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Ui5SemanticPage>

export default meta
type Story = StoryObj<typeof meta>

const detailActions = {
  mainAction: { text: 'Go' },
  editAction: {},
  addAction: {},
  favoriteAction: {},
  printAction: {},
  sendEmailAction: {},
}

export const DetailPage: Story = {
  args: { title: 'Detail', showNavButton: true, actions: detailActions },
  render: args => ({
    components: { Ui5SemanticDetailPage, Ui5Button, Ui5Text },
    setup: () => ({ args }),
    template: '<div style="height:26rem;width:44rem"><Ui5SemanticDetailPage v-bind="args"><template #customHeaderContent><Ui5Button text="Custom H" /></template><template #customFooterContent><Ui5Button text="Custom F" /></template><Ui5Text text="Content" /></Ui5SemanticDetailPage></div>',
  }),
}

export const OptimizedShareMenu: Story = { args: { ...DetailPage.args, semanticRuleSet: 'Optimized' }, render: DetailPage.render }

export const MasterPage: Story = {
  args: { title: 'Master', actions: { multiSelectAction: {}, sort: {}, filter: {}, group: { select: { items: ['None', 'Category'] } }, addAction: {}, messagesIndicator: { count: 3 } } },
  render: args => ({
    components: { Ui5SemanticMasterPage, Ui5Text },
    setup: () => ({ args }),
    template: '<div style="height:26rem;width:30rem"><Ui5SemanticMasterPage v-bind="args"><Ui5Text text="List" /></Ui5SemanticMasterPage></div>',
  }),
}

export const FullscreenPage: Story = {
  args: { title: 'Fullscreen', showNavButton: true, actions: { saveAction: {}, cancelAction: {}, deleteAction: {}, positiveAction: { text: 'Approve' }, negativeAction: { text: 'Reject' } } },
  render: args => ({
    components: { Ui5SemanticFullscreenPage, Ui5Text },
    setup: () => ({ args }),
    template: '<div style="height:26rem;width:44rem"><Ui5SemanticFullscreenPage v-bind="args"><Ui5Text text="Content" /></Ui5SemanticFullscreenPage></div>',
  }),
}
