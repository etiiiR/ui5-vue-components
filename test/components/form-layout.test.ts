import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Form from '../../packages/ui5-vue/src/Ui5Form.vue'
import Ui5FormContainer from '../../packages/ui5-vue/src/Ui5FormContainer.vue'
import Ui5FormElement from '../../packages/ui5-vue/src/Ui5FormElement.vue'
import { createUi5GridData } from '../../packages/ui5-vue/src/ui5GridData'
import Ui5MetadataForm from '../../packages/ui5-vue/src/Ui5MetadataForm.vue'
import Ui5SemanticFormElement from '../../packages/ui5-vue/src/Ui5SemanticFormElement.vue'

it('renders the SAPUI5 ColumnLayout DOM: container spans, label / field cells, media classes and the expander', async () => {
  const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1920)
  const wrapper = mount(Ui5Form, {
    attachTo: document.body,
    props: { id: 'acc', title: 'Account', layout: { type: 'ColumnLayout', columnsXL: 3 } },
    slots: {
      default: () => h(Ui5FormContainer, { id: 'contact', title: 'Contact', expandable: true, layoutData: { columnsXL: 2 } }, () =>
        h(Ui5FormElement, { id: 'name', label: 'Name', labelFor: 'account-name' }, () => h('input', { id: 'account-name' }))),
    },
  })
  try {
    await nextTick()
    await nextTick()
    expect(wrapper.classes()).toEqual(['sapUiForm', 'sapUiFormLblColon', 'sapUiFormM'])
    expect(wrapper.attributes()).toMatchObject({ 'role': 'region', 'aria-labelledby': 'acc--title', 'data-sap-ui-customfastnavgroup': 'true' })
    expect(wrapper.get('#acc--Layout').classes()).toEqual(['sapUiFormCL', 'sapUiFormBackgrTranslucent', 'sapUiFormCLMedia-Std-LargeDesktop', 'sapUiFormCLWideColumns'])
    expect(wrapper.get('#acc--title').element.tagName).toBe('H4')
    // One container with ColumnContainerData keeps the content div; it spans 2 of the 3 XL columns.
    expect(wrapper.get('.sapUiFormCLContent').classes()).toEqual(['sapUiFormCLContent', 'sapUiFormCLColumnsM1', 'sapUiFormCLColumnsL2', 'sapUiFormCLColumnsXL3'])
    expect(wrapper.get('#contact').classes()).toEqual(expect.arrayContaining(['sapUiFormCLContainer', 'sapUiFormCLContainerS1', 'sapUiFormCLContainerM1', 'sapUiFormCLContainerL2', 'sapUiFormCLContainerXL2', 'sapUiFormContainerTitle']))
    expect(wrapper.get('#contact--head').classes()).toEqual(['sapUiFormTitle', 'sapUiFormTitleExpandable'])
    expect(wrapper.get('#contact--Exp').attributes('title')).toBe('Collapse')
    expect(wrapper.get('#contact-content').element.tagName).toBe('DL')
    const label = wrapper.get('#name > .sapUiFormElementLbl')
    expect(label.element.tagName).toBe('DT')
    expect(label.classes()).toEqual(['sapUiFormElementLbl', 'sapUiFormCLCellsS12', 'sapUiFormCLCellsL4'])
    expect(label.get('label').attributes('for')).toBe('account-name')
    expect(wrapper.get('#account-name').element.parentElement?.className).toBe('sapUiFormCLCellsS12 sapUiFormCLCellsL8')

    width.mockReturnValue(540)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.get('#acc--Layout').classes()).toEqual(['sapUiFormCL', 'sapUiFormBackgrTranslucent', 'sapUiFormCLMedia-Std-Phone', 'sapUiFormCLSmallColumns'])

    await wrapper.get('#contact--Exp').trigger('click')
    expect(wrapper.get('#contact').classes()).toContain('sapUiFormCLContainerColl')
    expect(wrapper.get('#contact--Exp').attributes('title')).toBe('Expand')
  }
  finally {
    wrapper.unmount()
    width.mockRestore()
  }
})

it('renders metadata fields in the manual group order and retains unassigned fields', async () => {
  const wrapper = mount(Ui5MetadataForm, {
    props: {
      legend: 'Products',
      fields: ['Name', 'Code', 'Quantity'].map(key => ({ key, path: key, label: key })),
      groups: [{ key: 'identification', title: 'Identification', fields: ['Code', 'Name'] }],
    },
  })
  try {
    expect(wrapper.get('.sapUiForm').attributes('aria-labelledby')).toBe(wrapper.get('h4').attributes('id'))
    expect(wrapper.get('h5').text()).toBe('Identification')
    expect(wrapper.findAll('.sapUiFormElementLbl .sapMLabel').map(label => label.text())).toEqual(['Code', 'Name', 'Quantity'])
  }
  finally {
    wrapper.unmount()
  }
})

it('can derive fields for the exact nested row context and override their layout', async () => {
  const metadata = `<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
    <edmx:DataServices><Schema Namespace="Demo" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityType Name="Order"><NavigationProperty Name="_Items" Type="Collection(Demo.Item)" ContainsTarget="true"/></EntityType>
      <EntityType Name="Item"><Property Name="Quantity" Type="Edm.Int32"/></EntityType>
      <EntityContainer Name="Service"><EntitySet Name="Orders" EntityType="Demo.Order"/></EntityContainer>
    </Schema></edmx:DataServices>
  </edmx:Edmx>`
  const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(metadata) })
  const context = model.createContext('/Orders(1)/_Items(2)', { Quantity: 7 })
  const wrapper = mount(Ui5MetadataForm, {
    props: {
      metadata: { version: 4, model, context, path: '', properties: ['Quantity'] },
      overrides: { Quantity: { label: 'Units' } },
      fieldLayout: { Quantity: { cellsSmall: 10 } },
      display: true,
    },
  })
  try {
    await flushPromises()
    const label = wrapper.get('dt .sapMLabel')
    expect(label.text()).toBe('Units')
    expect(wrapper.get('dd .sapMText').attributes('aria-labelledby')).toBe(label.attributes('id'))
    expect(wrapper.text()).toContain('7')
    // ColumnElementData cellsSmall 10 of the field (display mode: <dd> cells).
    expect(wrapper.get('dd').classes()).toEqual(['sapUiFormCLCellsS10', 'sapUiFormCLCellsL8'])
    expect(wrapper.find('input').exists()).toBe(false)
  }
  finally {
    wrapper.unmount()
  }
})

it('renders the SAPUI5 ResponsiveGridLayout DOM: container Grid, label and field GridData and the main Grid', async () => {
  const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(850)
  const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(850)
  const wrapper = mount(Ui5Form, {
    attachTo: document.body,
    props: { id: 'f', layout: { type: 'ResponsiveGridLayout', breakpointL: 800, labelSpanM: 3, labelSpanL: 5 } },
    slots: {
      default: () => h(Ui5FormContainer, { id: 'address' }, () => [
        h(Ui5FormElement, { id: 'street-element', label: 'Street', labelFor: 'street', labelLayoutData: { spanM: 4 } }, () => [
          h('input', { id: 'street', layoutData: createUi5GridData({ spanL: 6, visibleM: false }) }),
          h('input', { 'id': 'number', 'aria-label': 'House number' }),
        ]),
      ]),
    },
  })
  try {
    await nextTick()
    await nextTick()
    expect(wrapper.get('#f--Layout').classes()).toEqual(['sapUiFormResGrid', 'sapUiFormBackgrTranslucent'])
    // A single untitled container is its Grid; 850px is Desktop for the layout breakpoints (M 600, L 800, XL 1440).
    const grid = wrapper.get('#address--Grid')
    expect(grid.classes()).toEqual(['sapUiRespGrid', 'sapUiRespGridMedia-Std-Desktop', 'sapUiRespGridHSpace0', 'sapUiRespGridVSpace0', 'sapUiFormResGridCont', 'sapUiRespGridOverflowHidden'])
    // The label keeps its own GridData (M4) plus the label style; the fields get theirs or the computed share.
    expect(wrapper.get('#address--Grid-wrapperfor-street-element-label').classes()).toEqual(expect.arrayContaining(['sapUiRespGridSpanM4', 'sapUiFormElementLbl']))
    expect(wrapper.get('#address--Grid-wrapperfor-street-element-label label').attributes('for')).toBe('street')
    expect(wrapper.get('#address--Grid-wrapperfor-street').classes()).toEqual(expect.arrayContaining(['sapUiRespGridSpanL6', 'sapUiRespGridHiddenM']))
    expect(wrapper.get('#address--Grid-wrapperfor-number').classes()).toEqual(['sapUiRespGridSpanXL3', 'sapUiRespGridSpanL3', 'sapUiRespGridSpanM8', 'sapUiRespGridSpanS12'])
    expect(wrapper.get('#street').attributes('layoutdata')).toBeUndefined()

    // Without singleContainerFullSize the container becomes an item of the main Grid with the computed line breaks.
    await wrapper.setProps({ layout: { type: 'ResponsiveGridLayout', breakpointL: 900, singleContainerFullSize: false, columnsM: 2 } })
    await nextTick()
    expect(wrapper.get('#f--Grid').classes()).toEqual(expect.arrayContaining(['sapUiRespGrid', 'sapUiFormResGridMain', 'sapUiRespGridOverflowHidden']))
    expect(wrapper.get('#f--Grid-wrapperfor-address--Grid').classes()).toEqual(expect.arrayContaining(['sapUiRespGridBreakL', 'sapUiRespGridBreakM', 'sapUiRespGridSpanL6', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12', 'sapUiFormResGridFirstRowL', 'sapUiFormResGridLastRowM']))
  }
  finally {
    wrapper.unmount()
    width.mockRestore()
    client.mockRestore()
  }
})

it('renders the SAPUI5 GridLayout table: half-grid containers, a full-size label row and a rowspan field', async () => {
  const wrapper = mount(Ui5Form, {
    props: { id: 'f', layout: { type: 'GridLayout' } },
    slots: {
      default: () => [
        h(Ui5FormContainer, { id: 'short', layoutData: { halfGrid: true } }, () =>
          h(Ui5FormElement, { id: 'notes-element', label: 'Notes', labelFor: 'notes' }, () =>
            h('textarea', { id: 'notes', layoutData: { hCells: 'full', vCells: 2 } }))),
        h(Ui5FormContainer, { id: 'wide' }),
      ],
    },
  })
  try {
    const table = wrapper.get('table#f--Layout.sapUiGrid.sapUiFormBackgrTranslucent')
    expect(table.attributes('role')).toBe('presentation')
    // A half-grid container adds the separator column between the two halves of 8 columns.
    expect(table.findAll('col').map(col => [col.attributes('span'), col.classes()])).toEqual([['8', []], ['1', ['sapUiGridSpace']], ['8', []]])
    const rows = table.findAll('tbody > tr')
    // GridLayoutRenderer#renderElement: a full-size field puts its label in a row of its own, then spans the next rows.
    expect(rows).toHaveLength(3)
    expect(rows[0]!.classes()).toEqual(['sapUiGridConteinerFirstRow'])
    const label = rows[0]!.get('td.sapUiFormElementLbl.sapUiGridLabelFull')
    expect(label.attributes('colspan')).toBe('8')
    expect(label.get('label').attributes('for')).toBe('notes')
    const field = rows[1]!.get('td:has(> textarea)')
    expect([field.attributes('colspan'), field.attributes('rowspan')]).toEqual(['8', '2'])
    expect(wrapper.get('#notes').attributes('layoutdata')).toBeUndefined()

    await wrapper.setProps({ layout: { type: 'GridLayout', singleColumn: true } })
    expect(wrapper.findAll('col').map(col => col.attributes('span'))).toEqual(['8'])
    // In a single column the container is full size: the field has no rowspan.
    expect(wrapper.get('td:has(> textarea)').attributes()).toMatchObject({ colspan: '8' })
    expect(wrapper.get('td:has(> textarea)').attributes('rowspan')).toBeUndefined()
  }
  finally {
    wrapper.unmount()
  }
})

it('renders the SAPUI5 ResponsiveLayout: container panel, container and element ResponsiveFlowLayouts', async () => {
  const wrapper = mount(Ui5Form, {
    props: { id: 'f', layout: { type: 'ResponsiveLayout' } },
    slots: {
      default: () => h(Ui5FormContainer, { id: 'ship', title: 'Shipping' }, () =>
        h(Ui5FormElement, { id: 'addr', label: 'Address', labelFor: 'shipping', labelLayoutData: { weight: 2 } }, () =>
          h('input', { id: 'shipping', layoutData: { weight: 3 } }))),
    },
  })
  try {
    for (let attempt = 0; attempt < 3; attempt++)
      await nextTick()
    expect(wrapper.get('#f--Layout').classes()).toEqual(['sapUiFormResLayout', 'sapUiFormBackgrTranslucent'])
    // A single titled container is rendered as its panel (no main ResponsiveFlowLayout).
    const panel = wrapper.get('#f--Layout > #ship--Panel')
    expect(panel.classes()).toEqual(['sapUiRLContainer', 'sapUiFormContainerTitle'])
    expect(panel.attributes()).toMatchObject({ 'role': 'form', 'aria-labelledby': 'ship--title' })
    expect(panel.get('.sapUiRLContainerCont > #ship--RFLayout').classes()).toEqual(['sapUiRFL'])
    expect(wrapper.get('#addr--RFLayout').classes()).toEqual(['sapUiRFL', 'sapUiRLElement', 'sapUiRLElementWithLabel'])
    // Label and field share the line by weight (2 : 3); the label content gets sapUiFormElementLbl.
    expect(wrapper.get('#addr-label-cont0_0').attributes('style')).toBe('min-width: 100px; width: 40%;')
    expect(wrapper.get('#addr-label-cont0_0 > .sapUiRFLContainerContent').classes()).toEqual(['sapUiRFLContainerContent', 'sapUiRFLPaddingClass', 'sapUiFormElementLbl'])
    expect(wrapper.get('#shipping-cont0_1').attributes('style')).toBe('min-width: 100px; width: 60%;')
    expect(wrapper.get('#addr-label-cont0_0 label').attributes('for')).toBe('shipping')
    expect(wrapper.get('#shipping-cont0_1 #shipping').attributes('layout-data')).toBeUndefined()
  }
  finally {
    wrapper.unmount()
  }
})

it('condenses semantic fields in display mode and separates the editors in edit mode', async () => {
  const wrapper = mount(Ui5Form, {
    slots: {
      default: () => h(Ui5FormContainer, {}, () =>
        h(Ui5SemanticFormElement, { values: [12, 'EUR'], fieldLabels: ['Amount', 'Currency'], delimiter: '·' }, () => [
          h('input', { 'aria-label': 'Amount', 'value': '12' }),
          h('input', { 'aria-label': 'Currency', 'value': 'EUR' }),
        ])),
    },
  })
  try {
    expect(wrapper.get('.sapUiFormCLElement').text()).toContain('12 · EUR')
    expect(wrapper.get('.sapMLabel bdi').text()).toBe('Amount · Currency')
    expect(wrapper.find('input').exists()).toBe(false)
    await wrapper.setProps({ editable: true })
    expect(wrapper.findAll('input')).toHaveLength(2)
    expect(wrapper.get('[aria-hidden="true"]').text()).toBe('·')
  }
  finally {
    wrapper.unmount()
  }
})
