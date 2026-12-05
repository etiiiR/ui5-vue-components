import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MacroFilterBar from '../../packages/ui5-vue/src/Ui5MacroFilterBar.vue'
import { ui5MacroFilterBarMessages } from '../../packages/ui5-vue/src/ui5MacroFilterBarMessages'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'
import { useODataTableSettings } from '../../packages/ui5-vue/src/useODataTableSettings'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

const active: ODataControlDescriptor = { key: 'Active', path: 'Active', label: 'Active', edmType: 'Edm.Boolean' }
const name: ODataControlDescriptor = { key: 'Name', path: 'Name', label: 'Name', edmType: 'Edm.String', filterRequired: true }

describe('macro filter bar message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5MacroFilterBarMessages)
  })
})

describe('macro filter bar follows the document language', () => {
  it.each([
    ['de', ['Alle', 'Ja', 'Nein'], 'Suchen'],
    ['fr', ['Tout', 'Oui', 'Non'], 'Rechercher'],
    ['it', ['Tutto', 'Sì', 'No'], 'Cerca'],
    ['en', ['All', 'Yes', 'No'], 'Search'],
  ])('renders the %s boolean filter values and search placeholder', async (language, texts, search) => {
    await withDocumentLanguage(language, async () => {
      const settings = useODataTableSettings([active])
      const wrapper = mount(Ui5MacroFilterBar, { attachTo: document.body, props: { fields: [active], settings, basicSearch: true } })
      try {
        await flushPromises()
        expect((wrapper.getComponent(Ui5Select).props('items') as Array<{ text: string }> | undefined)?.map(item => item.text)).toEqual(texts)
        expect(wrapper.get('input[type="search"]').attributes('placeholder')).toBe(search)
      }
      finally {
        wrapper.unmount()
      }
    })
  })

  it('reports the missing required filter in German', async () => {
    await withDocumentLanguage('de', async () => {
      const settings = useODataTableSettings([name])
      const wrapper = mount(Ui5MacroFilterBar, { attachTo: document.body, props: { fields: [name], settings } })
      try {
        await flushPromises()
        wrapper.vm.apply()
        await flushPromises()
        expect(document.body.textContent).toContain('Geben Sie einen Wert für diesen erforderlichen Filter ein.')
      }
      finally {
        wrapper.unmount()
      }
    })
  })
})
