import type { Ui5FixFlexPublicApi } from '../../packages/ui5-vue/src/ui5FixFlex'
import type { Ui5HorizontalLayoutPublicApi } from '../../packages/ui5-vue/src/ui5HorizontalLayout'
import type { Ui5VerticalLayoutPublicApi } from '../../packages/ui5-vue/src/ui5VerticalLayout'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createCommentVNode, h } from 'vue'
import Ui5FixFlex from '../../packages/ui5-vue/src/Ui5FixFlex.vue'
import Ui5HorizontalLayout from '../../packages/ui5-vue/src/Ui5HorizontalLayout.vue'
import Ui5VerticalLayout from '../../packages/ui5-vue/src/Ui5VerticalLayout.vue'

const items = (count: number) => () => [...Array.from({ length: count }, (_, index) => h('span', { class: 'item' }, `Item ${index + 1}`)), createCommentVNode('v-if'), null]

describe('sap.ui.layout.VerticalLayout (SAPUI5 1.153 VerticalLayoutRenderer)', () => {
  it('wraps every content control in a sapUiVltCell and applies the width', async () => {
    const wrapper = mount(Ui5VerticalLayout, { props: { id: 'vl' }, slots: { default: items(3) } })
    expect(wrapper.classes()).toEqual(['sapUiVlt', 'sapuiVlt'])
    expect(wrapper.attributes('style')).toBeUndefined()
    const cells = wrapper.findAll('#vl > div')
    expect(cells.map(cell => cell.classes())).toEqual(Array.from({ length: 3 }, () => ['sapUiVltCell', 'sapuiVltCell']))
    expect(cells.map(cell => cell.get('.item').text())).toEqual(['Item 1', 'Item 2', 'Item 3'])
    const api = wrapper.vm as unknown as Ui5VerticalLayoutPublicApi
    expect(api.getMetadata().getName()).toBe('sap.ui.layout.VerticalLayout')
    expect([api.getWidth(), api.getEnabled()]).toEqual(['', true])
    api.setWidth('20rem')
    await flushPromises()
    expect(wrapper.attributes('style')).toBe('width: 20rem;')
    expect(wrapper.emitted('update:width')).toEqual([['20rem']])
  })
})

describe('sap.ui.layout.HorizontalLayout (SAPUI5 1.153 HorizontalLayoutRenderer)', () => {
  it('wraps the controls in nowrap child wrappers unless allowWrapping is set', async () => {
    const wrapper = mount(Ui5HorizontalLayout, { props: { id: 'hl' }, slots: { default: items(2) } })
    expect(wrapper.classes()).toEqual(['sapUiHLayout', 'sapUiHLayoutNoWrap'])
    expect(wrapper.findAll('#hl > div.sapUiHLayoutChildWrapper > .item')).toHaveLength(2)
    const api = wrapper.vm as unknown as Ui5HorizontalLayoutPublicApi
    expect(api.getAllowWrapping()).toBe(false)
    api.setAllowWrapping(true)
    await flushPromises()
    expect(wrapper.classes()).toEqual(['sapUiHLayout'])
    expect(wrapper.find('.sapUiHLayoutChildWrapper').exists()).toBe(false)
    expect(wrapper.findAll('#hl > .item')).toHaveLength(2)
  })
})

describe('sap.ui.layout.FixFlex (SAPUI5 1.153 FixFlexRenderer)', () => {
  it('renders the fixed and flexible parts with the ScrollEnablement styles', async () => {
    const wrapper = mount(Ui5FixFlex, { props: { id: 'ff' }, slots: { fixContent: () => h('b', 'Fixed'), flexContent: () => h('i', 'Flex') } })
    expect(wrapper.classes()).toEqual(['sapUiFixFlex', 'sapUiScrollDelegate'])
    expect(wrapper.attributes('style')).toBe('overflow: hidden;')
    expect(wrapper.findAll('#ff > div').map(part => part.attributes('id'))).toEqual(['ff-Fixed', 'ff-Flexible'])
    expect(wrapper.get('#ff-Fixed').text()).toBe('Fixed')
    expect(wrapper.get('#ff-Flexible').classes()).toEqual(['sapUiFixFlexFlexible', 'sapUiScrollDelegate'])
    expect(wrapper.get('#ff-Flexible').attributes('style')).toBe('overflow: hidden;')
    expect(wrapper.get('#ff-Flexible > #ff-FlexibleContainer.sapUiFixFlexFlexibleContainer').text()).toBe('Flex')

    const api = wrapper.vm as unknown as Ui5FixFlexPublicApi
    api.setVertical(false)
    api.setFixFirst(false)
    api.setFixContentSize('200px')
    await flushPromises()
    expect(wrapper.classes()).toContain('sapUiFixFlexRow')
    expect(wrapper.findAll('#ff > div').map(part => part.attributes('id'))).toEqual(['ff-Flexible', 'ff-Fixed'])
    expect(wrapper.get('#ff-Fixed').attributes('style')).toBe('width: 200px;')
    expect(api.getScrollDelegate().getContainerDomRef()).toBe(wrapper.get('#ff-Flexible').element)
  })

  it('switches between inner and outer scrolling around minFlexSize like FixFlex#_changeScrolling', async () => {
    let height = 300
    const client = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiFixFlex') ? height : 0
    })
    const offset = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiFixFlexFixed') ? 100 : this.tagName === 'I' ? 50 : 0
    })
    const wrapper = mount(Ui5FixFlex, { props: { id: 'ff', minFlexSize: 150 }, slots: { fixContent: () => h('b', 'Fixed'), flexContent: () => h('i', 'Flex') } })
    await flushPromises()
    // 300 - 100 = 200 > 150: the flexible part scrolls.
    expect(wrapper.classes().sort()).toEqual(['sapUiFixFlex', 'sapUiFixFlexInnerScrolling', 'sapUiScrollDelegate'])
    expect(wrapper.get('#ff-Flexible').attributes('style')).toBe('overflow: auto;')
    expect(wrapper.get('#ff-FlexibleContainer').attributes('style')).toBe('min-height: 150px;')
    // 200 - 100 = 100 <= 150: the whole control scrolls; the flexible part keeps the minimum size.
    height = 200
    await wrapper.setProps({ minFlexSize: 151 })
    await flushPromises()
    expect(wrapper.classes().sort()).toEqual(['sapUiFixFlex', 'sapUiFixFlexScrolling', 'sapUiScrollDelegate'])
    expect(wrapper.attributes('style')).toBe('overflow: hidden auto;')
    expect(wrapper.get('#ff-Flexible').attributes('style')).toBe('height: 151px; overflow: auto hidden;')
    client.mockRestore()
    offset.mockRestore()
  })
})
