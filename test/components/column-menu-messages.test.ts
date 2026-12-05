import { resolveUi5Messages } from '@ui5-vue/core/ui5Messages'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5ColumnMenu from '../../packages/ui5-vue/src/Ui5ColumnMenu.vue'
import { ui5ColumnMenuLocaleMessages, ui5ColumnMenuMessages } from '../../packages/ui5-vue/src/ui5ColumnMenuMessages'
import { consumerLocales } from '../fixtures/consumerLocales'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

describe('column menu message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5ColumnMenuMessages)
  })

  it('resolves all menu labels for each additional app locale', () => {
    const appLocales = consumerLocales.map(language => language.toLowerCase())
    for (const language of appLocales.filter(language => !Object.hasOwn(ui5ColumnMenuMessages, language))) {
      const messages = resolveUi5Messages(ui5ColumnMenuMessages, language, ui5ColumnMenuLocaleMessages)
      expect(Object.keys(messages)).toEqual(Object.keys(ui5ColumnMenuMessages.en))
      expect(Object.values(messages).every(label => label.trim())).toBe(true)
      expect(messages.title).not.toBe(ui5ColumnMenuMessages.en.title)
    }
  })
})

describe('column menu follows the document language', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  async function openMenu() {
    const wrapper = mount(Ui5ColumnMenu, {
      attachTo: document.body,
      props: { id: 'm', quickSortItems: [{ key: 'name', label: 'Name', sortOrder: 'None' }], quickGroupItems: [{ key: 'name', label: 'Name' }], items: [{ key: 'filter', label: 'Filter' }], resizeWidth: 120 },
    })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    expect((wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }).openBy(anchor)).toBe(true)
    await nextTick()
    await nextTick()
    return wrapper
  }

  it.each([
    ['de', ['Sortieren nach', 'Gruppieren nach', 'Weitere Spalteneinstellungen', 'Weitere Aktionen'], 'Spaltenbreite ändern (Pixel)', 'Keine Sortierung'],
    ['fr', ['Trier par', 'Regrouper par', 'Autres options de colonne', 'Autres actions'], 'Redimensionner la largeur de la colonne (pixel)', 'Aucun tri'],
    ['it', ['Ordina in base a', 'Raggruppa in base a', 'Ulteriori impostazioni colonna', 'Altre azioni'], 'Ridimensiona la larghezza della colonna (pixel)', 'Nessun ordinamento'],
    ['en', ['Sort By', 'Group By', 'More Column Settings', 'More Actions'], 'Resize Column Width (Pixel)', 'No Sorting'],
  ])('renders the %s texts', async (language, headings, resizeLabel, sortNone) => {
    await withDocumentLanguage(language, async () => {
      const wrapper = await openMenu()
      expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(headings)
      expect(document.querySelector('.sapMTCMenu .sapMILILabel')?.textContent).toContain('Name')
      expect(document.querySelector('.sapMTCMenuPopup')?.textContent).toContain(resizeLabel)
      expect(document.querySelector(`.sapMTCMenu [title="${sortNone}"]`)).not.toBeNull()
      expect(document.querySelector('.sapMTCMenu [role="region"]')?.getAttribute('aria-label')).toBe(ui5ColumnMenuMessages[language as 'de'].quickActions)
      expect(document.querySelector('.sapMTCMenuPopup')?.textContent).toContain(ui5ColumnMenuMessages[language as 'de'].title)
      wrapper.unmount()
    })
  })

  it('translates an open menu while keeping its selected sort order', async () => {
    await withDocumentLanguage('en', async () => {
      const wrapper = await openMenu()
      const queryOption = (label: string) => document.querySelector(`.sapMTCMenu [role="option"][aria-label="${label}"]`)
      try {
        expect(queryOption('No Sorting')?.getAttribute('aria-selected')).toBe('true')
        document.documentElement.lang = 'pt-BR'
        await vi.waitFor(() => expect(document.querySelector('.sapMTCMenu h2')?.textContent?.trim()).toBe('Ordenar por'))
        expect(queryOption(ui5ColumnMenuLocaleMessages['pt-br'].sortNone)?.getAttribute('aria-selected')).toBe('true')
        expect(queryOption(ui5ColumnMenuLocaleMessages['pt-br'].sortDescending)).not.toBeNull()
        expect(wrapper.emitted('sort')).toBeUndefined()
      }
      finally {
        wrapper.unmount()
      }
    })
  })
})
