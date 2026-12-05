import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'
import { expect } from 'vitest'

export const messageLanguages = ['en', 'de', 'fr', 'it'] as const

const placeholders = (text: string) => [...text.matchAll(/\{\d+\}/g)].map(match => match[0]).sort()

/** The four languages have the same keys, no empty text and the placeholders of the English text. */
export function expectConsistentMessageBundle<Key extends string>(bundles: Ui5MessageBundles<Key>) {
  const keys = Object.keys(bundles.en).sort() as Key[]
  expect(keys.length).toBeGreaterThan(0)
  for (const language of messageLanguages) {
    expect(Object.keys(bundles[language]).sort(), language).toEqual(keys)
    for (const key of keys) {
      const text = bundles[language][key]
      expect(text.trim(), `${language}.${key}`).not.toBe('')
      expect(placeholders(text), `${language}.${key}`).toEqual(placeholders(bundles.en[key]))
    }
  }
}

/** Runs `run` with `<html lang>` set to `language` and restores the previous language afterwards. */
export async function withDocumentLanguage<Result>(language: string, run: () => Promise<Result> | Result): Promise<Result> {
  const previous = document.documentElement.lang
  document.documentElement.lang = language
  try {
    return await run()
  }
  finally {
    document.documentElement.lang = previous
  }
}
