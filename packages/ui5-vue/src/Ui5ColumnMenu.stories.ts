import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ColumnMenu from './Ui5ColumnMenu.vue'

const meta = {
  title: 'sap.m/Table/Column Menu',
  id: 'sap-m-table-columnmenu-menu',
  component: Ui5ColumnMenu,
} satisfies Meta<typeof Ui5ColumnMenu>
export default meta
type Story = StoryObj<typeof meta>

/** The column menu with Sort By, Group By and More Column Settings; open it from the button. */
export const Default: Story = {
  render: () => () => {
    const menu = ref<InstanceType<typeof Ui5ColumnMenu> | null>(null)
    return h('div', { style: 'height: 460px' }, [
      h(Ui5Button, { id: 'cm-open', text: 'Open menu', onPress: (event: { getSource?: () => unknown } | undefined) => menu.value?.openBy(document.getElementById('cm-open') as HTMLElement) ?? event }),
      h(Ui5ColumnMenu, {
        ref: menu,
        id: 'cm',
        quickSortItems: [{ key: 'name', label: 'Name', sortOrder: 'None' }],
        quickGroupItems: [{ key: 'name', label: 'Name' }],
        items: [{ key: 'filter', label: 'Filter', icon: 'sap-icon://filter' }],
      }),
    ])
  },
}

/** Quick resize and an item whose panel opens in the menu (header with Back and Reset, OK / Cancel footer). */
export const WithResizeAndItemPanel: Story = {
  render: () => () => {
    const menu = ref<InstanceType<typeof Ui5ColumnMenu> | null>(null)
    return h('div', { style: 'height: 460px' }, [
      h(Ui5Button, { id: 'cm2-open', text: 'Open menu', onPress: () => menu.value?.openBy(document.getElementById('cm2-open') as HTMLElement) }),
      h(Ui5ColumnMenu, { ref: menu, id: 'cm2', resizeWidth: 120, items: [{ key: 'filter', label: 'Filter', icon: 'sap-icon://filter' }] }, { 'item-filter': () => h('span', { class: 'sapMText' }, 'filter content') }),
    ])
  },
}

export const QuickTotal: Story = {
  render: () => ({
    setup() {
      const menu = ref<InstanceType<typeof Ui5ColumnMenu> | null>(null)
      const selected = ref([
        { key: 'net', label: 'Net amount', totaled: true },
        { key: 'tax', label: 'Tax amount', totaled: false },
      ])
      return () => h('div', { style: 'min-height: 24rem' }, [
        h(Ui5Button, { id: 'column-menu-totals-anchor', text: 'Column totals', onPress: () => {
          const anchor = document.getElementById('column-menu-totals-anchor')
          if (anchor)
            menu.value?.openBy(anchor)
        } }),
        h(Ui5ColumnMenu, {
          ref: menu,
          quickTotalItems: selected.value,
          onTotal: ({ key, totaled }) => selected.value = selected.value.map(item => item.key === key ? { ...item, totaled } : item),
        }),
        h('p', { role: 'status' }, `Visible totals: ${selected.value.filter(item => item.totaled).map(item => item.label).join(', ') || 'none'}.`),
      ])
    },
  }),
}
