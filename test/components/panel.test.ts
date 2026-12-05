import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5Panel from '../../packages/ui5-vue/src/Ui5Panel.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'

describe('sap.m.Panel', () => {
  it('renders the PanelRenderer structure for a static panel', () => {
    const wrapper = mount(Ui5Panel, { props: { id: 'p', headerText: 'Details', width: '20rem' }, slots: { default: () => h('p', 'Content') } })
    expect(wrapper.classes()).toEqual(['sapMPanel'])
    expect(wrapper.attributes()).toMatchObject({ 'role': 'form', 'aria-labelledby': 'p-header', 'data-sap-ui-fastnavgroup': 'true', 'style': 'width: 20rem; height: auto;' })
    const heading = wrapper.get('.sapMPanelHeadingDiv')
    expect(heading.attributes()).toMatchObject({ 'role': 'heading', 'aria-level': '2' })
    expect(heading.get('#p-header').classes()).toEqual(['sapMPanelHdr'])
    expect(wrapper.get('#p-content').classes()).toEqual(['sapMPanelContent', 'sapMPanelBGTranslucent'])
    expect(wrapper.get('#p-content').text()).toBe('Content')
  })

  it('renders the expandable header wrapper, expand icon and hides collapsed parts', () => {
    const wrapper = mount(Ui5Panel, { props: { id: 'p', expandable: true, headerText: 'More' } })
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()
    const header = wrapper.get('.sapMPanelWrappingDiv')
    expect(header.attributes()).toMatchObject({ 'role': 'button', 'tabindex': '0', 'aria-expanded': 'false', 'aria-controls': 'p-content' })
    expect(header.get('.sapUiIcon').attributes('aria-label')).toBe('Expand/Collapse')
    expect(wrapper.get('#p-content').classes()).toContain('sapMPanelExpandablePart')
    expect(wrapper.get('#p-content').attributes('style')).toContain('display: none')
  })

  it('keeps sapMPanelAnimating for panels created expanded, like the SAP constructor', () => {
    const wrapper = mount(Ui5Panel, { props: { expandable: true, expanded: true } })
    expect(wrapper.classes()).toEqual(['sapMPanel', 'sapMPanelExpandable', 'sapMPanelExpanded', 'sapMPanelAnimating'])
    expect(wrapper.get('.sapMPanelWrappingDiv').classes()).toContain('sapMPanelWrappingDivExpanded')
  })

  it('toggles from the header by tap, Enter and Space and fires expand', async () => {
    const wrapper = mount(Ui5Panel, { props: { expandable: true, headerText: 'More', expandAnimation: false }, attachTo: document.body })
    const header = wrapper.get('.sapMPanelWrappingDiv')
    await header.trigger('click')
    expect(wrapper.emitted('update:expanded')?.[0]).toEqual([true])
    expect(wrapper.emitted('expand')?.[0]?.[0]).toMatchObject({ type: 'expand', parameters: { expand: true, triggeredByInteraction: true } })
    expect(header.get('.sapUiIcon').classes()).toContain('sapMPanelExpandIconRotated')
    await flushPromises()
    expect(wrapper.classes()).toContain('sapMPanelExpanded')
    expect(wrapper.classes()).not.toContain('sapMPanelAnimating')
    expect(header.attributes('aria-expanded')).toBe('true')

    await header.trigger('keydown', { key: ' ' })
    await header.trigger('keydown', { key: 'Escape' })
    await header.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('update:expanded')).toHaveLength(1)
    await header.trigger('keydown', { key: ' ' })
    await header.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('update:expanded')?.[1]).toEqual([false])
    await header.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:expanded')?.[2]).toEqual([true])
    await wrapper.get('.sapMPanelContent').trigger('click')
    expect(wrapper.emitted('update:expanded')).toHaveLength(3)
    wrapper.unmount()
  })

  it('styles header and info toolbars and labels the panel by the toolbar title', async () => {
    const wrapper = mount(Ui5Panel, {
      props: { id: 'p', expandable: true, expandAnimation: false },
      slots: {
        headerToolbar: () => h(Ui5Toolbar, { id: 'tb' }, () => [h(Ui5Title, { id: 'tb-title', text: 'Title' })]),
        infoToolbar: () => h(Ui5Toolbar, { id: 'info' }, () => 'Info'),
      },
      attachTo: document.body,
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBe('tb-title')
    expect(wrapper.find('.sapMPanelHeadingDiv').attributes('role')).toBeUndefined()
    expect(wrapper.get('#tb').classes()).toEqual(expect.arrayContaining(['sapMPanelHeaderTB', 'sapMTB-Transparent-CTX']))
    expect(wrapper.get('#tb').classes()).not.toContain('sapMIBar-CTX')
    expect(wrapper.get('#info').classes()).toEqual(expect.arrayContaining(['sapMPanelInfoTB', 'sapMTB-Info-CTX']))
    expect(wrapper.get('#info').element.parentElement!.className).toBe('sapMPanelExpandablePart')
    const button = wrapper.get('#p-expandButton')
    expect(button.attributes()).toMatchObject({ 'aria-expanded': 'false', 'aria-controls': 'p-content', 'title': 'Expand/Collapse' })
    await wrapper.get('.sapMPanelWrappingDivTb').trigger('click')
    expect(wrapper.emitted('expand')).toBeUndefined()
    await button.trigger('click')
    expect(wrapper.emitted('expand')?.[0]?.[0]).toMatchObject({ parameters: { expand: true, triggeredByInteraction: true } })
    expect(button.classes()).toContain('sapMPanelExpandBtnRotated')
    wrapper.unmount()
  })

  it('does not fire expand for programmatic changes on a non-expandable panel', () => {
    const wrapper = mount(Ui5Panel, { props: { expanded: false } })
    const api = wrapper.vm as unknown as { setExpanded: (value: boolean) => unknown, getExpanded: () => boolean }
    api.setExpanded(true)
    expect(api.getExpanded()).toBe(true)
    expect(wrapper.emitted('expand')).toBeUndefined()
  })
})
