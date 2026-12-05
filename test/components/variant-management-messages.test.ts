import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Ui5VariantManagement from '../../packages/ui5-vue/src/Ui5VariantManagement.vue'
import { ui5VariantManagementMessages } from '../../packages/ui5-vue/src/ui5VariantManagementMessages'

const placeholders = (text: string) => [...new Set(text.match(/\{\d+\}/g) ?? [])].sort()
const items = [
  { key: 'standard', title: 'Standard', favorite: true },
  { key: 'personal', title: 'My View', favorite: true, changeable: true },
]

describe('ui5VariantManagementMessages', () => {
  const languages = ['en', 'de', 'fr', 'it'] as const
  const keys = Object.keys(ui5VariantManagementMessages.en).sort()

  it.each(languages)('%s has the same keys as English and no empty text', (language) => {
    expect(Object.keys(ui5VariantManagementMessages[language]).sort()).toEqual(keys)
    for (const text of Object.values(ui5VariantManagementMessages[language]))
      expect(text.trim()).not.toBe('')
  })

  it.each(languages)('%s uses the same placeholders as English', (language) => {
    const bundle: Record<string, string> = ui5VariantManagementMessages[language]
    for (const key of keys)
      expect(placeholders(bundle[key]!), key).toEqual(placeholders(ui5VariantManagementMessages.en[key as keyof typeof ui5VariantManagementMessages.en]))
  })
})

describe('ui5VariantManagement language', () => {
  afterEach(() => {
    document.documentElement.lang = ''
    document.body.innerHTML = ''
  })

  it.each([
    ['en', 'Select View', 'Manage Views'],
    ['de', 'Ansicht auswählen', 'Ansichten verwalten'],
    ['fr', 'Sélectionner la vue', 'Gérer les vues'],
    ['it', 'Seleziona view', 'Gestisci views'],
  ])('renders the %s texts', async (language, tooltip, manageTitle) => {
    document.documentElement.lang = language
    const wrapper = mount(Ui5VariantManagement, { props: { id: `vm-lang-${language}`, items, selectedKey: 'standard' }, attachTo: document.body })
    const api = wrapper.vm as unknown as { openManagementDialog: () => void }
    expect(wrapper.find('button').attributes('title') ?? wrapper.html()).toContain(tooltip)
    api.openManagementDialog()
    await wrapper.vm.$nextTick()
    expect(document.body.textContent).toContain(manageTitle)
    wrapper.unmount()
  })
})
