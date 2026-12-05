import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5ListBase from '../../packages/ui5-vue/src/Ui5ListBase.vue'
import { ui5ListBaseMessages } from '../../packages/ui5-vue/src/ui5ListBaseMessages'
import { expectConsistentMessageBundle, withDocumentLanguage } from '../helpers/messageBundleChecks'

describe('list base message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5ListBaseMessages)
  })
})

describe('list base follows the document language', () => {
  it.each([
    ['de', 'Ungelesen', 'Löschen'],
    ['fr', 'Non lu', 'Supprimer'],
    ['it', 'Non letto', 'Elimina'],
    ['en', 'Unread', 'Delete'],
  ])('renders the %s unread and delete texts', async (language, unread, remove) => {
    await withDocumentLanguage(language, async () => {
      const wrapper = mount(Ui5ListBase, { props: { id: 'l', mode: 'Delete', showUnread: true, items: [{ id: 'a', title: 'A', unread: true }] } })
      await nextTick()
      expect(wrapper.get('.sapMLIBUnreadIndicator').attributes('aria-label')).toBe(unread)
      expect(wrapper.get('.sapMLIBIconDel').attributes('title')).toBe(remove)
      wrapper.unmount()
    })
  })
})
