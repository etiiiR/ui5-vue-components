import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5ScrollContainer from '../../packages/ui5-vue/src/Ui5ScrollContainer.vue'
import Ui5Toolbar from '../../packages/ui5-vue/src/Ui5Toolbar.vue'

describe('local busy indicator texts of the container components', () => {
  const originalLanguage = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = originalLanguage
  })

  it.each([
    ['en', 'Busy', 'Please wait'],
    ['de', 'Beschäftigt', 'Bitte warten'],
    ['fr', 'Occupé', 'Veuillez patienter'],
    ['it', 'Occupato', 'Attendere'],
  ])('ui5ScrollContainer announces the busy texts in %s', async (language, label, valueText) => {
    document.documentElement.lang = language
    const wrapper = mount(Ui5ScrollContainer, { props: { id: 'busy-lang', busy: true, busyIndicatorDelay: 0 }, attachTo: document.body })
    await nextTick()
    const indicator = wrapper.get('#busy-lang-busyIndicator')
    expect(indicator.attributes('aria-label')).toBe(label)
    expect(indicator.attributes('aria-valuetext')).toBe(valueText)
    wrapper.unmount()
  })

  it('ui5Toolbar follows a language switch of the document', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5Toolbar, { props: { id: 'busy-toolbar', busy: true, busyIndicatorDelay: 0 }, attachTo: document.body })
    await nextTick()
    expect(wrapper.get('#busy-toolbar-busyIndicator').attributes('aria-valuetext')).toBe('Please wait')
    document.documentElement.lang = 'de'
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.get('#busy-toolbar-busyIndicator').attributes('aria-valuetext')).toBe('Bitte warten')
    wrapper.unmount()
  })
})
