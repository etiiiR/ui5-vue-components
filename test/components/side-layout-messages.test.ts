import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h } from 'vue'
import SideLayoutOverlay from '../../packages/ui5-vue/src/SideLayoutOverlay.vue'
import SideLayoutScrolling from '../../packages/ui5-vue/src/SideLayoutScrolling.vue'
import SideLayoutScrollingSection from '../../packages/ui5-vue/src/SideLayoutScrollingSection.vue'
import { sideLayoutMessages } from '../../packages/ui5-vue/src/ui5SideLayoutMessages'

const languages = ['en', 'de', 'fr', 'it'] as const
const placeholders = (text: string) => [...text.matchAll(/\{\d+\}/g)].map(match => match[0]).sort()

describe('side layout message bundle', () => {
  const keys = Object.keys(sideLayoutMessages.en).sort()

  it('has the same keys in every language and no empty text', () => {
    for (const language of languages) {
      expect(Object.keys(sideLayoutMessages[language]).sort()).toEqual(keys)
      for (const text of Object.values(sideLayoutMessages[language]))
        expect(text.trim()).not.toBe('')
    }
  })

  it('keeps the placeholders of the English text', () => {
    for (const key of keys) {
      for (const language of languages)
        expect(placeholders(sideLayoutMessages[language][key as keyof typeof sideLayoutMessages.en])).toEqual(placeholders(sideLayoutMessages.en[key as keyof typeof sideLayoutMessages.en]))
    }
  })

  it('is translated: no non-English text equals the English one, apart from words that are the same', () => {
    const sameWordsAllowed = new Set(['sections'])
    for (const key of keys.filter(key => !sameWordsAllowed.has(key))) {
      for (const language of languages.filter(language => language !== 'en'))
        expect(sideLayoutMessages[language][key as keyof typeof sideLayoutMessages.en], `${language}.${key}`).not.toBe(sideLayoutMessages.en[key as keyof typeof sideLayoutMessages.en])
    }
  })
})

describe('side layout components follow the document language', () => {
  const previous = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = previous
    document.body.innerHTML = ''
  })

  function mountScrolling(props: Record<string, unknown> = {}) {
    return mount(SideLayoutScrolling, {
      attachTo: document.body,
      props: { title: 'Page', showBack: true, compactBreakpoint: 0, tabs: [{ key: 'a', text: 'A' }], ...props },
      slots: {
        default: () => h(SideLayoutScrollingSection, { id: 'one', title: 'One' }),
        side: () => h('p', 'side'),
      },
    })
  }

  it.each([
    ['en', 'Back', 'Sections', 'Collapse header'],
    ['de', 'Zurück', 'Bereiche', 'Kopfbereich einklappen'],
    ['fr', 'Retour', 'Sections', 'Réduire l\'en-tête'],
    ['it', 'Indietro', 'Sezioni', 'Comprimi intestazione'],
  ])('renders the scrolling layout in %s', async (language, back, sections, collapse) => {
    document.documentElement.lang = language
    const wrapper = mountScrolling()
    await flushPromises()

    expect(wrapper.get('.sls__back').text()).toContain(back)
    expect(wrapper.get('nav.sls-nav').attributes('aria-label')).toBe(sections)
    expect(wrapper.get('.sls__collapse').html()).toContain(collapse)
    wrapper.unmount()
  })

  it('switches when the language of the document changes', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mountScrolling()
    await flushPromises()
    expect(wrapper.get('.sls__back').text()).toContain('Back')

    document.documentElement.lang = 'de'
    await flushPromises()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(wrapper.get('.sls__back').text()).toContain('Zurück')
    wrapper.unmount()
  })

  it('lets a label prop win over the translation', async () => {
    document.documentElement.lang = 'de'
    const wrapper = mountScrolling({ backLabel: 'Zur Übersicht' })
    await flushPromises()

    expect(wrapper.get('.sls__back').text()).toContain('Zur Übersicht')
    expect(wrapper.get('.sls__back').text()).not.toContain('Zurück')
    wrapper.unmount()
  })

  it.each([
    ['en', 'Collapse panel', 'Open panel'],
    ['de', 'Panel einklappen', 'Panel öffnen'],
    ['fr', 'Réduire le panneau', 'Ouvrir le panneau'],
    ['it', 'Comprimi pannello', 'Apri pannello'],
  ])('renders the overlay buttons in %s', async (language, close, open) => {
    document.documentElement.lang = language
    const opened = mount(SideLayoutOverlay, { attachTo: document.body, props: { open: true, title: 'Details' }, slots: { default: () => h('p', 'x') } })
    await flushPromises()
    expect(opened.get('.slo__actions').html()).toContain(close)
    opened.unmount()

    const closed = mount(SideLayoutOverlay, { attachTo: document.body, props: { open: false, title: 'Details' }, slots: { default: () => h('p', 'x') } })
    await flushPromises()
    expect(closed.get('.slo__handle').html()).toContain(open)
    closed.unmount()
  })
})
