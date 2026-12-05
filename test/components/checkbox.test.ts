import type { Ui5CheckBoxPublicApi, Ui5CheckBoxSelectEvent, Ui5CheckBoxValidateFieldGroupEvent } from '../../packages/ui5-vue/src/ui5CheckBox'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'

describe('ui5CheckBox', () => {
  it('renders the visible label as a span and associates it with the accessible checkbox', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { text: 'Approve' } })
    const label = wrapper.get('.sapMCbLabel')

    expect(label.element.tagName).toBe('LABEL')
    expect(label.text()).toBe('Approve')
    expect(wrapper.attributes('aria-labelledby')).toContain(label.attributes('id'))
    await label.trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
  })

  it('renders SAP checkbox semantics and emits the SAP select event when clicked', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { modelValue: false, ariaLabel: 'Heavy Weight' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    expect(wrapper.classes()).toContain('sapMCb')
    expect(wrapper.attributes('role')).toBe('checkbox')
    expect(wrapper.attributes('aria-checked')).toBe('false')

    await wrapper.get('.sapMCbBg').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({
      type: 'select',
      parameters: { selected: true },
    })
    expect(api.getSelected()).toBe(true)
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe(true)
  })

  it('exposes SAPUI5 metadata, inheritance, interfaces and property defaults', () => {
    const wrapper = mount(Ui5CheckBox, { props: { id: 'metadata-checkbox' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi
    const metadata = api.getMetadata()

    expect(metadata.getName()).toBe('sap.m.CheckBox')
    expect(api.toString()).toBe('Element sap.m.CheckBox#metadata-checkbox')
    expect(api.isA('sap.m.CheckBox')).toBe(true)
    expect(api.isA(['sap.ui.core.Control', 'sap.m.Button'])).toBe(true)
    expect(metadata.isInstanceOf('sap.ui.core.ISemanticFormContent')).toBe(true)
    expect(metadata.getProperty('selected')).toMatchObject({ type: 'boolean', defaultValue: false })
    expect(metadata.getProperty('visible')).toMatchObject({ type: 'boolean', defaultValue: true })
    expect(metadata.getPropertyDefaults().textDirection).toBe('Inherit')
    expect(metadata.getEvent('select')?.parameters?.selected).toMatchObject({ type: 'boolean' })
    wrapper.unmount()
  })

  it('supports the inherited Control visible property and SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { id: 'hidden-checkbox', visible: false, text: 'Hidden choice' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes()).toMatchObject({
      'id': 'sap-ui-invisible-hidden-checkbox',
      'data-sap-ui': 'sap-ui-invisible-hidden-checkbox',
      'aria-hidden': 'true',
    })

    api.setVisible(true)
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.classes()).toContain('sapMCb')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    await wrapper.setProps({ visible: true })
    await wrapper.setProps({ visible: false })
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
  })

  it('derives the access key from text and toggles SAP reference highlighting', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { id: 'accesskey-checkbox', text: 'Heavy Weight' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    expect(wrapper.attributes('data-ui5-accesskey')).toBe('h')
    expect(api.getAccesskey()).toBe('h')
    api.setText('Approved')
    await nextTick()
    expect(wrapper.attributes('data-ui5-accesskey')).toBe('a')
    expect(api.getProperty('accesskey')).toBe('a')

    api.setHighlightAccKeysRef(true)
    await nextTick()
    expect(wrapper.get('.sapMLabelTextWrapper').classes()).toContain('sapUiAccKeysHighlighDom')
    expect(api.getHighlightAccKeysRef()).toBe(true)
    api.setText('')
    await nextTick()
    expect(api.getAccesskey()).toBe('a')
    api.setAccesskey('x')
    await nextTick()
    expect(wrapper.attributes('data-ui5-accesskey')).toBe('x')
    wrapper.unmount()
  })

  it('supports inherited Element style classes across hiding and showing', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { id: 'styled-checkbox', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    api.addStyleClass('custom-one custom-two')
    await nextTick()
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-one', 'custom-two']))

    api.toggleStyleClass('custom-one custom-three')
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)
    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await nextTick()
    api.setVisible(true)
    await nextTick()

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })

  it('prevents Space scrolling on keydown and toggles on keyup; Enter selects on keydown', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { modelValue: false } })
    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(keydown)

    expect(keydown.defaultPrevented).toBe(true)
    expect(wrapper.emitted('select')).toBeUndefined()

    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([true])

    await wrapper.setProps({ modelValue: true })
    await wrapper.setProps({ modelValue: false })
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([true])
  })

  it('promotes a mixed selection to selected when the user interacts', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { selected: true, partiallySelected: true } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    expect(wrapper.attributes('aria-checked')).toBe('mixed')
    expect(wrapper.get('.sapMCbBg').classes()).toContain('sapMCbMarkPartiallyChecked')
    await wrapper.get('.sapMCbBg').trigger('click')
    expect(wrapper.emitted('update:selected')?.[0]).toEqual([true])
    expect(wrapper.emitted('update:partiallySelected')?.[0]).toEqual([false])
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ parameters: { selected: true } })
    expect(api.getPartiallySelected()).toBe(false)

    const partialOnly = mount(Ui5CheckBox, { props: { selected: false, partiallySelected: true } })
    await partialOnly.trigger('keydown', { key: ' ' })
    await partialOnly.trigger('keyup', { key: ' ' })
    expect(partialOnly.emitted('update:selected')?.[0]).toEqual([true])
    expect(partialOnly.emitted('update:partiallySelected')?.[0]).toEqual([false])
  })

  it('keeps read-only controls focusable and makes display-only controls untabbable', async () => {
    const readOnly = mount(Ui5CheckBox, { props: { selected: true, editable: false, text: 'Read only' } })
    expect(readOnly.classes()).toContain('sapMCbRo')
    expect(readOnly.attributes('tabindex')).toBe('0')
    expect(readOnly.attributes('aria-readonly')).toBe('true')
    await readOnly.get('.sapMCbBg').trigger('click')
    expect(readOnly.emitted('select')).toBeUndefined()

    const displayOnly = mount(Ui5CheckBox, { props: { displayOnly: true, text: 'Summary' } })
    expect(displayOnly.classes()).toContain('sapMCbDisplayOnly')
    expect(displayOnly.attributes('tabindex')).toBeUndefined()
    expect(displayOnly.attributes('aria-readonly')).toBe('true')
  })

  it('renders state, width, wrapping and text direction properties', () => {
    const wrapper = mount(Ui5CheckBox, {
      props: {
        text: 'Heavy Weight',
        width: '14rem',
        useEntireWidth: true,
        wrapping: true,
        textDirection: 'RTL',
        required: true,
        valueState: 'Error',
        valueStateText: 'Required field',
        tooltip: 'Weight',
        activeHandling: false,
      },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMCbWrapped', 'sapMCbErr']))
    // CheckBoxRenderer writes sapMCbActiveStateOff on the -CbBg element.
    expect(wrapper.get('.sapMCbBg').classes()).toContain('sapMCbActiveStateOff')
    expect((wrapper.element as HTMLElement).style.width).toBe('14rem')
    expect(wrapper.get('.sapMCbLabel').attributes('dir')).toBe('rtl')
    expect(wrapper.get('.sapMCbLabel').classes()).toContain('sapMLabelWrapped')
    expect(wrapper.get('.sapMCbLabel').classes()).toContain('sapMLabelRequired')
    expect(wrapper.attributes('title')).toBe('Weight - Required field')
  })

  it('emits Vue model updates from the SAP property API and preserves imperative values on unrelated prop updates', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { selected: false, enabled: true, text: 'Initial' } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi

    api.setProperty('selected', true)
    api.setEnabled(false)
    api.setText('Imperative text')
    await nextTick()

    expect(wrapper.emitted('update:selected')).toEqual([[true]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.emitted('update:enabled')).toEqual([[false]])
    expect(wrapper.emitted('update:text')).toEqual([['Imperative text']])
    expect(wrapper.attributes('aria-checked')).toBe('true')
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get('.sapMCbLabel').text()).toBe('Imperative text')

    await wrapper.setProps({ width: '12rem' })
    expect((wrapper.get('.sapMCbLabel').element as HTMLElement).style.width).toBe('12rem')
    expect(wrapper.attributes('aria-checked')).toBe('true')
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    expect(wrapper.get('.sapMCbLabel').text()).toBe('Imperative text')
    wrapper.unmount()
  })

  it('enriches tooltips with localized UI5 value-state messages', () => {
    const originalLanguage = document.documentElement.lang
    const expectedMessages = {
      Error: ['Invalid entry', 'Ungültige Eingabe'],
      Warning: ['Warning issued', 'Warnung liegt vor'],
      Success: ['Entry successfully validated', 'Eintrag erfolgreich validiert'],
      Information: ['Informative entry', 'Informationseintrag'],
    } as const

    try {
      for (const [valueState, [english, german]] of Object.entries(expectedMessages)) {
        document.documentElement.lang = 'en'
        const englishWrapper = mount(Ui5CheckBox, { props: { valueState: valueState as keyof typeof expectedMessages } })
        expect(englishWrapper.attributes('title')).toBe(english)
        expect(englishWrapper.attributes('aria-describedby')).toBe(`${englishWrapper.attributes('id')}-Descr`)
        expect(englishWrapper.get('.sapUiHidden').text()).toBe(english)
        document.documentElement.lang = 'de-CH'
        expect(mount(Ui5CheckBox, { props: { valueState: valueState as keyof typeof expectedMessages } }).attributes('title')).toBe(german)
      }

      document.documentElement.lang = 'en'
      expect(mount(Ui5CheckBox, { props: { valueState: 'Error', editable: false } }).attributes('title')).toBeUndefined()
      expect(mount(Ui5CheckBox, { props: { valueState: 'Error', enabled: false, tooltip: 'Custom' } }).attributes('title')).toBe('Custom')
      expect(mount(Ui5CheckBox, { props: { valueState: 'Error', valueStateText: 'Custom state' } }).attributes('title')).toBe('Custom state')
    }
    finally {
      document.documentElement.lang = originalLanguage
    }
  })

  it('exposes property, association, event, accessibility and form APIs', async () => {
    const associated = document.createElement('span')
    associated.id = 'checkbox-description'
    document.body.append(associated)
    const wrapper = mount(Ui5CheckBox, {
      attachTo: document.body,
      props: { id: 'heavy-checkbox', text: 'Heavy Weight', ariaDescribedBy: [] },
    })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi
    const handler = vi.fn()

    api.attachSelect(handler)
    api.setRequired(true).setPartiallySelected(true).addAriaDescribedBy('checkbox-description')
    await nextTick()
    expect(api.getIdForLabel()).toBe('heavy-checkbox')
    expect(api.getLabels()).toHaveLength(1)
    expect(api.getAccessibilityInfo()).toMatchObject({ role: 'checkbox', required: true, focusable: true })
    expect(api.getFormValueProperty()).toBe('selected')
    expect(api.getFormObservingProperties()).toEqual(['selected', 'displayOnly'])
    expect(api.getFormRenderAsControl()).toBe(false)
    expect(api.getFormDoNotAdjustWidth()).toBe(false)
    expect(wrapper.attributes('aria-describedby')).toBe('checkbox-description')

    await wrapper.get('.sapMCbBg').trigger('click')
    expect(handler).toHaveBeenCalledOnce()
    const event = handler.mock.calls[0]?.[0] as Ui5CheckBoxSelectEvent
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('selected')).toBe(true)

    expect(api.removeAriaDescribedBy('checkbox-description')).toBe('checkbox-description')
    expect(api.removeAllAriaDescribedBy()).toEqual([])
    expect(api.detachSelect(handler).getId()).toBe('heavy-checkbox')
    associated.remove()
    wrapper.unmount()
  })

  it('matches the inherited Control field group API and validates on Enter and group exit', async () => {
    const wrapper = mount(Ui5CheckBox, { props: { id: 'field-checkbox', fieldGroupIds: ['address', 'contact'] } })
    const api = wrapper.vm as unknown as Ui5CheckBoxPublicApi
    const handler = vi.fn()
    const listener = { name: 'listener' }
    api.attachValidateFieldGroup('payload', handler, listener)

    expect(api.getFieldGroupIds()).toEqual(['address', 'contact'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('address,contact')).toBe(true)
    expect(api.checkFieldGroupIds(['address', 'missing'])).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)

    const defaultListenerHandler = vi.fn()
    api.attachValidateFieldGroup(defaultListenerHandler)
    expect(api.triggerValidateFieldGroup(['address']).getId()).toBe(api.getId())
    expect((defaultListenerHandler.mock.contexts[0] as Ui5CheckBoxPublicApi).getId()).toBe(api.getId())
    api.detachValidateFieldGroup(defaultListenerHandler)
    handler.mockClear()

    await wrapper.trigger('keyup', { key: 'Enter' })
    const enterEvent = handler.mock.calls[0]?.[0] as Ui5CheckBoxValidateFieldGroupEvent
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[1]).toBe('payload')
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(enterEvent.getSource().getId()).toBe(api.getId())
    expect(enterEvent.getParameter('fieldGroupIds')).toEqual(['address', 'contact'])

    const sibling = document.createElement('button')
    sibling.dataset.ui5FieldGroupIds = 'contact,other'
    wrapper.element.append(sibling)
    await wrapper.trigger('focusout', { relatedTarget: sibling })
    const exitEvent = handler.mock.calls[1]?.[0] as Ui5CheckBoxValidateFieldGroupEvent
    expect(exitEvent.getParameter('fieldGroupIds')).toEqual(['address'])

    api.detachValidateFieldGroup(handler, listener).setFieldGroupIds(['next'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['next'])
    expect(wrapper.emitted('update:fieldGroupIds')?.at(-1)).toEqual([['next']])
    await wrapper.trigger('keyup', { key: 'Enter', shiftKey: true })
    expect(handler).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
