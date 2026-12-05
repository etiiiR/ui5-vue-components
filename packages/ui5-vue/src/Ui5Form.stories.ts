import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5Form from './Ui5Form.vue'
import Ui5FormContainer from './Ui5FormContainer.vue'
import Ui5FormElement from './Ui5FormElement.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5SemanticFormElement from './Ui5SemanticFormElement.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.ui.layout/Form',
  component: Ui5Form,
  render: args => ({
    setup: () => () => h(Ui5Form, args, {
      default: () => [
        h(Ui5FormContainer, { title: 'Customer', expandable: true }, () => [
          h(Ui5FormElement, { label: 'Name', labelFor: 'customer-name-inner' }, () =>
            h(Ui5Input, { id: 'customer-name', value: 'Lina Keller' })),
        ]),
        h(Ui5FormContainer, { title: 'Delivery' }, () => [
          h(Ui5FormElement, { label: 'City', labelFor: 'delivery-city-inner' }, () =>
            h(Ui5Input, { id: 'delivery-city', value: 'Zurich' })),
        ]),
      ],
    }),
  }),
} satisfies Meta<typeof Ui5Form>

export default meta
type Story = StoryObj<typeof meta>

export const ColumnLayout: Story = {
  args: { title: 'Order details', editable: true, layout: { type: 'ColumnLayout', columnsM: 2, columnsL: 3, columnsXL: 4 } },
}

export const ResponsiveGridLayout: Story = {
  args: { title: 'Order details', layout: { type: 'ResponsiveGridLayout', columnsM: 2, labelSpanL: 4, labelSpanM: 3 } },
}

export const LegacyGrid: Story = {
  args: { title: 'Legacy grid form', layout: { type: 'GridLayout' } },
}

export const LegacyResponsive: Story = {
  args: { title: 'Legacy responsive form', layout: { type: 'ResponsiveLayout' } },
}

export const SemanticFields: Story = {
  args: { title: 'Product dimensions' },
  render: args => ({
    setup() {
      const width = ref('40')
      const depth = ref('25')
      return () => h(Ui5Form, args, () => [
        h(Ui5FormContainer, { title: 'Measurements' }, () =>
          h(Ui5SemanticFormElement, { values: [width.value, depth.value], fieldLabels: ['Width', 'Depth'], delimiter: '×' }, () => [
            h(Ui5Input, { 'aria-label': 'Width', 'value': width.value, 'onUpdate:value': value => width.value = value }),
            h(Ui5Input, { 'aria-label': 'Depth', 'value': depth.value, 'onUpdate:value': value => depth.value = value }),
          ])),
      ])
    },
  }),
}

/** The same form as the SAPUI5 1.153 reference (ColumnLayout defaults): Inputs when editable, Texts in display mode. */
function addressForm(editable: boolean) {
  return () => h('div', { style: 'width: 722px' }, [h(Ui5Form, { id: 'form', title: 'Address', editable, layout: { type: 'ColumnLayout' } }, () => [
    h(Ui5FormContainer, { id: 'fc0', title: 'Person' }, () => [
      h(Ui5FormElement, { id: 'fe00', label: 'Name' }, () => [field(editable, 'f000', 'John')]),
      h(Ui5FormElement, { id: 'fe01', label: 'Street' }, () => [field(editable, 'f010', 'Main St'), field(editable, 'f011', '12')]),
    ]),
    h(Ui5FormContainer, { id: 'fc1', title: 'Contact', expandable: true }, () => [
      h(Ui5FormElement, { id: 'fe10', label: 'Email' }, () => [field(editable, 'f100', 'a@b.c')]),
    ]),
  ])])
}
function field(editable: boolean, id: string, value: string, layoutData?: object) {
  return editable ? h(Ui5Input, { id, value, layoutData }) : h(Ui5Text, { id, text: value, layoutData })
}
export const ColumnLayoutEditable: Story = { render: () => ({ setup: () => addressForm(true) }) }
export const ColumnLayoutDisplay: Story = { render: () => ({ setup: () => addressForm(false) }) }

/** ResponsiveGridLayout like the SAPUI5 1.153 reference: a titled and an untitled container in the main Grid. */
function responsiveGridForm(single: boolean) {
  return () => h('div', { style: 'width: 722px' }, [h(Ui5Form, { id: 'form', title: 'Address', editable: true, layout: { type: 'ResponsiveGridLayout' } }, () => [
    h(Ui5FormContainer, { id: 'fc0', title: 'Person' }, () => [
      h(Ui5FormElement, { id: 'fe00', label: 'Name' }, () => [field(true, 'f000', 'John')]),
      h(Ui5FormElement, { id: 'fe01', label: 'Street' }, () => [field(true, 'f010', 'Main St'), field(true, 'f011', '12')]),
    ]),
    ...(single
      ? []
      : [h(Ui5FormContainer, { id: 'fc1' }, () => [
          h(Ui5FormElement, { id: 'fe10', label: 'Email' }, () => [field(true, 'f100', 'a@b.c')]),
        ])]),
  ])])
}
export const ResponsiveGridTwoContainers: Story = { render: () => ({ setup: () => responsiveGridForm(false) }) }
export const ResponsiveGridSingleContainer: Story = { render: () => ({ setup: () => responsiveGridForm(true) }) }

/** GridLayout like the SAPUI5 1.153 reference: two half-grid containers side by side and a full-size container. */
function gridLayoutForm(editable: boolean) {
  return () => h('div', { style: 'width: 1000px' }, [h(Ui5Form, { id: 'f', title: 'Address', editable, layout: { type: 'GridLayout' } }, () => [
    h(Ui5FormContainer, { id: 'fc0', title: 'Person', layoutData: { halfGrid: true } }, () => [
      h(Ui5FormElement, { id: 'fe00', label: 'Name' }, () => [field(editable, 'f000', 'Ada')]),
      h(Ui5FormElement, { id: 'fe01', label: 'Street' }, () => [field(editable, 'f010', 'Main'), field(editable, 'f011', '5', { hCells: '2' })]),
    ]),
    h(Ui5FormContainer, { id: 'fc1', layoutData: { halfGrid: true } }, () => [
      h(Ui5FormElement, { id: 'fe10', label: 'City' }, () => [field(editable, 'f100', 'Bern')]),
    ]),
    h(Ui5FormContainer, { id: 'fc2', title: 'Notes' }, () => [
      h(Ui5FormElement, { id: 'fe20', label: 'Note' }, () => [field(editable, 'f200', 'x')]),
    ]),
  ])])
}
export const GridLayoutDisplay: Story = { render: () => ({ setup: () => gridLayoutForm(false) }) }
export const GridLayoutEditable: Story = { render: () => ({ setup: () => gridLayoutForm(true) }) }

/** GridLayout cell rules: rowspans (vCells), full-size fields (hCells "full"), an expander and singleColumn. */
function gridLayoutCells(singleColumn: boolean) {
  return () => h('div', { style: 'width: 1000px' }, [h(Ui5Form, { id: 'g', editable: true, layout: { type: 'GridLayout', singleColumn } }, () => [
    h(Ui5FormContainer, { id: 'gc0', title: 'Sizes', layoutData: { halfGrid: true } }, () => [
      h(Ui5FormElement, { id: 'ge00', label: 'Big' }, () => [field(true, 'g000', 'tall', { vCells: 2 })]),
      h(Ui5FormElement, { id: 'ge01', label: 'Next' }, () => [field(true, 'g010', 'n')]),
      h(Ui5FormElement, { id: 'ge02', label: 'Wide' }, () => [field(true, 'g020', 'w', { hCells: 'full' })]),
    ]),
    h(Ui5FormContainer, { id: 'gc1', layoutData: { halfGrid: true } }, () => [
      h(Ui5FormElement, { id: 'ge10', label: 'Pair' }, () => [field(true, 'g100', 'a'), field(true, 'g101', 'b', { hCells: '3' })]),
    ]),
    h(Ui5FormContainer, { id: 'gc2', title: 'More', expandable: true }, () => [
      h(Ui5FormElement, { id: 'ge20', label: 'Full' }, () => [field(true, 'g200', 'f', { hCells: 'full' })]),
      h(Ui5FormElement, { id: 'ge21', label: 'Tall' }, () => [field(true, 'g210', 't', { vCells: 2 })]),
      h(Ui5FormElement, { id: 'ge22', label: 'After' }, () => [field(true, 'g220', 'x')]),
    ]),
  ])])
}
export const GridLayoutCells: Story = { render: () => ({ setup: () => gridLayoutCells(false) }) }
export const GridLayoutSingleColumn: Story = { render: () => ({ setup: () => gridLayoutCells(true) }) }

/** ResponsiveLayout like the SAPUI5 1.153 reference: a titled and an untitled container in the main ResponsiveFlowLayout. */
function responsiveLayoutForm(editable: boolean, single: boolean) {
  return () => h('div', { style: 'width: 1000px' }, [h(Ui5Form, { id: 'r', title: 'Address', editable, layout: { type: 'ResponsiveLayout' } }, () => [
    h(Ui5FormContainer, { id: 'rc0', title: 'Person' }, () => [
      h(Ui5FormElement, { id: 're00', label: 'Name' }, () => [field(editable, 'r000', 'Ada')]),
      h(Ui5FormElement, { id: 're01', label: 'Street' }, () => [field(editable, 'r010', 'Main'), field(editable, 'r011', '5')]),
    ]),
    ...(single
      ? []
      : [h(Ui5FormContainer, { id: 'rc1' }, () => [
          h(Ui5FormElement, { id: 're10', label: 'City' }, () => [field(editable, 'r100', 'Bern')]),
        ])]),
  ])])
}
export const ResponsiveLayoutDisplay: Story = { render: () => ({ setup: () => responsiveLayoutForm(false, false) }) }
export const ResponsiveLayoutEditable: Story = { render: () => ({ setup: () => responsiveLayoutForm(true, false) }) }
export const ResponsiveLayoutSingleContainer: Story = { render: () => ({ setup: () => responsiveLayoutForm(true, true) }) }
