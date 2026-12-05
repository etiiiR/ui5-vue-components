import type { Ui5FeedInputPublicApi } from '../../packages/ui5-vue/src/ui5FeedInput'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5FeedInput from '../../packages/ui5-vue/src/Ui5FeedInput.vue'
import { ui5FeedInputMetadata } from '../../packages/ui5-vue/src/ui5FeedInputMetadata'

describe('sap.m.FeedInput', () => {
  it('renders the SAP structure, defaults, avatar, text area and disabled post button', () => {
    const wrapper = mount(Ui5FeedInput, { props: { id: 'feed' } })

    expect(wrapper.classes()).toContain('sapMFeedInBase')
    expect(wrapper.attributes()).toMatchObject({ 'id': 'feed', 'role': 'group', 'aria-label': 'Your Input' })
    expect(wrapper.get('#feed-outerContainer').classes()).toContain('sapMFeedIn')
    expect(wrapper.get('#feed-figure').classes()).toContain('sapMFeedInFigure')
    expect(wrapper.get('#feed-textArea').find('textarea').attributes('placeholder')).toBe('Post something here')
    expect(wrapper.get('#feed-textArea').find('textarea').attributes('rows')).toBe('2')
    expect(wrapper.get('#feed-button').attributes('disabled')).toBeDefined()
    expect(wrapper.vm.getMetadata()).toBe(ui5FeedInputMetadata)
  })

  it('enables posting for non-empty input, emits sanitized text and clears after post', async () => {
    const wrapper = mount(Ui5FeedInput, { attachTo: document.body, props: { id: 'feed-post' } })
    const textarea = wrapper.get('#feed-post-textArea textarea')

    await textarea.setValue('<strong>Hello</strong><script>alert(1)</script>')
    expect(wrapper.get('#feed-post-button').attributes('disabled')).toBeUndefined()
    await wrapper.get('#feed-post-button').trigger('click')

    const event = wrapper.emitted('post')?.[0]?.[0] as { parameters: { value: string }, getParameter: (name: 'value') => string | undefined }
    expect(event.parameters.value).toContain('<strong')
    expect(event.parameters.value).toContain('>Hello</strong>')
    expect(event.parameters.value).not.toContain('<script>')
    expect(event.getParameter('value')).toBe(event.parameters.value)
    expect(wrapper.get('#feed-post-textArea textarea').element).toHaveProperty('value', '')
    expect(document.activeElement).toBe(wrapper.get('#feed-post-textArea textarea').element)
    expect(wrapper.emitted('update:value')).toEqual([['<strong>Hello</strong><script>alert(1)</script>'], [null]])
    wrapper.unmount()
  })

  it('applies SAP row bounds and keeps a nonzero growing maximum at least as large as rows', () => {
    const wrapper = mount(Ui5FeedInput)
    const api = wrapper.vm as unknown as Ui5FeedInputPublicApi

    api.setRows(1)
    expect(api.getRows()).toBe(2)
    api.setGrowingMaxLines(1)
    expect(api.getGrowingMaxLines()).toBe(2)
    api.setRows(20)
    expect(api.getRows()).toBe(15)
    expect(api.getGrowingMaxLines()).toBe(15)
    api.setGrowingMaxLines(0)
    expect(api.getGrowingMaxLines()).toBe(0)
  })

  it('renders SAP hidden placeholders and supports inherited visibility', async () => {
    const wrapper = mount(Ui5FeedInput, { props: { id: 'feed-hidden', visible: false } })
    const api = wrapper.vm as unknown as Ui5FeedInputPublicApi

    expect(api.getVisible()).toBe(false)
    expect(wrapper.get('#sap-ui-invisible-feed-hidden').classes()).toContain('sapUiHiddenPlaceholder')
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#feed-hidden').classes()).toContain('sapMFeedInBase')
  })

  it('supports no-icon, disabled, action aggregation and SAP control identity', () => {
    const wrapper = mount(Ui5FeedInput, {
      props: { id: 'feed-options', enabled: false, showIcon: false, actions: [{ icon: 'sap-icon://attachment', tooltip: 'Attach' }] },
    })
    const api = wrapper.vm as unknown as Ui5FeedInputPublicApi

    expect(wrapper.get('#feed-options-outerContainer').classes()).toEqual(expect.arrayContaining(['sapMFeedInNoIcon', 'sapMFeedInDisabled']))
    expect(wrapper.find('#feed-options-figure').exists()).toBe(false)
    expect(wrapper.get('#feed-options-container').classes()).toContain('sapMFeedInAcitonButtonContainer')
    expect(wrapper.find('#feed-options-action').exists()).toBe(true)
    expect(wrapper.get('#feed-options-button').attributes('disabled')).toBeDefined()
    expect(api.isA(['sap.m.FeedInput', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.FeedInput#feed-options')
  })
  it('renders the counter container after -outerContainer like FeedInputRenderer', () => {
    const wrapper = mount(Ui5FeedInput, { props: { id: 'fic', showExceededText: true, maxLength: 140 } })
    expect(wrapper.get('#fic-counterContainer').element.parentElement?.classList).toContain('sapMFeedInBase')
    expect(wrapper.get('#fic-counterContainer').element.previousElementSibling?.classList).toContain('sapMFeedIn')
    wrapper.unmount()
  })
})
