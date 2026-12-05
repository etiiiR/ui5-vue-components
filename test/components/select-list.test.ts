import type { Ui5SelectListEvent, Ui5SelectListItem, Ui5SelectListPublicApi } from '../../packages/ui5-vue/src/ui5SelectList'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5SelectList from '../../packages/ui5-vue/src/Ui5SelectList.vue'

const items: Ui5SelectListItem[] = [
  { id: 'de', key: 'de', text: 'Germany', additionalText: '+49' },
  { id: 'ch', key: 'ch', text: 'Switzerland', additionalText: '+41' },
  { id: 'off', key: 'off', text: 'Disabled', enabled: false },
  { id: 'us', key: 'us', text: 'United States', additionalText: '+1' },
]

function mountList(props: Record<string, unknown> = {}) {
  return mount(Ui5SelectList, { props: { id: 'sl', items, ...props }, attachTo: document.body })
}

describe('sap.m.SelectList', () => {
  it('renders the SelectListRenderer structure and selection states', () => {
    const wrapper = mountList({ selectedKey: 'ch' })
    expect(wrapper.classes()).toEqual(['sapMSelectList'])
    expect(wrapper.attributes()).toMatchObject({ role: 'listbox', tabindex: '0', style: 'width: auto;' })
    const rows = wrapper.findAll('li')
    expect(rows[1]!.classes()).toEqual(['sapMSelectListItemBase', 'sapMSelectListItem', 'sapMSelectListItemBaseHoverable', 'sapMSelectListItemBaseSelected'])
    expect(rows[2]!.classes()).toEqual(['sapMSelectListItemBase', 'sapMSelectListItem', 'sapMSelectListItemBaseDisabled'])
    expect(rows[1]!.attributes()).toMatchObject({ 'role': 'option', 'aria-selected': 'true', 'aria-setsize': '3', 'aria-posinset': '2', 'tabindex': '-1' })
    expect(rows[2]!.attributes('aria-posinset')).toBeUndefined()
    expect(rows[2]!.attributes('tabindex')).toBeUndefined()
    expect(rows[3]!.attributes('aria-posinset')).toBe('3')
    wrapper.unmount()
  })

  it('gives the first item the selected visual state while nothing is selected', () => {
    const wrapper = mountList()
    expect(wrapper.findAll('li')[0]!.classes()).toContain('sapMSelectListItemBaseSelected')
    expect(wrapper.findAll('li')[0]!.attributes('aria-selected')).toBe('false')
    wrapper.unmount()
  })

  it('renders secondary values as table cells with the column ratio', () => {
    const wrapper = mountList({ showSecondaryValues: true, columnRatio: '3:2' })
    expect(wrapper.classes()).toContain('sapMSelectListTableLayout')
    const row = wrapper.findAll('li')[0]!
    expect(row.classes()).toContain('sapMSelectListRow')
    expect(row.get('.sapMSelectListFirstCell').attributes('style')).toBe('width: 60%;')
    expect(row.get('.sapMSelectListLastCell').text()).toBe('+49')
    expect(row.get('.sapMSelectListLastCell').attributes('style')).toBe('width: 40%;')
    wrapper.unmount()
  })

  it('renders group headers and separators with the SAP accessibility states', () => {
    const wrapper = mount(Ui5SelectList, {
      props: {
        id: 'grp',
        items: [
          { id: 'g', type: 'Separator', text: 'Europe' },
          { id: 'de', key: 'de', text: 'Germany' },
          { id: 's', type: 'Separator', text: '' },
          { id: 'icon', key: 'i', text: 'Home', icon: 'sap-icon://home' },
        ],
      },
    })
    const [group, item, separator, iconItem] = wrapper.findAll('li')
    expect(group!.classes()).toEqual(['sapMSelectListGroupItem'])
    expect(group!.attributes()).toMatchObject({ 'role': 'group', 'aria-label': 'Europe', 'aria-roledescription': 'Group Header', 'aria-owns': 'grp-de grp-icon' })
    expect(item!.attributes('aria-posinset')).toBe('1')
    expect(separator!.classes()).toEqual(['sapMSelectListSeparatorItem'])
    expect(separator!.attributes()).toMatchObject({ 'role': 'separator', 'aria-selected': 'false', 'aria-setsize': '2' })
    expect(iconItem!.classes()).toContain('sapMSelectListItemWithIcon')
    expect(iconItem!.get('.sapMSelectListItemIcon').attributes('id')).toBe('grp-icon-icon')
  })

  it('fires itemPress for every activation and selectionChange only on change', async () => {
    const wrapper = mountList({ selectedKey: 'de' })
    await wrapper.findAll('li')[1]!.trigger('click')
    expect(wrapper.emitted('itemPress')?.[0]?.[0]).toMatchObject({ type: 'itemPress', parameters: { item: items[1] } })
    expect((wrapper.emitted('selectionChange')?.[0]?.[0] as Ui5SelectListEvent).parameters.selectedItem).toEqual(items[1])
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['ch'])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual(['ch'])

    await wrapper.findAll('li')[1]!.trigger('click')
    expect(wrapper.emitted('itemPress')).toHaveLength(2)
    expect(wrapper.emitted('selectionChange')).toHaveLength(1)

    await wrapper.findAll('li')[2]!.trigger('click')
    expect(wrapper.emitted('itemPress')).toHaveLength(2)
    await wrapper.setProps({ enabled: false })
    expect(wrapper.attributes()).toMatchObject({ 'aria-disabled': 'true', 'tabindex': '-1' })
    expect(wrapper.classes()).toContain('sapMSelectListDisabled')
    await wrapper.findAll('li')[3]!.trigger('click')
    expect(wrapper.emitted('itemPress')).toHaveLength(2)
    wrapper.unmount()
  })

  it('navigates enabled items like ItemNavigation and activates with Enter and Space', async () => {
    const wrapper = mountList({ selectedKey: 'ch' })
    const rows = () => wrapper.findAll('li')
    // Focusing the list forwards the focus to the selected item.
    ;(wrapper.element as HTMLElement).focus()
    expect(document.activeElement).toBe(rows()[1]!.element)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-activedescendant')).toBe('sl-ch')
    // Disabled items are skipped and navigation does not cycle.
    await rows()[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(rows()[3]!.element)
    await rows()[3]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(rows()[3]!.element)
    await rows()[3]!.trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(rows()[0]!.element)
    await rows()[0]!.trigger('keydown', { key: 'PageDown' })
    expect(document.activeElement).toBe(rows()[3]!.element)
    await rows()[3]!.trigger('keydown', { key: 'ArrowUp', altKey: true })
    expect(document.activeElement).toBe(rows()[3]!.element)
    await rows()[3]!.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['us'])
    await rows()[0]!.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual(['de'])
    wrapper.unmount()
  })

  it('keeps every item in the tab chain without ItemNavigation', async () => {
    const wrapper = mountList({ keyboardNavigationMode: 'None' })
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.findAll('li').map(row => row.attributes('tabindex'))).toEqual(['0', '0', undefined, '0'])
    ;(wrapper.findAll('li')[0]!.element as HTMLElement).focus()
    await wrapper.findAll('li')[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(wrapper.findAll('li')[0]!.element)
    wrapper.unmount()
  })

  it('hides disabled items and synchronizes selectedItemId and selectedItem', async () => {
    const wrapper = mountList({ hideDisabledItems: true, selectedItemId: 'us' })
    expect(wrapper.findAll('li').map(row => row.text())).toEqual(['Germany', 'Switzerland', 'United States'])
    expect(wrapper.findAll('li')[2]!.attributes('aria-selected')).toBe('true')
    await wrapper.setProps({ selectedItemId: '', selectedItem: items[0] })
    expect(wrapper.findAll('li')[0]!.attributes('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('exposes the SAP SelectList API', () => {
    const wrapper = mountList({ selectedKey: 'ch' })
    const api = wrapper.vm as unknown as Ui5SelectListPublicApi
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(api.getSelectedKey()).toBe('ch')
    expect(api.getEnabledItems().map(item => item.id)).toEqual(['de', 'ch', 'us'])
    expect(api.getSelectableItems()).toHaveLength(3)
    expect(api.findFirstEnabledItem()?.id).toBe('de')
    expect(api.findLastEnabledItem()?.id).toBe('us')
    expect(api.getItemAt(2)?.id).toBe('off')
    expect(api.getFirstItem()?.id).toBe('de')
    expect(api.getLastItem()?.id).toBe('us')
    expect(api.findItem('additionalText', '+1')?.id).toBe('us')
    expect(api.indexOfItem('us')).toBe(3)
    expect(api.isItemSelected(items[1]!)).toBe(true)
    expect(api.getForceSelection()).toBe(false)
    expect(api.getDefaultSelectedItem()).toBeNull()
    expect(api.isSelectionSynchronized()).toBe(true)
    api.clearSelection()
    expect(api.getSelectedItem()).toBeNull()
    expect(wrapper.emitted('update:selectedKey')?.at(-1)).toEqual([''])
    api.setSelectedKey('us')
    expect(api.getSelectedItemId()).toBe('us')
    expect(api.removeItem('us')?.id).toBe('us')
    expect(api.getSelectedItem()).toBeNull()
    expect(api.isA('sap.m.SelectList')).toBe(true)
    wrapper.unmount()
  })
})
