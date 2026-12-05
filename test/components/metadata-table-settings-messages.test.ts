import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5MetadataTableSettings from '../../packages/ui5-vue/src/Ui5MetadataTableSettings.vue'
import { ui5MetadataTableSettingsMessages } from '../../packages/ui5-vue/src/ui5MetadataTableSettingsMessages'
import { useODataTableSettings } from '../../packages/ui5-vue/src/useODataTableSettings'

const placeholders = (text: string) => [...new Set(text.match(/\{\d+\}/g) ?? [])].sort()

describe('ui5MetadataTableSettingsMessages', () => {
  const languages = ['en', 'de', 'fr', 'it'] as const
  const keys = Object.keys(ui5MetadataTableSettingsMessages.en).sort()

  it.each(languages)('%s has the same keys as English and no empty text', (language) => {
    expect(Object.keys(ui5MetadataTableSettingsMessages[language]).sort()).toEqual(keys)
    for (const text of Object.values(ui5MetadataTableSettingsMessages[language]))
      expect(text.trim()).not.toBe('')
  })

  it.each(languages)('%s uses the same placeholders as English', (language) => {
    const bundle: Record<string, string> = ui5MetadataTableSettingsMessages[language]
    const english: Record<string, string> = ui5MetadataTableSettingsMessages.en
    for (const key of keys)
      expect(placeholders(bundle[key]!), key).toEqual(placeholders(english[key]!))
  })
})

describe('ui5MetadataTableSettings language', () => {
  afterEach(() => {
    document.documentElement.lang = ''
    document.body.innerHTML = ''
  })

  it.each([
    ['en', 'View Settings', 'Reset'],
    ['de', 'Ansichtseinstellungen', 'Zurücksetzen'],
    ['fr', 'Options d\'affichage', 'Réinitialiser'],
    ['it', 'Impostazioni view', 'Resetta'],
  ])('renders the %s View Settings dialog', async (language, title, reset) => {
    document.documentElement.lang = language
    const fields = [{ key: 'name', path: 'Name', label: 'Name' }]
    const settings = useODataTableSettings(fields)
    const wrapper = mount(Ui5MetadataTableSettings, { props: { settings }, attachTo: document.body })
    ;(wrapper.vm as unknown as { openColumns: () => void }).openColumns()
    await nextTick()
    await nextTick()
    expect(document.body.textContent).toContain(title)
    expect(document.body.textContent).toContain(reset)
    wrapper.unmount()
  })
})
