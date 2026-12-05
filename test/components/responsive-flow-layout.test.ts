import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { responsiveFlowLayoutRows, responsiveFlowLine, responsiveFlowTargetWrapping } from '../../packages/ui5-vue/src/ui5ResponsiveFlowLayout'
import Ui5ResponsiveFlowLayout from '../../packages/ui5-vue/src/Ui5ResponsiveFlowLayout.vue'

it('builds rows, line wrapping and widths like SAPUI5 1.153 updateRows / getTargetWrapping / renderContent', () => {
  const rows = responsiveFlowLayoutRows([
    { child: 'street', id: 'street', data: { weight: 3 } },
    { child: 'number', id: 'number', data: { linebreakable: false } },
    { child: 'locality', id: 'locality' },
    { child: 'country', id: 'country', data: { linebreak: true } },
  ])
  // The non-linebreakable Number stays with Street; Country starts the second row.
  expect(rows.map(row => row.cont.map(item => item.id))).toEqual([['street-cont0_0', 'locality-cont0_1'], ['country-cont1_0']])
  expect(rows[0]!.cont[0]!.breakWith.map(item => item.id)).toEqual(['number-cont0_1'])
  const wide = responsiveFlowTargetWrapping(rows[0]!, 480)
  expect(wide).toHaveLength(1)
  expect(responsiveFlowLine(wide[0]!, 480).map(cont => [cont.width, cont.minWidth, cont.multi.map(part => part.width)])).toEqual([[75, 200, [75, 25]], [25, 100, []]])
  // At 280px Street + Number (min 200px) and Locality no longer fit on one line.
  expect(responsiveFlowTargetWrapping(rows[0]!, 280).map(line => line.cont.length)).toEqual([1, 1])
})

it('renders SAPUI5 rows and containers and keeps the controls when the lines wrap', async () => {
  const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400)
  const wrapper = mount(Ui5ResponsiveFlowLayout, {
    attachTo: document.body,
    props: { id: 'rfl', ariaLabelledBy: ['address'] },
    slots: { default: () => [h('input', { id: 'street' }), h('input', { id: 'locality' })] },
  })
  try {
    for (let attempt = 0; attempt < 3; attempt++)
      await nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBe('address')
    expect(wrapper.findAll('.sapUiRFLRow').map(row => row.attributes('id'))).toEqual(['rfl-row0'])
    const container = wrapper.get('#street-cont0_0')
    expect(container.classes()).toEqual(['sapUiRFLContainer'])
    expect(container.attributes('style')).toBe('min-width: 100px; width: 50%;')
    expect(container.find('.sapUiRFLContainerContent.sapUiRFLPaddingClass > #street').exists()).toBe(true)
    const input = wrapper.get<HTMLInputElement>('#locality').element
    await wrapper.get('#locality').setValue('Zurich')

    width.mockReturnValue(190)
    window.dispatchEvent(new Event('resize'))
    for (let attempt = 0; attempt < 3; attempt++)
      await nextTick()
    expect(wrapper.findAll('.sapUiRFLRow.sapUiRFLCompleteRow').map(row => row.attributes('id'))).toEqual(['rfl-row0', 'rfl-row1'])
    expect(wrapper.get('#locality-cont0_1').classes()).toEqual(['sapUiRFLFullLength', 'sapUiRFLContainer'])
    expect(wrapper.get('#locality-cont0_1 #locality').element).toBe(input)
    expect(input.value).toBe('Zurich')

    await wrapper.setProps({ responsive: false })
    width.mockReturnValue(400)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(wrapper.findAll('.sapUiRFLRow')).toHaveLength(2)
  }
  finally {
    wrapper.unmount()
    width.mockRestore()
  }
})
