import { getUi5PressedStateText } from '@ui5-vue/core/ui5Locale'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5ToggleButton from '../../packages/ui5-vue/src/Ui5ToggleButton.vue'

describe('sap.m.ToggleButton', () => {
  it('renders inherited button appearance, aria-pressed and pressed appearance', async () => {
    const wrapper = mount(Ui5ToggleButton, { props: { text: 'Follow' } })
    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('.sapMBtnContent').text()).toBe('Follow')
    expect(wrapper.classes()).toEqual(['sapMBtnBase', 'sapMBtn'])

    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('.sapMBtnInner').classes()).toContain('sapMToggleBtnPressed')
    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('.sapMBtnInner').classes()).not.toContain('sapMToggleBtnPressed')
  })

  it('emits update and a UI5-style press event carrying the resulting state', async () => {
    const wrapper = mount(Ui5ToggleButton)
    await wrapper.trigger('click')
    const event = wrapper.emitted('press')?.[0]?.[0] as {
      type: string
      target: { getId: () => string }
      parameters: { pressed: boolean }
      getId: () => string
      getSource: () => { getId: () => string }
      getParameter: (name: 'pressed') => boolean
      getParameters: () => { pressed: boolean }
    }
    expect(wrapper.emitted('update:pressed')).toEqual([[true]])
    expect(event.type).toBe('press')
    expect(event.getId()).toBe('press')
    expect(event.getSource()).toBe(event.target)
    expect(event.getSource().getId()).toBeTruthy()
    expect(event.parameters.pressed).toBe(true)
    expect(event.getParameter('pressed')).toBe(true)
    expect(event.getParameters()).toEqual({ pressed: true })
    expect(Object.isFrozen(event.parameters)).toBe(true)
  })

  it('routes imperative press listeners through the ToggleButton event after updating state', async () => {
    const wrapper = mount(Ui5ToggleButton, { props: { id: 'toggle-api' } })
    const api = wrapper.vm as unknown as {
      attachPress: (data: unknown, handler: (event: { target: { getId: () => string }, getSource: () => { getId: () => string }, getParameter: (name: 'pressed') => boolean }, data: unknown) => void, listener: unknown) => unknown
      detachPress: (handler: (event: { getParameter: (name: 'pressed') => boolean }, data: unknown) => void, listener: unknown) => unknown
      firePress: () => unknown
      getPressed: () => boolean
    }
    const context = { name: 'listener' }
    const handler = vi.fn(function (this: typeof context, event: { target: { getId: () => string }, getSource: () => { getId: () => string }, getParameter: (name: 'pressed') => boolean }, data: unknown) {
      expect(this).toBe(context)
      expect(event.target.getId()).toBe('toggle-api')
      expect(event.getSource().getId()).toBe('toggle-api')
      expect(event.getParameter('pressed')).toBe(true)
      expect(data).toBe('press-data')
    })

    api.attachPress('press-data', handler, context)
    await wrapper.trigger('click')
    expect(api.getPressed()).toBe(true)
    expect(handler).toHaveBeenCalledOnce()

    api.firePress()
    expect(api.getPressed()).toBe(true)
    expect(handler).toHaveBeenCalledTimes(2)

    api.detachPress(handler as unknown as Parameters<typeof api.detachPress>[0], context)
    await wrapper.trigger('click')
    expect(api.getPressed()).toBe(false)
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('updates pressed state through its setter without firing a user press event', () => {
    const wrapper = mount(Ui5ToggleButton)
    const api = wrapper.vm as unknown as { getPressed: () => boolean, setPressed: (value: boolean) => { getPressed: () => boolean } }

    expect(api.setPressed(true).getPressed()).toBe(true)
    expect(api.getPressed()).toBe(true)
    expect(wrapper.emitted('update:pressed')).toEqual([[true]])
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('toggles once on Enter keydown and suppresses native duplicate activation', async () => {
    const wrapper = mount(Ui5ToggleButton)
    const button = wrapper.element
    const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    const keyup = new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true })

    button.dispatchEvent(keydown)
    button.dispatchEvent(keyup)
    await wrapper.vm.$nextTick()

    expect(keydown.defaultPrevented).toBe(true)
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('press')).toHaveLength(1)

    const modifiedEnter = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true })
    button.dispatchEvent(modifiedEnter)
    await wrapper.vm.$nextTick()
    expect(modifiedEnter.defaultPrevented).toBe(true)
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('toggles on Space keyup and ignores Shift pressed while Space is held', async () => {
    const wrapper = mount(Ui5ToggleButton)
    const button = wrapper.element
    const key = (type: 'keydown' | 'keyup', key: string) => new KeyboardEvent(type, { key, bubbles: true, cancelable: true })
    const spaceDown = key('keydown', ' ')
    const spaceUp = key('keyup', ' ')

    button.dispatchEvent(spaceDown)
    expect(spaceDown.defaultPrevented).toBe(true)
    expect(wrapper.emitted('press')).toBeUndefined()
    button.dispatchEvent(spaceUp)
    await wrapper.vm.$nextTick()
    expect(spaceUp.defaultPrevented).toBe(true)
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('press')).toHaveLength(1)

    button.dispatchEvent(key('keydown', ' '))
    button.dispatchEvent(key('keydown', 'Shift'))
    button.dispatchEvent(key('keyup', ' '))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('supports controlled v-model state and the public ToggleButton API', async () => {
    const wrapper = mount(Ui5ToggleButton, { props: { 'id': 'pin', 'pressed': true, 'onUpdate:pressed': value => wrapper.setProps({ pressed: value }) } })
    const api = wrapper.vm as unknown as { getPressed: () => boolean, setPressed: (value: boolean) => unknown, isA: (name: string) => boolean }
    expect(api.getPressed()).toBe(true)
    expect(api.isA('sap.m.ToggleButton')).toBe(true)
    expect(api.isA('sap.m.Button')).toBe(true)
    await wrapper.trigger('click')
    expect(api.getPressed()).toBe(false)
  })

  it('follows controlled pressed prop updates from the parent', async () => {
    const wrapper = mount(Ui5ToggleButton, { props: { pressed: false } })
    const api = wrapper.vm as unknown as { getPressed: () => boolean }

    await wrapper.setProps({ pressed: true })
    await wrapper.vm.$nextTick()
    expect(api.getPressed()).toBe(true)
    expect(wrapper.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('.sapMBtnInner').classes()).toContain('sapMToggleBtnPressed')

    await wrapper.setProps({ pressed: false })
    await wrapper.vm.$nextTick()
    expect(api.getPressed()).toBe(false)
    expect(wrapper.attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('.sapMBtnInner').classes()).not.toContain('sapMToggleBtnPressed')
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('does not toggle when disabled', async () => {
    const wrapper = mount(Ui5ToggleButton, { props: { enabled: false } })
    await wrapper.trigger('click')
    expect(wrapper.attributes('aria-pressed')).toBe('false')
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it.each([
    ['disabled', { enabled: false }],
    ['busy', { busy: true }],
    ['blocked', { blocked: true }],
  ])('ignores pointer and keyboard activation when %s', async (_state, props) => {
    const wrapper = mount(Ui5ToggleButton, { props: props as Record<string, unknown> })
    const button = wrapper.element
    const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    const spaceDown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
    const spaceUp = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })

    await wrapper.trigger('click')
    button.dispatchEvent(keydown)
    button.dispatchEvent(spaceDown)
    button.dispatchEvent(spaceUp)
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('aria-pressed')).toBe('false')
    expect(wrapper.emitted('update:pressed')).toBeUndefined()
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('inherits Button accessibility information and reacts to application language changes', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'en'
    try {
      const wrapper = mount(Ui5ToggleButton, { props: { text: 'Folgen', tooltip: 'Profil folgen', pressed: true } })
      const api = wrapper.vm as unknown as { getAccessibilityInfo: () => { type: string, description: string } }

      expect(api.getAccessibilityInfo()).toMatchObject({
        type: 'Button',
        description: 'Folgen Profil folgen Pressed',
      })
      document.documentElement.lang = 'de'
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(api.getAccessibilityInfo().description).toBe('Folgen Profil folgen Gedrückt')
      expect(getUi5PressedStateText('de-DE')).toBe('Gedrückt')
      expect(getUi5PressedStateText('en-US')).toBe('Pressed')
      wrapper.unmount()
    }
    finally {
      document.documentElement.lang = previousLanguage
    }
  })
})
