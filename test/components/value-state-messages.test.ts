import { describe, expect, it } from 'vitest'
import { getUi5ValueStateMessage, ui5ValueStateMessages } from '../../packages/ui5-vue/src/ui5ValueStateMessages'
import { expectConsistentMessageBundle } from '../helpers/messageBundleChecks'

describe('value state message bundle', () => {
  it('is consistent in en, de, fr and it', () => {
    expectConsistentMessageBundle(ui5ValueStateMessages)
  })

  it('returns the message of the language and nothing for None', () => {
    expect(getUi5ValueStateMessage('Error', 'en')).toBe('Invalid entry')
    expect(getUi5ValueStateMessage('Error', 'de-CH')).toBe('Ungültige Eingabe')
    expect(getUi5ValueStateMessage('Warning', 'fr')).toBe('Avertissement émis')
    expect(getUi5ValueStateMessage('Success', 'it')).toBe('Inserimento validato correttamente')
    expect(getUi5ValueStateMessage('Information', 'es')).toBe('Informative entry')
    expect(getUi5ValueStateMessage('None', 'de')).toBe('')
  })
})
