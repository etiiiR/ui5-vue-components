import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Ui5BadgeCustomData } from '../../packages/ui5-vue/src/ui5BadgeCustomData'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'

describe('sap.m.Button', () => {
  it('preserves an imperative override until the corresponding prop changes', async () => {
    const wrapper = mount(Ui5Button, { props: { text: 'Save' } })
    try {
      wrapper.vm.setText('Confirm')
      await nextTick()
      expect(wrapper.get('.sapMBtnContent').text()).toBe('Confirm')
      await wrapper.setProps({ enabled: false })
      expect(wrapper.get('.sapMBtnContent').text()).toBe('Confirm')
      expect(wrapper.element.disabled).toBe(true)
      await wrapper.setProps({ text: 'Apply' })
      expect(wrapper.get('.sapMBtnContent').text()).toBe('Apply')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders text and the default SAP button structure', () => {
    const wrapper = mount(Ui5Button, { props: { text: 'Save' } })

    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMBtnBase', 'sapMBtn']))
    expect(wrapper.get('.sapMBtnInner').classes()).toEqual(expect.arrayContaining(['sapMBtnInner', 'sapMBtnDefault', 'sapMBtnHoverable', 'sapMFocusable', 'sapMBtnText']))
    expect(wrapper.get('.sapMBtnContent').text()).toBe('Save')
    expect(wrapper.get('.sapMBtnContent > bdi').text()).toBe('Save')
    expect(wrapper.attributes('type')).toBe('button')
  })

  it('renders supported semantic types and disabled state', () => {
    const accept = mount(Ui5Button, { props: { text: 'Accept', type: 'Accept' } })
    const disabled = mount(Ui5Button, { props: { text: 'Save', enabled: false } })

    expect(accept.classes()).toContain('sapMBtnInverted')
    expect(accept.get('.sapMBtnInner').classes()).toContain('sapMBtnAccept')
    expect(disabled.element).toHaveProperty('disabled', true)
    expect(disabled.classes()).toContain('sapMBtnDisabled')
    expect(disabled.get('.sapMBtnInner').classes()).not.toContain('sapMFocusable')
  })

  it('renders the built-in navigation icon for Back and Up types', () => {
    for (const type of ['Back', 'Up'] as const) {
      const wrapper = mount(Ui5Button, { props: { text: type, type } })
      const icon = wrapper.get('.sapMBtnInner > .sapUiIcon')

      expect(icon.attributes('data-sap-ui-icon-content')).toBeDefined()
      expect(icon.classes()).toContain('sapMBtnIconLeft')
      expect(wrapper.get('.sapMBtnInner').classes()).toContain(`sapMBtn${type}`)
    }
  })

  it('renders SAP icon-font and image icons in the requested order', () => {
    const iconFirst = mount(Ui5Button, { props: { icon: 'sap-icon://save', text: 'Save' } })
    const iconLast = mount(Ui5Button, { props: { icon: '/save.png', text: 'Save', iconFirst: false } })

    expect(iconFirst.get('.sapMBtnInner').classes()).toContain('sapMBtnIconFirst')
    expect(iconFirst.get('.sapUiIcon').attributes('data-sap-ui-icon-content')).toBeDefined()
    expect(iconFirst.get('.sapMBtnInner').element.firstElementChild?.classList.contains('sapUiIcon')).toBe(true)
    expect(iconLast.get('.sapMBtnInner').classes()).toContain('sapMBtnIconLast')
    expect(iconLast.get('.sapMBtnInner img').attributes('src')).toBe('/save.png')
    expect(iconLast.get('.sapMBtnContent').element.compareDocumentPosition(iconLast.get('img').element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('maps width, direction, tooltip and accessibility props to the DOM', () => {
    const wrapper = mount(Ui5Button, {
      props: {
        id: 'approve',
        text: 'Übernehmen',
        width: '12rem',
        tooltip: 'Apply changes',
        textDirection: 'RTL',
        accessibleRole: 'Link',
        ariaHasPopup: 'Menu',
        ariaLabelledBy: ['page-title'],
        ariaDescribedBy: ['help-text'],
      },
    })

    expect(wrapper.attributes('id')).toBe('approve')
    expect(wrapper.attributes('title')).toBe('Apply changes')
    expect(wrapper.get('.sapMBtnContent').attributes('dir')).toBe('rtl')
    expect(wrapper.attributes('role')).toBe('link')
    expect(wrapper.attributes('aria-haspopup')).toBe('menu')
    expect(wrapper.attributes('aria-labelledby')).toBe('page-title approve-content')
    // ButtonRenderer: the native tooltip is also the "-tooltip" description (ButtonAccessibilityType.Described).
    expect(wrapper.attributes('aria-describedby')).toBe('help-text approve-tooltip')
    expect((wrapper.element as HTMLElement).style.width).toBe('12rem')
  })

  it('exposes the SAP tooltip aggregation APIs for string tooltips', async () => {
    const wrapper = mount(Ui5Button)
    const api = wrapper.vm as unknown as {
      getTooltip: () => string | null
      setTooltip: (value: string | null) => unknown
      getTooltip_AsString: () => string | undefined
      getTooltip_Text: () => string | null | undefined
    }

    expect(api.getTooltip()).toBeNull()
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBeNull()
    expect(api.setTooltip('Apply changes')).toHaveProperty('getTooltip')
    await wrapper.vm.$nextTick()

    expect(api.getTooltip()).toBe('Apply changes')
    expect(api.getTooltip_AsString()).toBe('Apply changes')
    expect(api.getTooltip_Text()).toBe('Apply changes')
    expect(wrapper.attributes('title')).toBe('Apply changes')
  })

  it('exposes TooltipBase-like tooltip objects and destroys them through the aggregation API', async () => {
    const destroy = vi.fn()
    const tooltip = { getText: () => 'Help text', destroy }
    const wrapper = mount(Ui5Button)
    const api = wrapper.vm as unknown as {
      getTooltip: () => unknown
      setTooltip: (value: unknown) => unknown
      getTooltip_AsString: () => string | undefined
      getTooltip_Text: () => string | null | undefined
      destroyTooltip: () => unknown
    }

    api.setTooltip(tooltip)
    await wrapper.vm.$nextTick()

    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Help text')
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(api.destroyTooltip()).toHaveProperty('getTooltip')
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
  })

  it('fires press on click and exposes attach, detach and fire methods', async () => {
    const wrapper = mount(Ui5Button, { props: { text: 'Run' } })
    const listener = vi.fn()
    const api = wrapper.vm as unknown as {
      attachPress: (handler: (event: unknown) => void) => unknown
      detachPress: (handler: (event: unknown) => void) => unknown
      firePress: () => unknown
      getId: () => string
    }
    api.attachPress(listener)

    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(listener).toHaveBeenCalledTimes(1)
    expect((listener.mock.calls[0]?.[0] as { getSource: () => { getId: () => string } }).getSource().getId()).toBe(api.getId())

    api.detachPress(listener)
    api.firePress()
    expect(wrapper.emitted('press')).toHaveLength(2)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('does not emit press when disabled', async () => {
    const wrapper = mount(Ui5Button, { props: { enabled: false } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('fires the deprecated tap event only for pointer-generated clicks', async () => {
    const wrapper = mount(Ui5Button)
    wrapper.element.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }))
    expect(wrapper.emitted('tap')).toBeUndefined()
    wrapper.element.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }))
    expect(wrapper.emitted('tap')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(2)
  })

  it('exposes metadata inherited from Control and Button', () => {
    const wrapper = mount(Ui5Button)
    const api = wrapper.vm as unknown as {
      getMetadata: () => { getName: () => string, getParent: () => { getName: () => string }, getAllProperties: () => Record<string, { defaultValue?: unknown }> }
      isA: (name: string | string[]) => boolean
    }
    const metadata = api.getMetadata()

    expect(metadata.getName()).toBe('sap.m.Button')
    expect(metadata.getParent().getName()).toBe('sap.ui.core.Control')
    expect(metadata.getAllProperties().text?.defaultValue).toBe('')
    expect(metadata.getAllProperties().busy?.defaultValue).toBe(false)
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.isA(['sap.m.Button', 'sap.m.Select'])).toBe(true)
  })

  it('supports SAP-style property getters and chainable setters', async () => {
    const wrapper = mount(Ui5Button, { props: { icon: 'sap-icon://save' } })
    const api = wrapper.vm as unknown as {
      getText: () => string
      setText: (value: string) => unknown
      getType: () => string
      setType: (value: 'Transparent') => unknown
      getIconFirst: () => boolean
      setIconFirst: (value: boolean) => unknown
    }

    expect(api.getText()).toBe('')
    expect(api.getType()).toBe('Default')
    expect(api.setText('Submit')).toHaveProperty('getText')
    expect(api.setType('Transparent')).toHaveProperty('getType')
    expect(api.setIconFirst(false)).toHaveProperty('getIconFirst')
    await wrapper.vm.$nextTick()
    expect(api.getText()).toBe('Submit')
    expect(wrapper.classes()).toContain('sapMBtn')
    expect(wrapper.get('.sapMBtnInner').classes()).toContain('sapMBtnTransparent')
    expect(wrapper.get('.sapMBtnInner').classes()).toContain('sapMBtnIconLast')
  })

  it('exposes generated getters and setters for every public Button and Control property', () => {
    const wrapper = mount(Ui5Button)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const propertyNames = api.getMetadata as () => { getAllProperties: () => Record<string, unknown> }

    for (const name of Object.keys(propertyNames().getAllProperties())) {
      const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
      expect(api[`get${suffix}`], `get${suffix}`).toEqual(expect.any(Function))
      expect(api[`set${suffix}`], `set${suffix}`).toEqual(expect.any(Function))
    }
  })

  it('updates the Vue model for generated Button property setters', () => {
    const wrapper = mount(Ui5Button)
    const api = wrapper.vm as unknown as {
      setTextDirection: (value: 'RTL') => unknown
      setBusy: (value: boolean) => unknown
      setFieldGroupIds: (value: string[]) => unknown
    }

    api.setTextDirection('RTL')
    api.setBusy(true)
    api.setFieldGroupIds(['toolbar-actions'])

    expect(wrapper.emitted('update:textDirection')).toEqual([['RTL']])
    expect(wrapper.emitted('update:busy')).toEqual([[true]])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['toolbar-actions']]])
  })

  it('matches SAP hidden access-key properties and text-derived access key rendering', async () => {
    const wrapper = mount(Ui5Button, { props: { id: 'access-key-button', text: 'Submit' } })
    const api = wrapper.vm as unknown as {
      getProperty: (name: 'accesskey') => string
      setProperty: (name: 'accesskey' | 'highlightAccKeysRef', value: string | boolean) => unknown
      setText: (value: string) => unknown
    }
    const button = () => wrapper.get('button')
    const content = () => wrapper.get('.sapMBtnContent')

    expect(button().attributes('data-ui5-accesskey')).toBe('s')
    expect(api.getProperty('accesskey')).toBe('s')
    await wrapper.setProps({ highlightAccKeysRef: true })
    expect(content().classes()).toContain('sapUiAccKeysHighlighDom')
    await wrapper.setProps({ highlightAccKeysRef: false })
    api.setProperty('highlightAccKeysRef', true)
    await wrapper.vm.$nextTick()
    expect(content().classes()).toContain('sapUiAccKeysHighlighDom')
    expect(wrapper.emitted('update:highlightAccKeysRef')).toEqual([[true]])

    api.setText('Approve')
    await wrapper.vm.$nextTick()
    expect(content().text()).toBe('Approve')
    expect(button().attributes('data-ui5-accesskey')).toBe('a')
    expect(api.getProperty('accesskey')).toBe('a')
    api.setProperty('accesskey', 'x')
    await wrapper.vm.$nextTick()
    expect(button().attributes('data-ui5-accesskey')).toBe('a')
    expect(wrapper.emitted('update:accesskey')).toBeUndefined()

    api.setText('')
    await wrapper.vm.$nextTick()
    expect(button().attributes('data-ui5-accesskey')).toBe('a')
    api.setProperty('accesskey', 'x')
    await wrapper.vm.$nextTick()
    expect(button().attributes('data-ui5-accesskey')).toBe('x')
    expect(wrapper.emitted('update:accesskey')).toEqual([['x']])
    wrapper.unmount()
  })

  it('validates inherited Control field groups on focus leave and Enter', async () => {
    const wrapper = mount(Ui5Button, { attachTo: document.body, props: { fieldGroupIds: ['shared', 'button'] } })
    const api = wrapper.vm as unknown as {
      checkFieldGroupIds: (ids?: string | string[]) => boolean
      triggerValidateFieldGroup: (ids: string[]) => unknown
      attachValidateFieldGroup: (handler: (event: { parameters: { fieldGroupIds: readonly string[] } }) => void) => unknown
    }
    const received: string[][] = []
    api.attachValidateFieldGroup(event => received.push([...event.parameters.fieldGroupIds]))

    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('shared,button')).toBe(true)
    expect(api.checkFieldGroupIds(['shared', 'missing'])).toBe(false)

    const sameGroupControl = document.createElement('input')
    sameGroupControl.dataset.ui5FieldGroupIds = 'shared,button,other'
    wrapper.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: sameGroupControl }))
    expect(wrapper.emitted('validateFieldGroup')).toBeUndefined()

    const outsideControl = document.createElement('input')
    outsideControl.dataset.ui5FieldGroupIds = 'shared'
    wrapper.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outsideControl }))
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[['button']]])

    wrapper.get('button').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    api.triggerValidateFieldGroup(['shared'])
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[['button']], [['shared', 'button']], [['shared']]])
    expect(received).toEqual([['button'], ['shared', 'button'], ['shared']])
    wrapper.unmount()
  })

  it('renders BadgeCustomData with SAP root and indicator classes', () => {
    const badge = new Ui5BadgeCustomData({ value: 7, animation: 'Update' })
    const wrapper = mount(Ui5Button, { props: { id: 'alerts', text: 'Alerts', customData: [badge] } })
    const indicator = wrapper.get('.sapMBadgeIndicator')

    expect(wrapper.get('.sapMBtnInner').classes()).toEqual(expect.arrayContaining(['sapMBadge', 'sapMBadgeTopRight', 'sapMBadgeAnimationTypeUpdate']))
    expect(wrapper.classes()).not.toContain('sapMBadge')
    expect(indicator.attributes('data-badge')).toBe('7')
    expect(indicator.classes()).toContain('sapMBadgeDefault')
    expect(indicator.classes()).toContain('sapMBadgeAnimationAdd')
    expect(indicator.element.tagName).toBe('DIV')
    expect(indicator.attributes('id')).toBe('alerts-sapMBadge')
    // ButtonRenderer#getBadgeTextId: the static "-badge" InvisibleText describes the badge (SAPUI5 1.153: "7 items").
    expect(wrapper.attributes('aria-describedby')).toBe('alerts-badge')
    expect(document.getElementById('alerts-badge')?.textContent).toBe('7 items')
    expect(badge.getParent()).toBeDefined()
  })

  it('updates, hides and restores the badge through BadgeCustomData setters', async () => {
    const badge = new Ui5BadgeCustomData({ value: 3 })
    const wrapper = mount(Ui5Button, { props: { id: 'reappearing', customData: [badge] } })

    badge.setValue(12)
    await wrapper.vm.$nextTick()
    const updatedBadge = wrapper.get('.sapMBadgeIndicator')
    expect(updatedBadge.attributes('data-badge')).toBe('12')
    expect(updatedBadge.classes()).toEqual(expect.arrayContaining(['sapMBadgeAnimationAdd', 'sapMBadgeAnimationUpdate']))

    badge.setValue(0)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMBadgeIndicator').exists()).toBe(false)
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()

    badge.setValue(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMBadgeIndicator').attributes('data-badge')).toBe('1')
    expect(wrapper.attributes('aria-describedby')).toBe('reappearing-badge')
    expect(document.getElementById('reappearing-badge')?.textContent).toBe('1 item')
  })

  it('applies SAP badge value limits and visibility thresholds', async () => {
    const badge = new Ui5BadgeCustomData({ value: 10000 })
    const wrapper = mount(Ui5Button, { props: { id: 'count', customData: [badge] } })
    const api = wrapper.vm as unknown as {
      setBadgeMaxValue: (value: number) => unknown
      setBadgeMinValue: (value: number) => unknown
    }

    expect(wrapper.get('.sapMBadgeIndicator').attributes('data-badge')).toBe('999+')
    api.setBadgeMaxValue(9)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMBadgeIndicator').attributes('data-badge')).toBe('9+')

    badge.setValue(2)
    api.setBadgeMinValue(5)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMBadgeIndicator').exists()).toBe(false)
    badge.setValue(5)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMBadgeIndicator').attributes('data-badge')).toBe('5')
  })

  it('replaces the unique badge aggregation and removes its parent link', async () => {
    const first = new Ui5BadgeCustomData({ value: 2 })
    const second = new Ui5BadgeCustomData({ value: 4 })
    const wrapper = mount(Ui5Button, { props: { customData: [first] } })
    const api = wrapper.vm as unknown as {
      addCustomData: (value: Ui5BadgeCustomData) => unknown
      getCustomData: () => unknown[]
      getBadgeCustomData: () => Ui5BadgeCustomData | undefined
      removeBadgeCustomData: () => unknown
    }

    api.addCustomData(second)
    await wrapper.vm.$nextTick()
    expect(api.getCustomData()).toEqual([second])
    expect(api.getBadgeCustomData()).toBe(second)
    expect(first.getParent()).toBeNull()
    expect(wrapper.get('.sapMBadgeIndicator').attributes('data-badge')).toBe('4')

    api.removeBadgeCustomData()
    await wrapper.vm.$nextTick()
    expect(api.getBadgeCustomData()).toBeUndefined()
    expect(second.getParent()).toBeNull()
    expect(wrapper.find('.sapMBadgeIndicator').exists()).toBe(false)
  })
})

describe('sap.m.Button icon texts', () => {
  it('takes the semantic icon text (else the icon name) as tooltip and label of an icon-only button', () => {
    const title = (props: Record<string, unknown>) => mount(Ui5Button, { props: { id: 'b', ...props } })
    const overflow = title({ icon: 'sap-icon://overflow' })
    expect(overflow.attributes()).toMatchObject({ 'title': 'More', 'aria-label': 'More' })
    expect(title({ icon: 'sap-icon://edit' }).attributes('title')).toBe('edit')
    expect(title({ icon: 'sap-icon://search', tooltip: 'Find' }).attributes('title')).toBe('Find')
    expect(title({ icon: 'sap-icon://search', text: 'Search' }).attributes('title')).toBeUndefined()
    // Button#_getAppliedIcon: the type icon counts too.
    expect(title({ type: 'Back' }).attributes()).toMatchObject({ 'title': 'Navigate Back', 'aria-label': 'Navigate Back' })
    expect(title({ type: 'Back' }).attributes('aria-describedby')).toBeUndefined()
    expect((overflow.vm as unknown as { getAccessibilityInfo: () => { description: string } }).getAccessibilityInfo().description).toBe('More')
  })

  it('follows the icon-only accessibility types of ButtonRenderer', () => {
    // Described: a semantic type adds its type text.
    const success = mount(Ui5Button, { attachTo: document.body, props: { id: 'bs', type: 'Success' } })
    expect(success.attributes()).toMatchObject({ 'aria-label': 'sys-enter-2', 'aria-describedby': 'bs-typeText' })
    expect(document.getElementById('bs-typeText')?.textContent).toBe('Success Type')
    success.unmount()
    // Labelled: the tooltip describes instead of labelling.
    const labelled = mount(Ui5Button, { props: { id: 'bl', icon: 'sap-icon://search', ariaLabelledBy: ['lbl'] } })
    expect(labelled.attributes('aria-label')).toBeUndefined()
    expect(labelled.attributes('aria-describedby')).toBe('bl-tooltip')
    // Combined: tooltip and type text.
    const combined = mount(Ui5Button, { props: { id: 'bc', icon: 'sap-icon://search', type: 'Accept', ariaLabelledBy: ['lbl'] } })
    expect(combined.attributes('aria-describedby')).toBe('bc-tooltip bc-typeText')
  })
})
