import type { Ui5GridTableMessageKey } from '../../packages/ui5-vue/src/ui5GridTableMessages'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import { getUi5GridTableMessages } from '../../packages/ui5-vue/src/ui5GridTableMessages'
import Ui5TableColumn from '../../packages/ui5-vue/src/Ui5TableColumn.vue'
import { consumerLocales } from '../fixtures/consumerLocales'
import { withDocumentLanguage } from '../helpers/messageBundleChecks'

const menuKeys: Ui5GridTableMessageKey[] = ['TBL_FILTER', 'TBL_FILTER_ITEM', 'TBL_SORT_ASC', 'TBL_SORT_DESC', 'TBL_GROUP', 'TBL_COLUMNS', 'TBL_FREEZE', 'TBL_UNFREEZE', 'GRID_CELL_CONTEXT_MENU', 'GRID_COLUMN_MENU', 'GRID_APPLY_FILTER', 'GRID_RESIZE_COLUMN']
const placeholders = (text: string | undefined) => [...(text ?? '').matchAll(/\{\d+\}/g)].map(match => match[0]).sort()

describe('grid table menu messages', () => {
  it('provides every menu text in all app locales with the placeholders of the English text', () => {
    const english = getUi5GridTableMessages('en')
    const languages = consumerLocales
    expect(languages).toHaveLength(18)
    for (const language of languages) {
      const messages = getUi5GridTableMessages(language)
      for (const key of menuKeys) {
        expect(messages[key]?.trim(), `${language}.${key}`).toBeTruthy()
        expect(placeholders(messages[key]), `${language}.${key}`).toEqual(placeholders(english[key]))
        if (language !== 'en' && key.startsWith('GRID_'))
          expect(messages[key], `${language}.${key}`).not.toBe(english[key])
      }
    }
    expect(getUi5GridTableMessages('de-CH').TBL_SORT_ASC).toBe('Aufsteigend sortieren')
    expect(getUi5GridTableMessages('es-MX').TBL_SORT_ASC).toBe('Clasificar en orden ascendente')
    expect(getUi5GridTableMessages('xx').TBL_SORT_ASC).toBe('Sort Ascending')
  })
})

describe('grid table column menu follows the document language', () => {
  it.each([
    ['de', ['Aufsteigend sortieren', 'Absteigend sortieren', 'Filtern'], 'Spaltenmenü', 'Filter anwenden'],
    ['fr', ['Trier par ordre croissant', 'Trier par ordre décroissant', 'Filtrer'], 'Menu de colonne', 'Appliquer le filtre'],
    ['it', ['Classifica in ordine crescente', 'Classifica in ordine decrescente', 'Filtro'], 'Menu colonna', 'Applica filtro'],
    ['pt-BR', ['Ordenar em ordem crescente', 'Ordenar em ordem decrescente', 'Filtro'], 'Menu da coluna', 'Aplicar filtro'],
    ['en', ['Sort Ascending', 'Sort Descending', 'Filter'], 'Column menu', 'Apply filter'],
  ])('renders the %s menu texts', async (language, items, menuLabel, applyLabel) => {
    await withDocumentLanguage(language, async () => {
      const wrapper = mount(Ui5GridTable, {
        props: { rows: [{ Name: 'Notebook' }] },
        global: { stubs: { teleport: true } },
        slots: { default: () => h(Ui5TableColumn, { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' }) },
      })
      await nextTick()
      wrapper.get('.sapUiTableHeaderDataCell').element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }))
      await nextTick()
      expect(wrapper.findAll('.ui5-grid-table-column-menu .sapUiMnuItm').map(item => item.get('.sapUiMnuItmTxt').text())).toEqual(items)
      expect(wrapper.get('.ui5-grid-table-column-menu [role="menu"]').attributes('aria-label')).toBe(menuLabel)
      expect(wrapper.get('.ui5-grid-table-column-menu-filter-apply').attributes('aria-label')).toBe(applyLabel)
      wrapper.unmount()
    })
  })
})
