import { describe, expect, it } from 'vitest'
import { ui5FeedListItemActionsMessages as bundles } from '../../packages/ui5-vue/src/ui5FeedListItemActionsMessages'

const languages = ['en', 'de', 'fr', 'it'] as const
const placeholders = (text: string) => [...text.matchAll(/\{(\d+)\}/g)].map(match => match[1]).sort()

describe('ui5FeedListItemActionsMessages', () => {
  it('provides the same keys in all four languages without empty strings', () => {
    const keys = Object.keys(bundles.en).sort()
    for (const language of languages) {
      expect(Object.keys(bundles[language]).sort()).toEqual(keys)
      for (const value of Object.values(bundles[language]))
        expect(value.trim()).not.toBe('')
    }
  })

  it('keeps the same {n} placeholders in every language', () => {
    for (const key of Object.keys(bundles.en) as Array<keyof typeof bundles.en>) {
      for (const language of languages)
        expect(placeholders(bundles[language][key])).toEqual(placeholders(bundles.en[key]))
    }
  })
})
