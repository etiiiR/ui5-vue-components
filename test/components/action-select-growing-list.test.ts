import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5ActionSelect from '../../packages/ui5-vue/src/Ui5ActionSelect.vue'
import Ui5GrowingList from '../../packages/ui5-vue/src/Ui5GrowingList.vue'
import Ui5List from '../../packages/ui5-vue/src/Ui5List.vue'

describe('sap.m.ActionSelect', () => {
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = () => {}

  it('has the ActionSelect classes and shows the buttons in the picker after the items', async () => {
    const wrapper = mount(Ui5ActionSelect, {
      attachTo: document.body,
      props: { id: 'as', modelValue: '1', items: [{ key: '1', text: 'One' }, { key: '2', text: 'Two' }] },
      slots: { buttons: () => h('button', { id: 'as-act', class: 'sapMBtn' }, 'Act') },
    })
    const select = document.querySelector('#as')
    expect(select?.classList.contains('sapMActionSelect')).toBe(true)
    expect(select?.classList.contains('sapMSlt')).toBe(true)
    select?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()
    const picker = document.querySelector('.sapMActionSelectPicker')
    expect(picker?.classList.contains('sapMActionSelectPicker-CTX')).toBe(true)
    const button = picker?.querySelector('#as-act')
    expect(button).not.toBeNull()
    expect(picker?.querySelector('ul.sapMSelectList')?.nextElementSibling).toBe(button)
    wrapper.unmount()
  })
})

describe('sap.m.GrowingList', () => {
  it('is a List with growing on and the threshold / scrollToLoad mapping', () => {
    const wrapper = mount(Ui5GrowingList, { props: { threshold: 2, scrollToLoad: true } })
    const list = wrapper.getComponent(Ui5List)
    expect(list.props('growing')).toBe(true)
    expect(list.props('growingThreshold')).toBe(2)
    expect(list.props('growingScrollToLoad')).toBe(true)
    expect(mount(Ui5GrowingList).getComponent(Ui5List).props('growingThreshold')).toBe(20)
  })
})
