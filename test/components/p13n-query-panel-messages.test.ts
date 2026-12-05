import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5P13nGroupPanel from '../../packages/ui5-vue/src/Ui5P13nGroupPanel.vue'
import Ui5P13nSortPanel from '../../packages/ui5-vue/src/Ui5P13nSortPanel.vue'

const sortItems = [{ name: 'a', label: 'Alpha', sorted: true, descending: false }, { name: 'b', label: 'Beta' }]
const groupItems = [{ name: 'a', label: 'Alpha', grouped: true, showIfGrouped: true }, { name: 'b', label: 'Beta' }]

describe('p13n sort and group panel texts follow the document language', () => {
  const previous = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = previous
  })

  it.each([
    ['en', 'Sort By', 'Group By'],
    ['de', 'Sortieren nach', 'Gruppieren nach'],
    ['fr', 'Trier par', 'Regrouper par'],
    ['it', 'Classifica in base a', 'Raggruppa in base a'],
  ])('uses the SAP placeholders in %s', async (language, sortBy, groupBy) => {
    document.documentElement.lang = language
    const sort = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems } })
    const group = mount(Ui5P13nGroupPanel, { props: { id: 'g', items: groupItems } })
    await flushPromises()

    expect(sort.find('li.sapMCLI input').attributes('placeholder')).toBe(sortBy)
    expect(group.find('li.sapMCLI input').attributes('placeholder')).toBe(groupBy)
    sort.unmount()
    group.unmount()
  })

  it('lets an explicit placeholder win', async () => {
    document.documentElement.lang = 'de'
    const sort = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems, placeholder: 'Custom' } })
    await flushPromises()

    expect(sort.find('li.sapMCLI input').attributes('placeholder')).toBe('Custom')
    sort.unmount()
  })

  it('translates the remove tooltips of both panels', async () => {
    document.documentElement.lang = 'de'
    const sort = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems } })
    const group = mount(Ui5P13nGroupPanel, { props: { id: 'g', items: groupItems } })
    await flushPromises()

    expect(sort.html()).toContain('Sortierkriterium entfernen')
    expect(group.html()).toContain('Gruppierungskriterium entfernen')
    sort.unmount()
    group.unmount()
  })

  it('translates the ascending and descending buttons too', async () => {
    document.documentElement.lang = 'de'
    const sort = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems } })
    await flushPromises()

    const titles = sort.find('li.sapMCLI').findAll('.sapMSegBBtn').map(button => button.attributes('title'))
    expect(titles).toEqual(['Aufsteigend sortieren', 'Absteigend sortieren'])
    sort.unmount()
  })

  it('translates an existing sort row without changing its selected order', async () => {
    document.documentElement.lang = 'en'
    const wrapper = mount(Ui5P13nSortPanel, { props: { items: sortItems } })
    try {
      const sortRow = wrapper.get('li.sapMCLI')
      expect(sortRow.get('[aria-selected="true"]').attributes('title')).toBe('Sort Ascending')
      document.documentElement.lang = 'pt-BR'
      await vi.waitFor(() => expect(sortRow.get('input').attributes('placeholder')).toBe('Ordenar por'))
      expect(sortRow.get('[aria-selected="true"]').attributes('title')).toBe('Ordenar em ordem crescente')
      expect(sortRow.html()).toContain('Remover critério de ordenação')
      expect(wrapper.emitted('change')).toBeUndefined()
    }
    finally {
      wrapper.unmount()
    }
  })
})
