import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { ui5TableTitleCountKind } from '../../packages/ui5-vue/src/ui5TableTitle'
import Ui5TableTitle from '../../packages/ui5-vue/src/Ui5TableTitle.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'

describe('sap.m.table.Title', () => {
  it('shows the total count with grouping', () => {
    const w = mount(Ui5TableTitle, { props: { title: 'Products', totalCount: 1234 } })
    expect(w.classes()).toContain('sapMTableTitle')
    expect(w.get('.sapMTitle').text()).toBe('Products')
    const text = w.get('.sapMTableTitleText')
    expect(text.classes()).toContain('sapMTableTitleTotalCount')
    expect(text.text()).toBe('(1,234)')
  })
  it('shows "Selected: n of m" and the extended "Selected: n, Rows: m"', () => {
    const w = mount(Ui5TableTitle, { props: { totalCount: 1234, selectedCount: 5 } })
    expect(w.get('.sapMTableTitleText').classes()).toContain('sapMTableTitleSelectedRowCount')
    expect(w.get('.sapMTableTitleText').text()).toBe('(Selected: 5 of 1,234)')
    const extended = mount(Ui5TableTitle, { props: { totalCount: 1234, selectedCount: 5, showExtendedView: true } })
    expect(extended.get('.sapMTableTitleText').text()).toBe('(Selected: 5, Rows: 1,234)')
  })
  it('shows only the selected count when the total is unknown, and nothing for zero counts', () => {
    const selectedOnly = mount(Ui5TableTitle, { props: { selectedCount: 3 } })
    expect(selectedOnly.get('.sapMTableTitleText').classes()).toContain('sapMTableTitleSelectedCount')
    expect(selectedOnly.get('.sapMTableTitleText').text()).toBe('(Selected: 3)')
    expect(mount(Ui5TableTitle).get('.sapMTableTitleText').text()).toBe('')
    expect(ui5TableTitleCountKind(0, 0)).toBe('none')
  })
  it('hides itself and accepts a title control in the title slot', () => {
    const w = mount(Ui5TableTitle, { props: { visible: false }, slots: { title: () => h(Ui5Title, { text: 'Custom' }) } })
    expect(w.attributes('style')).toContain('display: none')
    expect(w.get('.sapMTitle').text()).toBe('Custom')
  })
})
