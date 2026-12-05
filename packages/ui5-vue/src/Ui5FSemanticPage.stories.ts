import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Button from './Ui5Button.vue'
import Ui5FSemanticPage from './Ui5FSemanticPage.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'

const meta = { title: 'sap.f.semantic/SemanticPage', component: Ui5FSemanticPage, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Ui5FSemanticPage>

export default meta
type Story = StoryObj<typeof meta>

function render(args: object) {
  return {
    components: { Ui5FSemanticPage, Ui5Title, Ui5Text, Ui5Button },
    setup: () => ({ args }),
    template: '<div style="height:32rem;width:56rem"><Ui5FSemanticPage v-bind="args"><template #titleHeading><Ui5Title text="Semantic Title" /></template><template #titleCustomTextActions><Ui5Button text="Custom text" /></template><template #footerCustomActions><Ui5Button text="Custom footer" /></template><template #headerContent><Ui5Text text="Header content" /></template><Ui5Text text="Body" /></Ui5FSemanticPage></div>',
  }
}

export const AllActions: Story = {
  args: {
    showFooter: true,
    actions: {
      titleMainAction: { text: 'Main' },
      editAction: {},
      deleteAction: {},
      copyAction: {},
      addAction: {},
      favoriteAction: {},
      flagAction: {},
      fullScreenAction: {},
      closeAction: {},
      footerMainAction: {},
      positiveAction: {},
      negativeAction: {},
      sendEmailAction: {},
      printAction: {},
      messagesIndicator: { count: 2 },
    },
  },
  render,
}
export const SingleShareAction: Story = { args: { showFooter: true, actions: { editAction: {}, printAction: {} } }, render }
export const NavigationActions: Story = { args: { actions: { fullScreenAction: {}, exitFullScreenAction: {}, closeAction: {} } }, render }
