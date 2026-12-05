import { createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MacroTable from '../../packages/ui5-vue/src/Ui5MacroTable.vue'
import { ui5MacroTableMessages } from '../../packages/ui5-vue/src/ui5MacroTableMessages'
import metadataXml from '../fixtures/cap-planning-v4.metadata.xml?raw'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

describe('macro table message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5MacroTableMessages)
  })
})

describe('macro table follows the document language', () => {
  function mountTable(renderer: 'grid' | 'responsive', props: Record<string, unknown> = {}) {
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource) => {
        const url = new URL(String(resource))
        return url.pathname.endsWith('/$metadata') ? new Response(metadataXml) : Response.json({ value: [] })
      },
    })
    return mount(Ui5MacroTable, {
      attachTo: document.body,
      props: { renderer, model, metadata: { version: 4, model, path: '/Kategorien' }, path: '/Kategorien', rowKey: 'KategorieId', title: 'Kategorien', resultSearch: null, ...props },
    })
  }

  it.each([
    ['de', 'Suchen wir nach Ergebnissen', ['Filter', 'Sortieren', 'Spalten', 'CSV herunterladen']],
    ['fr', 'Essayons d\'obtenir quelques résultats.', ['Filtrer', 'Trier', 'Colonnes', 'Télécharger le CSV']],
    ['it', 'Vediamo qualche risultato', ['Filtra', 'Classifica', 'Colonne', 'Scarica CSV']],
    ['en', 'Let’s get some results', ['Filter', 'Sort', 'Columns', 'Download CSV']],
  ])('renders the %s BeforeSearch illustrated message and toolbar tooltips', async (language, deferred, tooltips) => {
    for (const renderer of ['grid', 'responsive'] as const) {
      await withDocumentLanguage(language, async () => {
        const wrapper = mountTable(renderer)
        try {
          await flushPromises()
          // The illustrated message keeps the last two title words together with a no-break space.
          expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain(deferred)
          const titles = wrapper.findAll('[title]').map(element => element.attributes('title'))
          for (const tooltip of tooltips)
            expect(titles, `${language} ${renderer}`).toContain(tooltip)
        }
        finally {
          wrapper.unmount()
        }
      })
    }
  })

  it('keeps a custom deferredSearchText', async () => {
    await withDocumentLanguage('de', async () => {
      const wrapper = mountTable('grid', { deferredSearchText: 'Eigener Text' })
      try {
        await flushPromises()
        expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Eigener Text')
      }
      finally {
        wrapper.unmount()
      }
    })
  })
})
