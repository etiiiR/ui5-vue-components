import { afterEach, describe, expect, it, vi } from 'vitest'
import { canUseNativeHyphenation, hyphenateUi5Text } from '../../packages/ui5-vue/src/utils/ui5Hyphenation'

describe('hyphenation#canUseNativeHyphenation', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses CSS hyphenation when a hyphens:auto probe wraps onto more lines, and keeps the text unchanged', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.style.hyphens === 'auto' ? 72 : 24
    })
    expect(canUseNativeHyphenation('fr')).toBe(true)
    await expect(hyphenateUi5Text('internationalization', 'fr')).resolves.toBe('internationalization')
  })

  it('is false without layout (jsdom measures 0)', () => {
    expect(canUseNativeHyphenation('de')).toBe(false)
  })
})
