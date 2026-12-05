import type { Ui5DraftIndicatorPublicApi, Ui5DraftIndicatorState } from '../../packages/ui5-vue/src/ui5DraftIndicator'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5DraftIndicator from '../../packages/ui5-vue/src/Ui5DraftIndicator.vue'
import { getUi5DraftIndicatorText } from '../../packages/ui5-vue/src/ui5DraftIndicatorLocale'

describe('ui5DraftIndicator', () => {
  afterEach(() => vi.useRealTimers())

  it('uses translated OpenUI5 message-bundle strings with locale fallback', () => {
    expect(getUi5DraftIndicatorText('fr-CA', 'Saving')).toBe('Mise à jour du brouillon....')
    expect(getUi5DraftIndicatorText('de-AT', 'Saved')).toBe('Entwurf wurde aktualisiert')
    expect(getUi5DraftIndicatorText('zh-TW', 'Saved')).toBe('已更新草稿')
    expect(getUi5DraftIndicatorText('ka-GE', 'Saving')).toBe('მონახაზი ახლდება…')
    expect(getUi5DraftIndicatorText('uz-Latn-UZ', 'Saved')).toBe('Qoralama yangilandi')
    expect(getUi5DraftIndicatorText('en-US', 'Clear')).toBe('')
  })

  it('renders a hidden label for the clear state', () => {
    const wrapper = mount(Ui5DraftIndicator, { props: { id: 'draft' } })
    expect(wrapper.classes()).toContain('sapMDraftIndicator')
    expect(wrapper.find('.sapMLabel').exists()).toBe(true)
    expect(wrapper.find('.sapMLabel').text()).toBe('')
    expect(wrapper.find('.sapMLabel').attributes('dir')).toBeUndefined()
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.DraftIndicator')
    expect(wrapper.vm.getMetadata().getPropertyDefaults()).toMatchObject({ state: 'Clear', minDisplayTime: 1500 })
    expect(wrapper.vm.isA(['sap.m.DraftIndicator', 'sap.ui.core.Control'])).toBe(true)
    expect(wrapper.vm.getProperty('state')).toBe('Clear')
    expect(wrapper.vm.getProperty('minDisplayTime')).toBe(1500)
    expect(wrapper.vm.getProperty('visible')).toBe(true)
    expect(wrapper.vm.getAggregation('_label')?.getId()).toBe('draft-label')
    expect(wrapper.vm.setProperty('minDisplayTime', 0).getMinDisplayTime()).toBe(0)
    expect(wrapper.vm.setProperty('visible', false).getProperty('visible')).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(() => wrapper.vm.getProperty('unknown' as 'state')).toThrow('Property "unknown" does not exist in sap.m.DraftIndicator')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    wrapper.vm.setProperty('state', 'Invalid' as Ui5DraftIndicatorState)
    wrapper.vm.setMinDisplayTime(1.5)
    expect(wrapper.vm.getState()).toBe('Clear')
    expect(wrapper.vm.getMinDisplayTime()).toBe(0)
    expect(warn).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })

  it('emits minimum display time changes from API setters and follows controlled props', async () => {
    const wrapper = mount(Ui5DraftIndicator, { props: { minDisplayTime: 100 } })
    const api = wrapper.vm as unknown as Ui5DraftIndicatorPublicApi

    expect(api.setMinDisplayTime(250).getMinDisplayTime()).toBe(250)
    expect(wrapper.emitted('update:minDisplayTime')).toEqual([[250]])
    expect(api.setProperty('minDisplayTime', 400).getMinDisplayTime()).toBe(400)
    expect(wrapper.emitted('update:minDisplayTime')).toEqual([[250], [400]])

    await wrapper.setProps({ minDisplayTime: 600 })
    expect(api.getMinDisplayTime()).toBe(600)
    expect(wrapper.emitted('update:minDisplayTime')).toEqual([[250], [400]])

    api.setMinDisplayTime(600)
    expect(wrapper.emitted('update:minDisplayTime')).toEqual([[250], [400]])
  })

  it('uses the document language before browser locale and reacts to language changes', async () => {
    const htmlLanguage = document.documentElement.lang
    let wrapper: ReturnType<typeof mount<typeof Ui5DraftIndicator>> | undefined
    try {
      document.documentElement.lang = 'de-DE'
      wrapper = mount(Ui5DraftIndicator, { props: { state: 'Saved', minDisplayTime: 0 } })
      await nextTick()
      expect(wrapper.find('.sapMLabel').text()).toBe('Entwurf wurde aktualisiert')

      document.documentElement.lang = 'en'
      await new Promise(resolve => setTimeout(resolve, 0))
      await nextTick()
      expect(wrapper.find('.sapMLabel').text()).toBe('Draft updated')
    }
    finally {
      wrapper?.unmount()
      document.documentElement.lang = htmlLanguage
    }
  })

  it('shows saving, then clears after the configured minimum time', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5DraftIndicator, { props: { state: 'Saving', minDisplayTime: 500 } })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Updating draft...')
    vi.advanceTimersByTime(499)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Updating draft...')
    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('')
  })

  it('processes queued state changes in order using the minimum time when each state starts', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5DraftIndicator, { props: { state: 'Saving', minDisplayTime: 300 } })
    const api = wrapper.vm as unknown as Ui5DraftIndicatorPublicApi

    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Updating draft...')

    vi.advanceTimersByTime(100)
    api.setMinDisplayTime(200)
    api.showDraftSaved()
    expect(wrapper.find('.sapMLabel').text()).toBe('Updating draft...')

    vi.advanceTimersByTime(200)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Draft updated')

    vi.advanceTimersByTime(199)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Draft updated')
    api.clearDraftState()
    vi.advanceTimersByTime(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('')
  })

  it('exposes SAP draft actions and keeps saved state visible for minimum time', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5DraftIndicator, { props: { minDisplayTime: 300 } })
    const api = wrapper.vm as unknown as { showDraftSaved: () => unknown, clearDraftState: () => unknown, getState: () => string }
    expect(api.showDraftSaved()).toBeUndefined()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('Draft updated')
    expect(api.getState()).toBe('Clear')
    expect(api.clearDraftState()).toBeUndefined()
    vi.advanceTimersByTime(300)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMLabel').text()).toBe('')
  })

  it('supports inherited visibility, layoutData, and TooltipBase aggregations', async () => {
    const layoutData = { id: 'initial' }
    const wrapper = mount(Ui5DraftIndicator, { props: { id: 'inherited-draft', layoutData } })
    const api = wrapper.vm as unknown as Ui5DraftIndicatorPublicApi
    const tooltip = { getText: () => 'Draft tooltip' }
    const destroyed: string[] = []
    const nextLayoutData = { id: 'next', destroy: () => destroyed.push('layoutData') }

    expect(api.getVisible()).toBe(true)
    expect(api.getLayoutData()).toBe(layoutData)
    api.setAggregation('layoutData', nextLayoutData)
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(api.getAggregation('layoutData')).toBe(nextLayoutData)
    expect(api.removeAggregation('layoutData')).toBe(nextLayoutData)
    api.setLayoutData(nextLayoutData)

    api.setAggregation('tooltip', tooltip)
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Draft tooltip')
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    expect(wrapper.attributes('title')).toBeUndefined()

    api.setVisible(false)
    await nextTick()
    expect(wrapper.get('#sap-ui-invisible-inherited-draft').classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('#inherited-draft').exists()).toBe(false)

    api.destroyAggregation('tooltip')
    api.destroyLayoutData()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip], [null]])
    expect(() => api.setAggregation('unknown', null)).toThrow('Aggregation "unknown" does not exist in sap.m.DraftIndicator')
  })

  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5DraftIndicator, { props: { id: 'draft-style-classes' } })
    const api = wrapper.vm as unknown as Ui5DraftIndicatorPublicApi

    expect(api.addStyleClass('custom-draft').hasStyleClass('custom-draft')).toBe(true)
    await nextTick()
    expect(api.getDomRef()?.classList.contains('custom-draft')).toBe(true)
    expect(api.toggleStyleClass('custom-draft').hasStyleClass('custom-draft')).toBe(false)
    expect(api.toggleStyleClass('forced-draft', true).hasStyleClass('forced-draft')).toBe(true)
    expect(api.removeStyleClass('forced-draft').hasStyleClass('forced-draft')).toBe(false)
    wrapper.unmount()
  })
})
