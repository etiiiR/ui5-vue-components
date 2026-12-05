import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent, h, onMounted, ref } from 'vue'
import Ui5FilterBar from './Ui5FilterBar.vue'
import Ui5FilterGroupItem from './Ui5FilterGroupItem.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5SearchField from './Ui5SearchField.vue'

const meta = {
  title: 'sap.ui.comp/FilterBar',
  component: Ui5FilterBar,
} satisfies Meta<typeof Ui5FilterBar>
export default meta
type Story = StoryObj<typeof meta>

interface Options { count?: number, groups?: boolean, hidden?: boolean, mandatory?: boolean, search?: boolean, valueHelp?: boolean }
/** The same filters as the SAPUI5 reference page: "Filter n" inputs, group G1 (or G0 / G1). */
function filterBar(props: Record<string, unknown> = {}, options: Options = {}) {
  const { count = 3 } = options
  return () => () => h('div', { style: 'width: 1000px' }, [h(Ui5FilterBar, { id: 'fb', ...props }, {
    default: () => Array.from({ length: count }, (_, index) => h(Ui5FilterGroupItem, {
      id: `fb-g${index}`,
      groupName: options.groups ? `G${index % 2}` : 'G1',
      groupTitle: options.groups ? `Group ${index % 2}` : undefined,
      name: `F${index}`,
      label: `Filter ${index + 1}`,
      visibleInFilterBar: options.hidden ? index !== 1 : true,
      mandatory: Boolean(options.mandatory) && index === 0,
    }, { default: () => h(Ui5Input, { id: `fb-f${index}`, showValueHelp: Boolean(options.valueHelp) }) })),
    ...(options.search ? { basicSearch: () => h(Ui5SearchField, { id: 'fb-search' }) } : {}),
  })])
}

/** useToolbar false: the filters in one line with the Go and Adapt Filters buttons. */
export const Basic: Story = { render: filterBar({ useToolbar: false }) }
/** The default toolbar with the header, Go, Hide Filter Bar and Filters. */
export const Toolbar: Story = { render: filterBar({ header: 'Products' }) }
/** No filter on the filter bar: the hint text. */
export const Hint: Story = { render: filterBar({}, { count: 0 }) }
/** The basic search after the toolbar separator. */
export const ToolbarSearch: Story = { render: filterBar({ header: 'Products' }, { search: true }) }
/** Basic search, a filter container width, Clear / Restore, a hidden and a mandatory filter. */
export const SearchAndButtons: Story = { render: filterBar({ useToolbar: false, filterContainerWidth: '15rem', showClearOnFB: true, showRestoreOnFB: true }, { search: true, hidden: true, mandatory: true }) }
/** The collapsed filter bar. */
export const Collapsed: Story = { render: filterBar({ header: 'P', filterBarExpanded: false }) }
/** Advanced mode with two groups (the group headers). */
export const AdvancedGroups: Story = { render: filterBar({ advancedMode: true, header: 'Adv' }, { count: 5, groups: true }) }
/** Advanced mode with one group (two columns). */
export const AdvancedSingle: Story = { render: filterBar({ advancedMode: true }, { count: 5 }) }
/** In a value help dialog: seven filters and Show All Filters. */
export const ValueHelp: Story = { render: filterBar({ advancedMode: true, isRunningInValueHelpDialog: true, useToolbar: false }, { count: 9 }) }
/** Filter fields with value help (the value help icon opens the field's value help: valueHelpRequest). */
export const WithValueHelp: Story = { render: filterBar({ useToolbar: false }, { valueHelp: true }) }

/** The Adapt Filters dialog (opened): three filters on the filter bar, "Filter 2" with a value, two more to add. */
export const AdaptFilters: Story = {
  render: () => defineComponent({
    setup() {
      const values = ref<Record<string, string>>({ F1: 'abc' })
      const bar = ref<{ showAdaptFilterDialog: () => void } | null>(null)
      onMounted(() => setTimeout(() => bar.value?.showAdaptFilterDialog(), 300))
      return () => h('div', { style: 'width: 1000px' }, [h(Ui5FilterBar, {
        id: 'fb',
        ref: bar,
        useToolbar: false,
        getFiltersWithValues: () => Object.keys(values.value).filter(name => values.value[name]),
        onClear: () => values.value = {},
        onFilterChange: (event: { deleted?: unknown, filterItem?: { name: string } }) => {
          if (event.deleted && event.filterItem)
            values.value = { ...values.value, [event.filterItem.name]: '' }
        },
      }, {
        default: () => Array.from({ length: 5 }, (_, index) => h(Ui5FilterGroupItem, {
          id: `fb-g${index}`,
          groupName: 'G1',
          groupTitle: 'Group',
          name: `F${index}`,
          label: `Filter ${index + 1}`,
          visibleInFilterBar: index < 3,
        }, { default: () => h(Ui5Input, { 'id': `fb-f${index}`, 'value': values.value[`F${index}`] ?? '', 'valueLiveUpdate': true, 'onUpdate:value': (value: string) => values.value = { ...values.value, [`F${index}`]: value } }) })),
      })])
    },
  }),
}
