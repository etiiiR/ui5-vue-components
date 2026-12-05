import type { Ui5ShellPublicApi } from '../../packages/ui5-vue/src/ui5Shell'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, markRaw } from 'vue'
import Ui5Shell from '../../packages/ui5-vue/src/Ui5Shell.vue'
import { ui5ShellMetadata } from '../../packages/ui5-vue/src/ui5ShellMetadata'

describe('sap.m.Shell', () => {
  it('renders the SAP shell structure and default slot app', () => {
    const wrapper = mount(Ui5Shell, { props: { id: 'shell', title: 'Application' }, slots: { default: '<div class="app-view">App view</div>' } })

    expect(wrapper.classes()).toContain('sapMShell')
    expect(wrapper.classes()).toContain('sapMShellAppWidthLimited')
    expect(wrapper.get('#shell-content').attributes('data-sap-ui-root-content')).toBe('true')
    expect(wrapper.get('.app-view').text()).toBe('App view')
    expect(wrapper.get('#shell-hdrTxt').text()).toBe('Application')
    expect(wrapper.find('#shell-logout').exists()).toBe(true)
  })

  it('fires logout from click and keyboard activation with the Shell as event source', async () => {
    const wrapper = mount(Ui5Shell, { props: { id: 'event-shell' } })
    const api = wrapper.vm as unknown as Ui5ShellPublicApi
    const logout = wrapper.get('#event-shell-logout')

    await logout.trigger('click')
    await logout.trigger('keydown', { key: 'Enter' })
    await logout.trigger('keydown', { key: ' ' })

    expect(wrapper.emitted('logout')).toHaveLength(3)
    const event = wrapper.emitted('logout')![0]![0] as { getSource: () => Ui5ShellPublicApi }
    expect(event.getSource().getId()).toBe(api.getId())
  })

  it('sets properties through the exposed API and rejects invalid background opacity', async () => {
    const wrapper = mount(Ui5Shell, { props: { appWidthLimited: true } })
    const api = wrapper.vm as unknown as Ui5ShellPublicApi

    expect(api.setAppWidthLimited(false).getAppWidthLimited()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapMShellAppWidthLimited')
    api.setTitle('Updated')
    expect(api.getTitle()).toBe('Updated')
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
    api.setBackgroundOpacity(0.4)
    expect(api.getBackgroundOpacity()).toBe(0.4)
    api.setBackgroundImage('/background.png')
    await wrapper.vm.$nextTick()
    api.setBackgroundOpacity(2)
    expect(api.getBackgroundOpacity()).toBe(0.4)
    expect(wrapper.get('.sapMShellBG').element.getAttribute('style')).toContain('opacity: 0.4')
  })

  it('supports app component aggregation through prop and setter', async () => {
    const App = markRaw(defineComponent({ render: () => h('main', { class: 'app-component' }, 'App component') }))
    const wrapper = mount(Ui5Shell, { props: { app: App } })
    const api = wrapper.vm as unknown as Ui5ShellPublicApi

    expect(wrapper.get('.app-component').text()).toBe('App component')
    expect((api.getApp() as { __name?: string }).__name).toBe(App.__name)
    api.setApp(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.app-component').exists()).toBe(false)
    expect(wrapper.emitted('update:app')).toEqual([[null]])
  })

  it('uses the SAP invisible placeholder and exposes metadata identity', () => {
    const wrapper = mount(Ui5Shell, { props: { id: 'hidden-shell', visible: false } })
    const api = wrapper.vm as unknown as Ui5ShellPublicApi

    expect(wrapper.find('#sap-ui-invisible-hidden-shell').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getMetadata()).toBe(ui5ShellMetadata)
    expect(api.isA(['sap.m.Shell', 'sap.ui.core.Control'])).toBe(true)
    expect(ui5ShellMetadata.getDefaultAggregationName()).toBe('app')
    expect(ui5ShellMetadata.getProperty('backgroundOpacity')?.defaultValue).toBe(1)
    expect(ui5ShellMetadata.getEvent('logout')).toBeDefined()
  })
})
