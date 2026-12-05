import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ListBasePublicApi } from './ui5ListBase'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { onMounted, ref } from 'vue'
import Ui5ListBase from './Ui5ListBase.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'

const meta = {
  title: 'sap.m/ListBase',
  component: Ui5ListBase,
  args: { headerText: 'Products', items: [{ id: 'a', title: 'Notebook', description: '13 inch', unread: true }, { id: 'b', title: 'Monitor', description: '27 inch' }, { id: 'c', title: 'Keyboard' }] },
} satisfies Meta<typeof Ui5ListBase>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const StickyHeaders: Story = {
  args: {
    id: 'listbase-sticky-headers',
    headerText: 'Products',
    sticky: ['HeaderToolbar', 'InfoToolbar'],
    items: Array.from({ length: 10 }, (_, index) => ({ id: `sticky-product-${index + 1}`, title: `Product ${index + 1}`, description: 'Product details' })),
  },
  render: args => ({
    components: { Ui5ListBase },
    setup() {
      return { args }
    },
    template: `<div class="listbase-sticky-scroll-container" style="height: 180px; overflow-y: auto; width: 320px"><ui5-list-base v-bind="args"><template #headerToolbar><div class="sapMIBar sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMOTB sapMTBHeader-CTX sapMTB-Transparent-CTX" style="height: var(--sapElement_LineHeight, 2.75rem); padding: 0 1rem">Product views</div></template><template #infoToolbar><div class="sapMIBar sapMTB sapMTBInactive sapMTBNewFlex sapMTBStandard sapMOTB sapMTB-Info-CTX" style="height: var(--sapElement_LineHeight, 2.75rem); padding: 0 1rem">Filtered products</div></template></ui5-list-base></div>`,
  }),
}
export const MultiSelect: Story = { args: { mode: 'MultiSelect', multiSelectMode: 'SelectAll' } }
export const Empty: Story = { args: { items: [], noDataText: 'No products found' } }
export const KeyboardEdit: Story = {
  args: { id: 'listbase-keyboard-edit', keyboardMode: 'Edit', formsMode: true },
  render: args => ({
    components: { Ui5ListBase },
    setup() {
      return { args, items: [{ id: 'first', title: 'First' }, { id: 'last', title: 'Last' }] }
    },
    template: `<button id="keyboard-before">Before list</button><ui5-list-base v-bind="args" :items="items"><template #item="{ item }"><button :id="'control-' + item.id">{{ item.title }}</button></template></ui5-list-base><button id="keyboard-after">After list</button>`,
  }),
}
function renderGrowingScrollStory(args: Record<string, unknown>) {
  const items = Array.from({ length: 5 }, (_, index) => ({ id: `product-${index + 1}`, title: `Product ${index + 1}` }))
  const listArgs = { ...args, items: [] }
  return {
    components: { Ui5ListBase },
    setup() {
      const list = ref<Ui5ListBasePublicApi | null>(null)
      const model = new JsonModel({ items })
      onMounted(() => list.value?.setModel(model).bindItems({ path: '/items', factory: () => ({}) }))
      return { args: listArgs, list }
    },
    template: '<ui5-list-base ref="list" v-bind="args" />',
  }
}

export const GrowingScrollToLoad: Story = {
  args: {
    id: 'listbase-growing-scroll-to-load',
    growing: true,
    growingScrollToLoad: true,
    growingThreshold: 2,
  },
  render: args => renderGrowingScrollStory(args),
  decorators: [story => ({ components: { story }, template: '<div class="listbase-growing-scroll-container" style="height: 120px; overflow: auto"><story /></div>' })],
}
export const GrowingScrollToLoadUpwards: Story = {
  ...GrowingScrollToLoad,
  args: { ...GrowingScrollToLoad.args, id: 'listbase-growing-scroll-to-load-upwards', growingDirection: 'Upwards' },
}
export const SwipeActions: Story = {
  args: { id: 'listbase-swipe-actions', items: [{ id: 'swipe-row', title: 'Notebook' }] },
  render: args => ({
    components: { Ui5ListBase },
    setup() {
      const list = ref<InstanceType<typeof Ui5ListBase> | null>(null)
      onMounted(() => list.value?.setSwipeContent({ id: 'swipe-action' }))
      return { args, list }
    },
    template: `<div><ui5-list-base ref="list" v-bind="args"><template #swipeContent="{ item }"><button class="sapMBtn sapMBtnBase sapMBtnInner">Archive {{ item.title }}</button></template></ui5-list-base><button id="listbase-swipe-out" type="button" @click="list?.swipeOut()">Close swipe actions</button></div>`,
  }),
}
export const SwipeSlottedActions: Story = {
  args: { id: 'listbase-slotted-swipe-actions', items: [] },
  render: args => ({
    components: { Ui5ListBase, Ui5StandardListItem },
    setup() {
      const list = ref<InstanceType<typeof Ui5ListBase> | null>(null)
      onMounted(() => list.value?.setSwipeContent({ id: 'slotted-swipe-action' }))
      return { args, list }
    },
    template: `<div><ui5-list-base ref="list" v-bind="args"><template #itemControls><ui5-standard-list-item id="listbase-slotted-swipe-row" title="Notebook" /></template><template #swipeContent><button class="sapMBtn sapMBtnBase sapMBtnInner">Archive Notebook</button></template></ui5-list-base><button id="listbase-slotted-swipe-out" type="button" @click="list?.swipeOut()">Close swipe actions</button></div>`,
  }),
}
