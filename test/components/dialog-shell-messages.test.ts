import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Ui5Dialog from '../../packages/ui5-vue/src/Ui5Dialog.vue'
import { ui5DialogMessages } from '../../packages/ui5-vue/src/ui5DialogMessages'
import Ui5Shell from '../../packages/ui5-vue/src/Ui5Shell.vue'
import { ui5ShellMessages } from '../../packages/ui5-vue/src/ui5ShellMessages'

function placeholders(text: string) {
  return [...text.matchAll(/\{(\d+)\}/g)].map(match => match[1]).sort()
}

describe.each([
  ['ui5DialogMessages', ui5DialogMessages],
  ['ui5ShellMessages', ui5ShellMessages],
] as const)('%s', (_name, bundles) => {
  const keys = Object.keys(bundles.en).sort()

  it.each(['de', 'fr', 'it'] as const)('%s has exactly the English keys, no empty text and the same placeholders', (language) => {
    const bundle = bundles[language] as Record<string, string>
    const english = bundles.en as Record<string, string>
    expect(Object.keys(bundle).sort()).toEqual(keys)
    for (const key of keys) {
      expect(bundle[key]!.trim(), `${language}.${key}`).not.toBe('')
      expect(placeholders(bundle[key]!), `${language}.${key}`).toEqual(placeholders(english[key]!))
    }
  })

  it('keeps the Swiss spelling without the letter ß', () => {
    expect(JSON.stringify(bundles.de)).not.toContain('ß')
  })
})

describe('dialog and Shell language', () => {
  const original = document.documentElement.lang
  afterEach(() => {
    document.documentElement.lang = original
    document.body.innerHTML = ''
  })

  it.each([
    ['en', 'Maximize', 'Log out'],
    ['de', 'Maximieren', 'Abmelden'],
    ['fr', 'Agrandir', 'Fermeture de session'],
    ['it', 'Ingrandisci', 'Esegui logout'],
  ])('renders %s texts', async (language, maximize, logout) => {
    document.documentElement.lang = language
    const dialog = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'i18n-dialog', title: 'Title', open: true, showFullScreenButton: true } })
    await flushPromises()
    expect(document.querySelector('#i18n-dialog-fullscreen')?.getAttribute('aria-label')).toBe(maximize)
    dialog.unmount()

    const shell = mount(Ui5Shell, { props: { id: 'i18n-shell', showLogout: true } })
    expect(shell.get('#i18n-shell-logout').text()).toBe(logout)
    shell.unmount()
  })
})
