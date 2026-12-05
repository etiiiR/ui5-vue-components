import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5TileAttribute from '../../packages/ui5-vue/src/Ui5TileAttribute.vue'

describe('sap.m.TileAttribute', () => {
  it('renders the SAP wrapper, label, and text content configuration', () => {
    const wrapper = mount(Ui5TileAttribute, {
      props: { id: 'revenue', label: 'Revenue', contentConfig: { type: 'Text', text: '$ 125,000' } },
    })

    expect(wrapper.get('.sapMElementWrapper').classes()).toContain('sapMElementWrapper')
    expect(wrapper.get('#revenue-label').text()).toBe('Revenue')
    expect(wrapper.get('#revenue-value .sapMText').text()).toBe('$ 125,000')
    expect(wrapper.vm.getId()).toBe('revenue')
    expect(wrapper.vm.getIdForLabel()).toBe('revenue')
    expect(wrapper.vm.getDomRef()).toBe(wrapper.get('.sapMElementWrapper').element)
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.TileAttribute')
    expect(wrapper.vm.getMetadata().getDefaultAggregationName()).toBe('contentConfig')
  })

  it('matches SAP Link button semantics for configured link content', async () => {
    const wrapper = mount(Ui5TileAttribute, {
      props: { contentConfig: { type: 'Link', text: 'Details', href: '#details', accessibleRole: 'Button' } },
    })

    const link = wrapper.get('.sapMLnk')
    expect(link.attributes('href')).toBeUndefined()
    expect(link.attributes('role')).toBe('button')
    await link.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    const linkPressEvent = wrapper.emitted('press')?.[0]?.[0] as { getParameter: (name: string) => boolean | undefined, preventDefault: () => void, defaultPrevented: boolean }
    expect(linkPressEvent.getParameter('ctrlKey')).toBe(false)
    linkPressEvent.preventDefault()
    expect(linkPressEvent.defaultPrevented).toBe(true)
  })

  it('renders SAP default-role links with a safe fallback href', () => {
    const wrapper = mount(Ui5TileAttribute, {
      props: { contentConfig: { type: 'Link', text: 'Details' } },
    })

    expect(wrapper.get('.sapMLnk').attributes('href')).toBe('#')
    expect(wrapper.get('.sapMLnk').attributes('role')).toBeUndefined()
    expect(wrapper.get('.sapMLnk').attributes('tabindex')).toBe('0')
  })

  it('matches SAP Link keyboard activation for Space and button-role Enter', () => {
    const linkWrapper = mount(Ui5TileAttribute, {
      props: { contentConfig: { type: 'Link', text: 'Details', accessibleRole: 'Button' } },
    })
    const link = linkWrapper.get('.sapMLnk').element
    const spaceDown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    const spaceUp = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    link.dispatchEvent(spaceDown)
    expect(spaceDown.defaultPrevented).toBe(true)
    expect(linkWrapper.emitted('press')).toBeUndefined()
    link.dispatchEvent(spaceUp)
    expect(linkWrapper.emitted('press')).toHaveLength(1)

    const buttonWrapper = mount(Ui5TileAttribute, {
      props: { contentConfig: { type: 'Link', text: 'Run', accessibleRole: 'Button' } },
    })
    const button = buttonWrapper.get('.sapMLnk').element
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })

    expect(button.getAttribute('tabindex')).toBe('0')
    button.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(true)
    expect(buttonWrapper.emitted('press')).toHaveLength(1)
  })

  it('cancels Space activation for SAP Link Escape and Shift sequences', () => {
    const sequences: Array<Array<[string, string]>> = [
      [['keyup', ' ']],
      [['keydown', ' '], ['keydown', 'Escape'], ['keyup', ' '], ['keyup', 'Escape']],
      [['keydown', ' '], ['keydown', 'Escape'], ['keyup', 'Escape'], ['keyup', ' ']],
      [['keydown', ' '], ['keydown', 'Shift'], ['keyup', 'Shift'], ['keyup', ' ']],
      [['keydown', ' '], ['keydown', 'Escape'], ['keydown', ' '], ['keyup', ' ']],
    ]

    for (const sequence of sequences) {
      const wrapper = mount(Ui5TileAttribute, {
        props: { contentConfig: { type: 'Link', text: 'Cancel', accessibleRole: 'Button' } },
      })
      const link = wrapper.get('.sapMLnk').element

      for (const [type, key] of sequence) {
        link.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }))
      }

      expect(wrapper.emitted('press') ?? []).toHaveLength(0)
      wrapper.unmount()
    }
  })

  it('supports null labels, slots, and managed property setters', async () => {
    const wrapper = mount(Ui5TileAttribute, { props: { label: null, attributeKey: 3 }, slots: { default: '<strong>Custom</strong>' } })

    expect(wrapper.get('.sapMATCLabel').text()).toBe('')
    expect(wrapper.get('.sapMATCValue strong').text()).toBe('Custom')
    expect(wrapper.vm.getKey()).toBe(3)
    wrapper.vm.setKey(8)
    wrapper.vm.setLabel('Updated')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:attributeKey')).toEqual([[8]])
    expect(wrapper.emitted('update:label')).toEqual([['Updated']])
    expect(wrapper.vm.getLabel()).toBe('Updated')
  })

  it('matches the managed property and aggregation APIs and SAP defaults', async () => {
    const wrapper = mount(Ui5TileAttribute)
    expect(wrapper.vm.getKey()).toBe(0)
    expect(wrapper.vm.getLabel()).toBe('')
    expect(wrapper.vm.getContentConfig()).toBeNull()
    expect(wrapper.vm.getProperty('key')).toBe(0)
    expect(wrapper.vm.getProperty('label')).toBe('')

    const contentConfig = { type: 'Link' as const, text: 'Details', href: '/details' }
    wrapper.vm.setProperty('key', 4).setProperty('label', 'Information')
    wrapper.vm.setAggregation('contentConfig', contentConfig)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getAggregation('contentConfig')).toBe(contentConfig)
    expect(wrapper.get('.sapMLnk').attributes('href')).toBe('/details')
    expect(wrapper.vm.destroyAggregation('contentConfig').getContentConfig()).toBeNull()
    expect(wrapper.vm.getId()).toMatch(/^ui5-tile-attribute-/)
    expect(wrapper.vm.getIdForLabel()).toBe(wrapper.vm.getId())
    expect(() => wrapper.vm.setKey(1.5)).toThrow(TypeError)
    wrapper.unmount()
  })

  it('supports the inherited Control visible property and hidden placeholder', async () => {
    const wrapper = mount(Ui5TileAttribute, { props: { id: 'visibility-attribute' } })

    expect(wrapper.vm.getVisible()).toBe(true)
    expect(wrapper.vm.getProperty('visible')).toBe(true)
    expect(wrapper.vm.getMetadata().getProperty('visible')?.defaultValue).toBe(true)

    wrapper.vm.setProperty('visible', false)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.find('#visibility-attribute').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-visibility-attribute').attributes('data-sap-ui')).toBe('sap-ui-invisible-visibility-attribute')
    expect(wrapper.find('#sap-ui-invisible-visibility-attribute').attributes('aria-hidden')).toBe('true')
    expect(wrapper.vm.getDomRef()).toBeNull()
    expect(wrapper.vm.getVisible()).toBe(false)

    wrapper.vm.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#visibility-attribute').exists()).toBe(true)
    expect(wrapper.vm.getDomRef()).toBe(wrapper.element)
  })

  it('supports TooltipBase text and control objects through the inherited aggregation API', async () => {
    const tooltipControl = { getText: () => 'Help for this tile attribute' }
    const wrapper = mount(Ui5TileAttribute, { props: { id: 'tooltip-attribute', tooltip: tooltipControl } })

    expect(wrapper.get('.sapMElementWrapper').attributes('title')).toBe('Help for this tile attribute')
    expect(wrapper.vm.getTooltip()).toBe(tooltipControl)
    expect(wrapper.vm.getTooltip_Text()).toBe('Help for this tile attribute')
    expect(wrapper.vm.getAggregation('tooltip')).toBe(tooltipControl)

    wrapper.vm.setTooltip('Updated help')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMElementWrapper').attributes('title')).toBe('Updated help')
    expect(wrapper.vm.getTooltip_AsString()).toBe('Updated help')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Updated help']])

    wrapper.vm.destroyAggregation('tooltip')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMElementWrapper').attributes('title')).toBeUndefined()
    expect(wrapper.vm.getTooltip()).toBeNull()
  })

  it('supports inherited removeAggregation and rejects unknown aggregation setters', () => {
    const contentConfig = { type: 'Text' as const, text: 'Remove me' }
    const destroyed: string[] = []
    const tooltip = { getText: () => 'Tip', destroy: () => destroyed.push('tooltip') }
    const wrapper = mount(Ui5TileAttribute, { props: { contentConfig, tooltip } })
    const api = wrapper.vm

    expect(api.getAggregation('missing')).toBeNull()
    expect(api.removeAggregation('contentConfig', { type: 'Text', text: 'other' })).toBeNull()
    expect(api.removeAggregation('contentConfig')).toEqual(contentConfig)
    expect(api.getContentConfig()).toBeNull()
    expect(api.destroyAggregation('tooltip').getId()).toBe(api.getId())
    expect(api.getTooltip()).toBeNull()
    expect(destroyed).toEqual(['tooltip'])
    expect(() => api.setAggregation('missing', null)).toThrow('Aggregation "missing" does not exist in sap.m.TileAttribute')
    wrapper.unmount()
  })

  it('supports inherited layoutData aggregation mutation and destruction', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5TileAttribute)
    const api = wrapper.vm

    expect(api.getAggregation('layoutData')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    expect(api.getLayoutData()).toBeNull()

    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
  })

  it('supports inherited style-class methods and retains caller and API classes after hide/show', async () => {
    const wrapper = mount(Ui5TileAttribute, { props: { id: 'styled-attribute', class: 'caller-class' } })
    const api = wrapper.vm

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.get('#styled-attribute').classes()).toEqual(expect.arrayContaining(['sapMElementWrapper', 'caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-two')).toBe(false)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.get('#styled-attribute').classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })
})
