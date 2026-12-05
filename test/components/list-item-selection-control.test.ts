import type { Ui5ListMode } from '../../packages/ui5-vue/src/ui5ListBase'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import Ui5CustomListItem from '../../packages/ui5-vue/src/Ui5CustomListItem.vue'
import Ui5DisplayListItem from '../../packages/ui5-vue/src/Ui5DisplayListItem.vue'
import Ui5InputListItem from '../../packages/ui5-vue/src/Ui5InputListItem.vue'
import Ui5List from '../../packages/ui5-vue/src/Ui5List.vue'
import Ui5ObjectListItem from '../../packages/ui5-vue/src/Ui5ObjectListItem.vue'
import Ui5StandardListItem from '../../packages/ui5-vue/src/Ui5StandardListItem.vue'

function mountList(mode: Ui5ListMode) {
  return mount(Ui5List, {
    attachTo: document.body,
    props: { id: 'sel-list', mode },
    slots: {
      itemControls: () => [
        h(Ui5StandardListItem, { id: 'sel-standard', title: 'Standard' }),
        h(Ui5CustomListItem, { id: 'sel-custom' }, () => 'Custom'),
        h(Ui5DisplayListItem, { id: 'sel-display', label: 'Display', value: '1' }),
        h(Ui5ObjectListItem, { id: 'sel-object', title: 'Object' }),
        h(Ui5InputListItem, { id: 'sel-input', label: 'Input' }),
      ],
    },
  })
}
const ids = ['sel-standard', 'sel-custom', 'sel-display', 'sel-object', 'sel-input']

describe('listItemBaseRenderer#renderMode for slotted items', () => {
  it('renders a leading CheckBox in MultiSelect mode for every list item type', async () => {
    const wrapper = mountList('MultiSelect')
    await flushPromises()
    for (const id of ids) {
      const control = document.getElementById(`${id}-selectMulti`)
      expect(control?.classList, id).toContain('sapMLIBSelectM')
      // Rendered before the item content.
      expect(control?.nextElementSibling?.classList.contains('sapMLIBContent') || control?.parentElement?.id === id, id).toBe(true)
    }
    wrapper.unmount()
  })

  it('renders RadioButtons before (SingleSelectLeft) or after (SingleSelect) the content and selects through them', async () => {
    const left = mountList('SingleSelectLeft')
    await flushPromises()
    for (const id of ids)
      expect(document.getElementById(`${id}-selectSingle`)?.classList, id).toContain('sapMLIBSelectS')
    document.querySelector<HTMLElement>('#sel-display-selectSingle')!.click()
    await flushPromises()
    expect(document.getElementById('sel-display')?.classList).toContain('sapMLIBSelected')
    left.unmount()

    const right = mountList('SingleSelect')
    await flushPromises()
    const radio = document.getElementById('sel-standard-selectSingle')!
    expect(document.getElementById('sel-standard')!.lastElementChild).toBe(radio)
    right.unmount()

    const none = mountList('None')
    await flushPromises()
    expect(document.querySelector('.sapMLIBSelectS, .sapMLIBSelectM')).toBeNull()
    none.unmount()
  })

  it('renders the trailing -imgDel delete Button in Delete mode and fires the list delete event', async () => {
    const wrapper = mountList('Delete')
    await flushPromises()
    for (const id of ids)
      expect(document.getElementById(`${id}-imgDel`)?.classList, id).toContain('sapMLIBIconDel')
    expect(document.getElementById('sel-object-imgDel')?.getAttribute('title')).toBe('Delete')
    document.getElementById('sel-object-imgDel')!.click()
    await flushPromises()
    const event = wrapper.emitted('delete')?.[0]?.[0] as { parameters: { listItem: { getId: () => string } } }
    expect(event.parameters.listItem.getId()).toBe('sel-object')
    wrapper.unmount()
  })
})
