import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import { createSampleNavigationService } from '../../../src/samples/navigationServiceSample'
import Ui5Button from './Ui5Button.vue'
import { Ui5LinkData } from './ui5NavigationPopover'
import Ui5NavigationPopover from './Ui5NavigationPopover.vue'
import Ui5NavigationPopoverHandler from './Ui5NavigationPopoverHandler.vue'
import Ui5SemanticObjectController from './Ui5SemanticObjectController.vue'

const meta = {
  title: 'sap.ui.comp/NavigationPopover',
  component: Ui5NavigationPopover,
} satisfies Meta<typeof Ui5NavigationPopover>
export default meta
type Story = StoryObj<typeof meta>

/** The NavigationPopover with a main navigation, available actions with and without description and the personalization link. */
export const Standalone: Story = {
  render: () => ({
    setup() {
      const open = ref(true)
      return () => h('div', { style: 'padding: 2rem' }, [
        h(Ui5Button, { id: 'opener', text: 'HT-1000', onPress: () => open.value = !open.value }),
        h(Ui5NavigationPopover, {
          'id': 'np',
          'source': 'opener',
          'open': open.value,
          'onUpdate:open': (value: boolean) => open.value = value,
          'mainNavigationId': 'HT-1000',
          'mainNavigation': new Ui5LinkData({ text: 'Display Fact Sheet', href: '#Product-displayFactSheet', description: 'Product' }),
          'availableActions': [
            new Ui5LinkData({ key: 'Product-manage', text: 'Manage Products', href: '#Product-manage' }),
            new Ui5LinkData({ key: 'Product-overview', text: 'Product Overview', href: '#Product-overview', description: 'All products' }),
          ],
          'availableActionsPersonalizationText': 'More Links',
          'enableAvailableActionsPersonalization': true,
        }),
      ])
    },
  }),
}

function handlerStory(semanticObject: string, props: Record<string, unknown> = {}) {
  return () => ({
    setup() {
      const handler = ref<InstanceType<typeof Ui5NavigationPopoverHandler> | null>(null)
      const log = ref('')
      const service = createSampleNavigationService({ onNavigate: hash => log.value = `navigate: #${hash}` })
      return () => h('div', { style: 'padding: 2rem' }, [
        h(Ui5Button, { id: 'link', text: 'HT-1000', onPress: () => void handler.value?.openPopover() }),
        h('p', { 'data-testid': 'log' }, log.value),
        h(Ui5NavigationPopoverHandler, { ref: handler, control: 'link', semanticObject, fieldName: 'ProductId', context: { ProductId: 'HT-1000', Name: 'Notebook' }, navigationService: service, ...props }),
      ])
    },
  })
}
/** The handler determines the targets of the Product semantic object and shows them. */
export const Handler: Story = { render: handlerStory('Product') }
/** A semantic object with one target navigates directly (no popover). */
export const DirectNavigation: Story = { render: handlerStory('SalesOrder') }
/** A SemanticObjectController consumes the events of the handlers below it. */
export const WithSemanticObjectController: Story = {
  render: () => ({
    setup() {
      const handler = ref<InstanceType<typeof Ui5NavigationPopoverHandler> | null>(null)
      const log = ref('')
      const service = createSampleNavigationService()
      return () => h(Ui5SemanticObjectController, {
        navigationService: service,
        beforeNavigationCallback: async () => true,
        onNavigate: (event: { text: string | null }) => log.value = `navigate: ${event.text}`,
      }, () => [
        h(Ui5Button, { id: 'link', text: 'HT-1000', onPress: () => void handler.value?.openPopover() }),
        h('p', { 'data-testid': 'log' }, log.value),
        h(Ui5NavigationPopoverHandler, { ref: handler, control: 'link', semanticObject: 'Product', fieldName: 'ProductId', context: { ProductId: 'HT-1000' } }),
      ])
    },
  }),
}
