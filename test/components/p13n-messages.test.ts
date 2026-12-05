import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5P13nLocaleMessages, ui5P13nMessages } from '../../packages/ui5-vue/src/ui5P13nMessages'
import Ui5P13nPopup from '../../packages/ui5-vue/src/Ui5P13nPopup.vue'
import Ui5P13nSelectionPanel from '../../packages/ui5-vue/src/Ui5P13nSelectionPanel.vue'
import { consumerLocales } from '../fixtures/consumerLocales'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

const items = [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }]

describe('p13n message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5P13nMessages)
  })

  it('covers all app locales with the same message keys', () => {
    const languages = consumerLocales.map(language => language.toLowerCase())
    const bundles = { ...ui5P13nMessages, ...ui5P13nLocaleMessages }
    expect(Object.keys(bundles).sort()).toEqual(languages.sort())
    for (const [language, bundle] of Object.entries(bundles)) {
      expect(Object.keys(bundle)).toEqual(Object.keys(ui5P13nMessages.en))
      expect(Object.values(bundle).every(text => text.trim())).toBe(true)
      if (language !== 'en')
        expect(bundle.cancel).not.toBe(ui5P13nMessages.en.cancel)
    }
  })
})

describe('p13n components follow the document language', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['de', ['OK', 'Abbrechen'], 'Zurücksetzen'],
    ['fr', ['OK', 'Annuler'], 'Réinitialiser'],
    ['it', ['OK', 'Annulla'], 'Resetta'],
    ['pt-BR', ['OK', 'Cancelar'], 'Reinicializar'],
    ['en', ['OK', 'Cancel'], 'Reset'],
  ])('renders the %s popup footer and header Reset', async (language, buttons, reset) => {
    await withDocumentLanguage(language, async () => {
      const wrapper = mount(Ui5P13nPopup, {
        attachTo: document.body,
        props: { id: 'pop', open: true, title: 'Settings', enableReset: true, panels: [{ key: 'columns', title: 'Fields' }] },
        slots: { 'panel-columns': () => h('div', 'columns') },
      })
      await nextTick()
      await nextTick()
      expect([...document.querySelectorAll('#pop-footer .sapMBtn')].map(button => button.textContent?.trim())).toEqual(buttons)
      expect(document.querySelector('#pop-resetBtn')?.textContent?.trim()).toBe(reset)
      wrapper.unmount()
    })
  })

  it.each([
    ['de', 'Feld', '(Alle) nicht markierte(n) ausblenden', 'Suchen'],
    ['fr', 'Zone', 'Masquer (toutes) les entrées non sélectionnées', 'Rechercher'],
    ['it', 'Campo', 'Nascondi non selezionati (tutti)', 'Cerca'],
    ['uz-UZ', 'Maydon', 'Tanlanmagan barcha maydonlarni yashirish', 'Qidirish'],
    ['en', 'Field', 'Hide (All) Unselected', 'Search'],
  ])('renders the %s selection panel texts', async (language, field, hide, search) => {
    await withDocumentLanguage(language, async () => {
      const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, showHeader: true, enableCount: true } })
      await nextTick()
      expect(wrapper.get('thead .sapMListTblHeaderCell').text()).toBe(`${field} (1/2)`)
      expect(wrapper.get('.sapMSelectionPanelFilters').text()).toContain(hide)
      expect(wrapper.get('.sapMListHdrTBar input[type="search"]').attributes('placeholder')).toBe(search)
      wrapper.unmount()
    })
  })

  it('keeps a custom field column header', async () => {
    await withDocumentLanguage('de', async () => {
      const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, fieldColumn: 'Name' } })
      await nextTick()
      expect(wrapper.get('thead .sapMListTblHeaderCell').text()).toBe('Name')
      wrapper.unmount()
    })
  })
})
