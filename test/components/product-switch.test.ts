import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5ProductSwitchColumns, ui5ProductSwitchLayoutFor } from '../../packages/ui5-vue/src/ui5ProductSwitch'
import Ui5ProductSwitch from '../../packages/ui5-vue/src/Ui5ProductSwitch.vue'

const items = [1, 2, 3].map(i => ({ id: `i${i}`, title: `P${i}`, subTitle: i === 1 ? 'Sub' : null, src: 'sap-icon://home' }))

describe('sap.f.ProductSwitch', () => {
  it('renders the SAPUI5 menu / grid container / item markup', () => {
    window.innerWidth = 800
    const w = mount(Ui5ProductSwitch, { props: { items } })
    expect(w.attributes()).toMatchObject({ 'role': 'menu', 'aria-label': 'Products' })
    expect(w.find('.sapFGridContainer').classes()).toEqual(expect.arrayContaining(['sapFGridContainerLayoutM', 'sapFProductSwitch-Popover-CTX']))
    expect(w.get('.sapFGridContainerListUl').attributes('style')).toContain('repeat(3, 11.25rem)')
    const first = w.findAll('.sapFPSItemContainer')[0]!
    expect(first.attributes()).toMatchObject({ 'role': 'menuitemradio', 'aria-setsize': '3', 'aria-posinset': '1', 'aria-checked': 'false' })
    expect(first.find('.sapFPSItemSubTitle').text()).toBe('Sub')
  })
  it('selects on press and fires change', async () => {
    const w = mount(Ui5ProductSwitch, { props: { items } })
    await w.findAll('.sapFPSItemContainer')[1]!.trigger('click')
    expect(w.emitted('change')?.[0]?.[0]).toMatchObject({ itemPressed: { id: 'i2' } })
    expect(w.findAll('.sapFPSItemContainer')[1]!.attributes('aria-checked')).toBe('true')
    expect(w.findAll('.sapFPSItemContainer')[1]!.classes()).toContain('sapFPSItemSelected')
  })
  it('selects with Enter', async () => {
    const w = mount(Ui5ProductSwitch, { props: { items } })
    await w.findAll('.sapFPSItemContainer')[0]!.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('change')).toHaveLength(1)
  })
  it('uses the GridContainer breakpoints and column rule', () => {
    expect(ui5ProductSwitchLayoutFor(599)).toBe('layoutS')
    expect(ui5ProductSwitchLayoutFor(600)).toBe('layoutM')
    expect(ui5ProductSwitchColumns(6, 'layoutM')).toBe(3)
    expect(ui5ProductSwitchColumns(7, 'layoutM')).toBe(3)
    expect(ui5ProductSwitchColumns(7, 'layoutL')).toBe(4)
    expect(ui5ProductSwitchColumns(7, 'layoutS')).toBe(1)
  })
})
