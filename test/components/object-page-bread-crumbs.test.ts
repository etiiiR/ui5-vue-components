import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5HierarchicalSelectItems } from '../../packages/ui5-vue/src/ui5HierarchicalSelect'
import Ui5HierarchicalSelect from '../../packages/ui5-vue/src/Ui5HierarchicalSelect.vue'
import Ui5Link from '../../packages/ui5-vue/src/Ui5Link.vue'
import { ui5BreadCrumbsNavigationIndex, ui5BreadCrumbsOverflowItems } from '../../packages/ui5-vue/src/ui5ObjectPageBreadCrumbs'
import Ui5ObjectPageBreadCrumbs from '../../packages/ui5-vue/src/Ui5ObjectPageBreadCrumbs.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'

function crumbs(count: number, props: Record<string, unknown> = {}, onPress?: () => void) {
  return mount(Ui5ObjectPageBreadCrumbs, {
    attachTo: document.body,
    props: { id: 'bc', ...props },
    slots: {
      default: () => Array.from({ length: count }, (_, index) => h(Ui5Link, { id: `bc-link${index}`, text: `Level ${index + 1}`, onPress })),
      currentLocation: () => h(Ui5Text, { id: 'bc-current', text: 'Laptop' }),
    },
  })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.uxap.BreadCrumbs', () => {
  it('renders the SAPUI5 1.153 trail with the hidden overflow select', () => {
    const wrapper = crumbs(2)
    const root = wrapper.get('#bc')
    expect(root.classes()).toEqual(['sapUxAPBreadCrumbs'])
    expect(root.attributes()).toMatchObject({ 'role': 'navigation', 'aria-labelledby': 'bc-label' })
    expect(document.getElementById('bc-label')?.textContent).toBe('Breadcrumb Trail')
    expect(wrapper.get('#bc-select').classes()).toContain('sapUiHidden')
    expect(wrapper.get('#bc-select .sapUxAPBreadCrumbsDots').text()).toBe('...')
    const items = wrapper.findAll('#bc-breadcrumbs > li')
    expect(items).toHaveLength(3)
    expect(items[0]!.find('a#bc-link0').exists()).toBe(true)
    expect(items[0]!.find('.sapUxAPTubeIcon').attributes('data-sap-ui-icon-content')).toBe('')
    expect(items[2]!.find('#bc-current').exists()).toBe(true)
    expect(items[2]!.find('.sapUxAPTubeIcon').exists()).toBe(false)
    wrapper.unmount()
  })

  it('hides the current location with showCurrentLocation=false', () => {
    const wrapper = crumbs(2, { showCurrentLocation: false })
    expect(wrapper.findAll('#bc-breadcrumbs > li')).toHaveLength(2)
    wrapper.unmount()
  })

  it('lists the current location first and the links in reverse order in the overflow select', () => {
    expect(ui5BreadCrumbsOverflowItems([{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], { id: 'c', text: 'C' }).map(item => item.key)).toEqual(['c', 'b', 'a'])
    const wrapper = crumbs(2)
    const select = wrapper.findComponent({ name: 'Ui5Select' })
    expect((select.props('items') as Array<{ text: string }>).map(item => item.text)).toEqual(['Laptop', 'Level 2', 'Level 1'])
    expect(select.props('autoAdjustWidth')).toBe(true)
    wrapper.unmount()
  })

  it('fires the link press when it is chosen in the overflow select', async () => {
    const onPress = vi.fn()
    const wrapper = crumbs(2, {}, onPress)
    wrapper.findComponent({ name: 'Ui5Select' }).vm.$emit('change', 'bc-link1', { key: 'bc-link1', text: 'Level 2' })
    await nextTick()
    expect(onPress).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('moves the focus like ItemNavigation without cycling, with page jumps of five', async () => {
    expect(ui5BreadCrumbsNavigationIndex('ArrowRight', 0, 3)).toBe(1)
    expect(ui5BreadCrumbsNavigationIndex('ArrowRight', 2, 3)).toBe(2)
    expect(ui5BreadCrumbsNavigationIndex('ArrowLeft', 0, 3)).toBe(0)
    expect(ui5BreadCrumbsNavigationIndex('ArrowLeft', 0, 3, true)).toBe(1)
    expect(ui5BreadCrumbsNavigationIndex('End', 0, 3)).toBe(2)
    expect(ui5BreadCrumbsNavigationIndex('PageDown', 1, 10)).toBe(6)
    expect(ui5BreadCrumbsNavigationIndex('PageDown', 6, 10)).toBe(9)
    expect(ui5BreadCrumbsNavigationIndex('PageUp', 5, 10)).toBe(0)
    expect(ui5BreadCrumbsNavigationIndex('Tab', 0, 3)).toBeUndefined()

    const wrapper = crumbs(3)
    await nextTick()
    const targets = ['#bc-link0', '#bc-link1', '#bc-link2', '#bc-current'].map(selector => wrapper.get(selector).element as HTMLElement)
    expect(targets.map(target => target.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1'])
    expect(wrapper.get('#bc-breadcrumbs').attributes('tabindex')).toBe('-1')
    targets[0]!.focus()
    await wrapper.get('#bc-link0').trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(targets[3])
    expect(targets.map(target => target.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0'])
    await wrapper.get('#bc-current').trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(targets[2])
    wrapper.unmount()
  })
})

describe('sap.uxap.HierarchicalSelect', () => {
  it('marks the picker items as first or second level', () => {
    expect(ui5HierarchicalSelectItems(['A', { key: 'b', text: 'B', secondLevel: true }, { type: 'Separator', text: '' }])).toEqual([
      { key: 'A', text: 'A', styleClass: 'sapUxAPHierarchicalSelectFirstLevel' },
      { key: 'b', text: 'B', styleClass: 'sapUxAPHierarchicalSelectSecondLevel' },
      { type: 'Separator', text: '' },
    ])
  })

  it('renders a Select with the HierarchicalSelect classes and stops the navigation keys', async () => {
    const wrapper = mount(Ui5HierarchicalSelect, { attachTo: document.body, props: { id: 'hs', upperCase: true, items: [{ key: 'a', text: 'A' }, { key: 'b', text: 'B', secondLevel: true }] } })
    const root = wrapper.get('#hs')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapUxAPHierarchicalSelect', 'sapUxAPHierarchicalSelectUpperCase', 'sapMSlt']))
    expect(root.attributes('style')).toContain('width: auto')
    const outer = vi.fn()
    document.body.addEventListener('keydown', outer)
    root.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    root.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(outer).toHaveBeenCalledTimes(1)
    document.body.removeEventListener('keydown', outer)
    wrapper.unmount()
  })
})
