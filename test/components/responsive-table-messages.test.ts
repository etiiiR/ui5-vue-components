import { describe, expect, it } from 'vitest'
import { getUi5ResponsiveTableRoleDescription, ui5ResponsiveTableMessages } from '../../packages/ui5-vue/src/ui5ResponsiveTableMessages'
import { expectConsistentMessageBundle } from '../helpers/messageBundleChecks'

describe('responsive table message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5ResponsiveTableMessages)
  })

  it('resolves the role description of the language and falls back to English', () => {
    expect(getUi5ResponsiveTableRoleDescription('en-US')).toBe('Responsive Table')
    expect(getUi5ResponsiveTableRoleDescription('de-CH')).toBe('Responsive Tabelle')
    expect(getUi5ResponsiveTableRoleDescription('fr')).toBe('Table réactive')
    expect(getUi5ResponsiveTableRoleDescription('it_IT')).toBe('Tabella reattiva')
    expect(getUi5ResponsiveTableRoleDescription('es')).toBe('Responsive Table')
  })
})
