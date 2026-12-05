import type { Ui5QuickViewCardPublicApi } from '../../packages/ui5-vue/src/ui5QuickViewCard'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5QuickViewCard from '../../packages/ui5-vue/src/Ui5QuickViewCard.vue'

describe('sap.m.QuickViewCard', () => {
  it('renders QuickViewCardRenderer root with the appended Card aria-label and attrs', () => {
    const wrapper = mount(Ui5QuickViewCard, { props: { id: 'card', pages: [{ id: 'p1', title: 'Supplier' }], initialPage: 'p1' }, attrs: { 'class': 'custom', 'aria-label': 'Supplier' } })
    const root = wrapper.get('#card')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapMQuickViewCard', 'custom']))
    expect(root.attributes('aria-label')).toBe('Supplier Card')
    expect(root.attributes('aria-roledescription')).toBeUndefined()
    expect(mount(Ui5QuickViewCard).get('.sapMQuickViewCard').attributes('aria-label')).toBe('Card')
  })

  it('toggles sapMQuickViewCardNoScroll from showVerticalScrollBar and hides when invisible', async () => {
    const wrapper = mount(Ui5QuickViewCard, { props: { showVerticalScrollBar: false } })
    expect(wrapper.get('.sapMQuickViewCard').classes()).toContain('sapMQuickViewCardNoScroll')
    const api = wrapper.vm as unknown as Ui5QuickViewCardPublicApi
    api.setShowVerticalScrollBar(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMQuickViewCard').classes()).not.toContain('sapMQuickViewCardNoScroll')
    expect(wrapper.emitted('update:showVerticalScrollBar')).toEqual([[true]])
    await wrapper.setProps({ visible: false })
    expect(wrapper.find('.sapMQuickViewCard').exists()).toBe(false)
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
  })
})
