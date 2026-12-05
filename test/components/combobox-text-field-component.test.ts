import type { Ui5ComboBoxTextFieldPublicApi } from '../../packages/ui5-vue/src/ui5ComboBoxTextField'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { ui5ComboBoxTextFieldMetadata } from '../../packages/ui5-vue/src/ui5ComboBoxTextField'
import Ui5ComboBoxTextField from '../../packages/ui5-vue/src/Ui5ComboBoxTextField.vue'

describe('ui5ComboBoxTextField', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.getElementById('supplier-label')?.remove()
  })

  it('renders the InputBase shell with ComboBoxTextField width and arrow defaults', async () => {
    wrapper = mount(Ui5ComboBoxTextField, { props: { id: 'combo-text-field' } })
    await nextTick()

    expect(wrapper.classes()).toContain('sapMInputBase')
    expect(wrapper.classes()).toContain('sapMComboBoxTextField')
    expect((wrapper.element as HTMLElement).style.maxWidth).toBe('100%')
    expect(wrapper.find('[role="textbox"]').exists()).toBe(false)
    expect(wrapper.get('input').attributes()).toMatchObject({
      'role': 'combobox',
      'aria-haspopup': 'dialog',
      'aria-autocomplete': 'both',
      'aria-expanded': 'false',
      'autocomplete': 'off',
      'autocorrect': 'off',
      'autocapitalize': 'off',
    })
    expect(wrapper.get('.sapMInputBaseIconContainer .sapMInputBaseIcon').attributes('id')).toBe('combo-text-field-arrow')
    expect(wrapper.get('.sapMInputBaseIconContainer').attributes('tabindex')).toBe('-1')
  })

  it('exposes the SAP API, open area and live showButton/maxWidth properties', async () => {
    wrapper = mount(Ui5ComboBoxTextField, { attachTo: document.body, props: { maxWidth: '20rem' } })
    await nextTick()
    const api = wrapper.vm as unknown as Ui5ComboBoxTextFieldPublicApi

    expect(api.getMetadata()).toBe(ui5ComboBoxTextFieldMetadata)
    expect(api.getMaxWidth()).toBe('20rem')
    expect(api.getArrowIcon().getNoTabStop()).toBe(true)
    expect(api.getIcon()).toBe(api.getArrowIcon())
    expect(api.getOpenArea()?.classList.contains('sapMInputBaseIconContainer')).toBe(true)
    expect(api.getDomRefForValueStateMessage()?.classList.contains('sapMComboBoxTextField')).toBe(true)
    expect(api.getAccessibilityInfo()?.type).toBe('Combo Box')
    api.toggleIconPressedStyle()
    expect(wrapper.classes()).toContain('sapMInputBaseIconPressed')
    api.toggleIconPressedStyle(false)
    expect(wrapper.classes()).not.toContain('sapMInputBaseIconPressed')

    api.setMaxWidth('28rem')
    api.setShowButton(false)
    await nextTick()
    expect(api.getMaxWidth()).toBe('28rem')
    expect(api.getShowButton()).toBe(false)
    expect(api.getArrowIcon().getVisible()).toBe(false)
    api.setShowButton(true)
    await nextTick()
    expect(api.getArrowIcon().getVisible()).toBe(true)
  })

  it('forwards associated labels to the dropdown arrow', async () => {
    const label = document.createElement('label')
    label.id = 'supplier-label'
    label.textContent = 'Supplier'
    document.body.append(label)
    wrapper = mount(Ui5ComboBoxTextField, {
      attachTo: document.body,
      props: { id: 'supplier-field', ariaLabelledBy: 'supplier-label' },
    })
    await nextTick()
    await nextTick()

    const api = wrapper.vm as unknown as Ui5ComboBoxTextFieldPublicApi
    expect(api.getArrowIcon().getAriaLabelledBy()).toEqual(['supplier-label'])
    expect(wrapper.get('.sapMInputBaseIcon').attributes('aria-labelledby')).toBe('supplier-label')
    api.setShowButton(false)
    await nextTick()
    api.setShowButton(true)
    await nextTick()
    expect(wrapper.get('.sapMInputBaseIcon').attributes('aria-labelledby')).toBe('supplier-label')
  })

  it('reads the live input value and commits it on Enter', async () => {
    wrapper = mount(Ui5ComboBoxTextField, { attachTo: document.body, props: { id: 'live-value-field', value: 'managed' } })
    const api = wrapper.vm as unknown as Ui5ComboBoxTextFieldPublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.value = 'typed live'

    expect(api.getValue()).toBe('typed live')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()

    expect(api.getValue()).toBe('typed live')
    expect(api.getProperty('value')).toBe('typed live')
    expect(input.selectionStart).toBe('typed live'.length)
    expect(input.selectionEnd).toBe('typed live'.length)
  })

  it('does not commit the live value on Enter when disabled or read-only', async () => {
    wrapper = mount(Ui5ComboBoxTextField, { attachTo: document.body, props: { id: 'readonly-value-field', value: 'managed', editable: false } })
    const api = wrapper.vm as unknown as Ui5ComboBoxTextFieldPublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.value = 'typed live'

    api.onsapenter(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(api.getProperty('value')).toBe('managed')

    await wrapper.setProps({ editable: true, enabled: false })
    api.onsapenter(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(api.getProperty('value')).toBe('managed')
  })

  it('does not commit Safari IME confirmation Enter from ComboBoxTextField', async () => {
    const originalUserAgent = navigator.userAgent
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
    })

    try {
      wrapper = mount(Ui5ComboBoxTextField, { attachTo: document.body, props: { id: 'safari-ime-field', value: 'managed' } })
      const api = wrapper.vm as unknown as Ui5ComboBoxTextFieldPublicApi
      const input = wrapper.get('input').element as HTMLInputElement
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      input.value = 'typed candidate'
      input.dispatchEvent(new Event('input', { bubbles: true }))

      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input.dispatchEvent(enter)
      await nextTick()

      expect(Reflect.get(enter, '_sapui_invalid')).toBe(true)
      expect(api.getProperty('value')).toBe('typed candidate')
      expect(api.getValue()).toBe('typed candidate')
      expect(wrapper.emitted('change')).toBeUndefined()

      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await nextTick()
      expect(api.getProperty('value')).toBe('typed candidate')
      expect(wrapper.emitted('change')).toHaveLength(1)
    }
    finally {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
    }
  })
})
