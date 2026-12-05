import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5IllustratedMessagePublicApi } from './ui5IllustratedMessage'
import { defineComponent, h, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'

// `showAdditionalContent` is a story-only arg that toggles the additionalContent slot.
type IllustratedMessageStoryArgs = InstanceType<typeof Ui5IllustratedMessage>['$props'] & { showAdditionalContent?: boolean }

const meta = {
  title: 'sap.m/IllustratedMessage',
  component: Ui5IllustratedMessage,
  args: { id: 'illustrated-message', illustrationSize: 'Spot', illustrationType: 'sapIllus-NoSearchResults' },
  render: args => ({
    components: { Ui5Button, Ui5IllustratedMessage },
    setup: () => ({ args }),
    template: '<Ui5IllustratedMessage v-bind="args"><template v-if="args.showAdditionalContent !== false" #additionalContent><Ui5Button text="Clear filters" type="Emphasized" /></template></Ui5IllustratedMessage>',
  }),
} satisfies Meta<IllustratedMessageStoryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const FormattedDescription: Story = { args: { title: 'No results found', description: 'Try <strong>changing</strong> your search criteria.', enableFormattedText: true } }
export const Dot: Story = { args: { illustrationSize: 'Dot', title: 'No data', description: 'No items are available.', showAdditionalContent: false } }
export const Base: Story = { args: { illustrationSize: 'Base', title: 'No data', description: 'No items are available.', showAdditionalContent: false } }
export const Dialog: Story = { args: { illustrationSize: 'Dialog', title: 'No data', description: 'No items are available.', showAdditionalContent: false } }
export const Scene: Story = { args: { illustrationSize: 'Scene', title: 'All done', description: 'Your work is ready.', showAdditionalContent: false } }
export const Auto: Story = { args: { illustrationSize: 'Auto', title: 'No data', description: 'No items are available.', showAdditionalContent: false } }
export const Busy: Story = { args: { busy: true, busyIndicatorDelay: 0 } }
export const Blocked: Story = { args: { blocked: true } }
function autoVertical(height: number, width = 480): Story {
  return {
    args: {
      illustrationSize: 'Auto',
      enableVerticalResponsiveness: true,
      title: 'No data',
      description: 'No items are available.',
      style: { height: `${height}px`, ...(width === 480 ? {} : { width: `${width}px` }) },
      showAdditionalContent: false,
    },
  }
}
export const AutoVerticalBase: Story = autoVertical(80)
export const AutoVerticalDot: Story = autoVertical(120)
export const AutoVerticalSpot: Story = autoVertical(200)
export const AutoVerticalDialog: Story = autoVertical(350)
export const AutoVerticalScene: Story = autoVertical(500, 720)
export const AutoNarrow: Story = {
  args: {
    illustrationSize: 'Auto',
    title: 'No data',
    description: 'No items are available.',
    style: { width: '240px' },
    showAdditionalContent: false,
  },
}
export const ClassStyle: Story = {
  args: {
    title: 'No data',
    description: 'No items are available.',
    class: 'illustrated-message-caller-class',
    style: { outline: '2px solid rgb(170, 8, 8)', borderRadius: '8px' },
    showAdditionalContent: false,
  },
  render: args => defineComponent({
    setup() {
      const api = shallowRef<Ui5IllustratedMessagePublicApi>()
      const storyWindow = window as Window & { __ui5IllustratedMessageApi?: Ui5IllustratedMessagePublicApi }
      onMounted(() => {
        storyWindow.__ui5IllustratedMessageApi = api.value
      })
      onBeforeUnmount(() => {
        delete storyWindow.__ui5IllustratedMessageApi
      })
      return () => h(Ui5IllustratedMessage, { ...args, ref: api })
    },
  }),
}
