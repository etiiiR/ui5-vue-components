import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5MdcMessages } from '../../packages/ui5-vue/src/ui5MdcMessages'
import Ui5MdcValueHelp from '../../packages/ui5-vue/src/Ui5MdcValueHelp.vue'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

describe('mdc message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5MdcMessages)
  })

  it('does not use the letter ß in German', () => {
    expect(Object.values(ui5MdcMessages.de).join('')).not.toContain('ß')
  })
})

describe('mdc value help follows the document language', () => {
  it('renders the German value help paging button', async () => {
    await withDocumentLanguage('de', async () => {
      const wrapper = mount(Ui5MdcValueHelp, {
        attachTo: document.body,
        props: {
          title: 'Wertehilfe',
          open: true,
          delegate: { fetchPage: async () => ({ options: [{ key: 'a', label: 'A', value: 'a' }], next: async () => ({ options: [] }) }) },
        },
      })
      await flushPromises()
      expect([...document.querySelectorAll('button')].some(button => button.textContent?.trim() === 'Weitere')).toBe(true)
      wrapper.unmount()
    })
  })
})
