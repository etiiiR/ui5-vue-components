import type { Ui5LinkPublicApi } from '../../packages/ui5-vue/src/ui5Link'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Link from '../../packages/ui5-vue/src/Ui5Link.vue'
import { ui5LinkMetadata } from '../../packages/ui5-vue/src/ui5LinkMetadata'

describe('ui5Link', () => {
  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Styled link' } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi

    expect(api.addStyleClass('custom-link').hasStyleClass('custom-link')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('custom-link')).toBe(true)
    expect(api.toggleStyleClass('custom-link').hasStyleClass('custom-link')).toBe(false)
    expect(api.toggleStyleClass('forced-link', true).hasStyleClass('forced-link')).toBe(true)
    expect(api.removeStyleClass('forced-link').hasStyleClass('forced-link')).toBe(false)
    wrapper.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5Link, { props: { id: 'hidden-link', text: 'Details', visible: false } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-link')
    expect(wrapper.find('.sapMLnk').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMLnkText').text()).toBe('Details')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('.sapMLnk').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders SAP link classes and default anchor semantics', () => {
    const wrapper = mount(Ui5Link, { props: { id: 'details', text: 'Details', href: '/details' } })
    expect(wrapper.element.tagName).toBe('A')
    expect(wrapper.attributes('href')).toBe('/details')
    expect(wrapper.classes()).toContain('sapMLnk')
    expect(wrapper.find('.sapMLnkText').text()).toBe('Details')
  })

  it('applies OpenUI5 default link types for every non-self target and trims explicit rel values', async () => {
    const sameOriginNewWindow = mount(Ui5Link, { props: { text: 'Details', href: '/details', target: '_blank' } })
    expect(sameOriginNewWindow.attributes('rel')).toBe('noopener noreferrer')

    const namedTarget = mount(Ui5Link, { props: { text: 'Details', href: '/details', target: 'details-frame' } })
    expect(namedTarget.attributes('rel')).toBe('noopener noreferrer')

    const explicit = mount(Ui5Link, { props: { text: 'Details', href: '/details', target: '_blank', rel: ' nofollow ' } })
    expect(explicit.attributes('rel')).toBe('nofollow')

    const self = mount(Ui5Link, { props: { text: 'Details', href: '/details', target: '_self' } })
    expect(self.attributes('rel')).toBeUndefined()

    await explicit.setProps({ rel: '   ' })
    expect(explicit.attributes('rel')).toBe('noopener noreferrer')
  })

  it('uses the button role and prevents navigation for action links', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Run', href: null, accessibleRole: 'Button' } })
    await wrapper.trigger('click')
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('href')).toBeUndefined()
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('exposes the inherited TooltipBase string getter', () => {
    const wrapper = mount(Ui5Link, { props: { tooltip: '  Open details  ' } })

    expect(wrapper.vm.getTooltip_AsString()).toBe('  Open details  ')
    wrapper.vm.setTooltip(null)
    expect(wrapper.vm.getTooltip_AsString()).toBe('')
  })

  it('supports TooltipBase objects and tooltip aggregation lifecycle', async () => {
    const tooltipBase = { getText: () => 'Link help' }
    const wrapper = mount(Ui5Link, { props: { tooltip: tooltipBase } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi

    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Link help')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    expect(wrapper.attributes('title')).toBe('Link help')

    api.setAggregation('tooltip', 'Open the details')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Open the details')
    expect(api.getTooltip_Text()).toBe('Open the details')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Open the details']])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(api.destroyTooltip().getId()).toBe(api.getId())
  })

  it('supports inherited tooltip removal and rejects unknown aggregation setters', () => {
    const destroyed: string[] = []
    const tooltip = { getText: () => 'Help', destroy: () => destroyed.push('tooltip') }
    const wrapper = mount(Ui5Link, { props: { tooltip } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi

    expect(api.getAggregation('unknown')).toBeNull()
    expect(api.removeAggregation('tooltip', {})).toBeNull()
    expect(api.removeAggregation('tooltip')).toBe(tooltip)
    expect(api.getTooltip()).toBeNull()
    api.setTooltip(tooltip)
    expect(api.destroyAggregation('tooltip').getId()).toBe(api.getId())
    expect(destroyed).toEqual(['tooltip'])
    expect(() => api.setAggregation('unknown', null)).toThrow('Aggregation "unknown" does not exist in sap.m.Link')
    wrapper.unmount()
  })

  it('uses SAP tabindex rules for empty and disabled link labels', () => {
    const empty = mount(Ui5Link, { props: { text: '', href: '/empty' } })
    const disabled = mount(Ui5Link, { props: { text: 'Details', href: '/details', enabled: false } })
    const api = empty.vm as unknown as Ui5LinkPublicApi

    expect(empty.attributes('tabindex')).toBe('-1')
    expect(api._getTabindex()).toBe('-1')
    expect(disabled.attributes('tabindex')).toBe('-1')
    expect(disabled.attributes('href')).toBe('#')
  })

  it('localizes the empty indicator announcement from the active resource bundle', async () => {
    const originalLanguage = document.documentElement.lang
    const wrapper = mount(Ui5Link, { props: { text: '', emptyIndicatorMode: 'On' } })
    try {
      document.documentElement.lang = 'fr-CA'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('Valeur vide')

      document.documentElement.lang = 'zh-CN'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapUiPseudoInvisibleText').text()).toBe('空值')
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })

  it('emits modifier keys and honors preventDefault', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Open', href: '/open', onPress: (event: { preventDefault: () => void }) => event.preventDefault() } })
    const event = new MouseEvent('click', { bubbles: true, ctrlKey: true, cancelable: true })
    await wrapper.element.dispatchEvent(event)
    const emitted = wrapper.emitted('press')?.[0]?.[0] as { getParameter: (name: string) => boolean | undefined }
    expect(emitted.getParameter('ctrlKey')).toBe(true)
    expect(event.defaultPrevented).toBe(true)
  })

  it('supports disabled, subtle, emphasized, wrapping, and popup accessibility states', () => {
    const wrapper = mount(Ui5Link, {
      props: {
        enabled: false,
        subtle: true,
        emphasized: true,
        wrapping: true,
        ariaHasPopup: 'Dialog',
        ariaLabelledBy: ['heading'],
        ariaDescribedBy: ['hint'],
      },
    })
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    expect(wrapper.attributes('tabindex')).toBe('-1')
    expect(wrapper.attributes('aria-haspopup')).toBe('dialog')
    expect(wrapper.attributes('aria-labelledby')).toContain('heading')
    expect(wrapper.attributes('aria-describedby')).toBe('hint')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMLnkDsbl', 'sapMLnkSubtle', 'sapMLnkEmphasized', 'sapMLnkWrapping']))
  })

  it('exposes SAP-style getters and fluent setters', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Before', href: '/before' } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi
    const chain = api.setText('After').setHref('/after')
    await wrapper.vm.$nextTick()

    expect(api.getText()).toBe('After')
    expect(api.getHref()).toBe('/after')
    expect(api.getAccessKeysFocusTarget()).toBe(wrapper.element)
    expect(wrapper.text()).toContain('After')
    expect(wrapper.attributes('href')).toBe('/after')
    expect(chain.getMetadata()).toBe(ui5LinkMetadata)
    expect(api.isA(['sap.m.Link', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getAccessibilityInfo()).toMatchObject({ role: 'link', type: 'Link', description: 'After', enabled: true })
    expect(wrapper.emitted('update:text')).toEqual([['After']])
    expect(wrapper.emitted('update:href')).toEqual([['/after']])
  })

  it('renders SAP icon font glyphs on both sides of text, but never as icon-only links', () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Help', icon: 'sap-icon://sys-help', endIcon: 'sap-icon://slim-arrow-right' } })

    expect(wrapper.find('.sapMLnkIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(wrapper.find('.sapMLnkEndIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(wrapper.find('.sapMLnkIcon').attributes('aria-hidden')).toBe('true')

    const empty = mount(Ui5Link, { props: { text: '', icon: 'sap-icon://sys-help' } })
    expect(empty.find('.sapMLnkIcon').exists()).toBe(false)
  })

  it('supports the Label association helpers and appends itself to the accessible name', async () => {
    const wrapper = mount(Ui5Link, { props: { id: 'docs-link', text: 'Docs' } })
    const api = wrapper.vm as unknown as Ui5LinkPublicApi

    api.addAriaLabelledBy('heading').addAriaDescribedBy('hint')
    await wrapper.vm.$nextTick()

    expect(api.getAriaLabelledBy()).toEqual(['heading'])
    expect(api.getAriaDescribedBy()).toEqual(['hint'])
    expect(wrapper.attributes('aria-labelledby')).toBe('heading docs-link')
    expect(wrapper.attributes('aria-describedby')).toBe('hint')
    api.removeAriaLabelledBy('heading').removeAllAriaDescribedBy()
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()
  })

  it('fires Space activation on keyup and cancels a pressed Space with Escape', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Run', accessibleRole: 'Button' } })

    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.classes()).toContain('sapMLnkPressed')
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keydown', { key: 'Escape' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(wrapper.classes()).not.toContain('sapMLnkPressed')
  })

  it('activates button-role links on Enter', async () => {
    const wrapper = mount(Ui5Link, { props: { text: 'Run', accessibleRole: 'Button' } })
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })

    wrapper.element.dispatchEvent(enter)

    expect(enter.defaultPrevented).toBe(true)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })
})
