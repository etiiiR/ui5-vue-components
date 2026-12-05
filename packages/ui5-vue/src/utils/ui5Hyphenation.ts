import hyphenopolyWasmUrl from 'hyphenopoly/min/hyphenEngine.wasm?url'
import patternBgUrl from 'hyphenopoly/min/patterns/bg.hpb?url'
import patternCaUrl from 'hyphenopoly/min/patterns/ca.hpb?url'
import patternDaUrl from 'hyphenopoly/min/patterns/da.hpb?url'
import patternDeUrl from 'hyphenopoly/min/patterns/de.hpb?url'
import patternElMonotonUrl from 'hyphenopoly/min/patterns/el-monoton.hpb?url'
import patternEnUsUrl from 'hyphenopoly/min/patterns/en-us.hpb?url'
import patternEsUrl from 'hyphenopoly/min/patterns/es.hpb?url'
import patternEtUrl from 'hyphenopoly/min/patterns/et.hpb?url'
import patternFiUrl from 'hyphenopoly/min/patterns/fi.hpb?url'
import patternFrUrl from 'hyphenopoly/min/patterns/fr.hpb?url'
import patternHiUrl from 'hyphenopoly/min/patterns/hi.hpb?url'
import patternHrUrl from 'hyphenopoly/min/patterns/hr.hpb?url'
import patternHuUrl from 'hyphenopoly/min/patterns/hu.hpb?url'
import patternItUrl from 'hyphenopoly/min/patterns/it.hpb?url'
import patternLtUrl from 'hyphenopoly/min/patterns/lt.hpb?url'
import patternNbNoUrl from 'hyphenopoly/min/patterns/nb-no.hpb?url'
import patternNlUrl from 'hyphenopoly/min/patterns/nl.hpb?url'
import patternPtUrl from 'hyphenopoly/min/patterns/pt.hpb?url'
import patternRuUrl from 'hyphenopoly/min/patterns/ru.hpb?url'
import patternSlUrl from 'hyphenopoly/min/patterns/sl.hpb?url'
import patternSvUrl from 'hyphenopoly/min/patterns/sv.hpb?url'
import patternThUrl from 'hyphenopoly/min/patterns/th.hpb?url'
import patternTrUrl from 'hyphenopoly/min/patterns/tr.hpb?url'
import patternUkUrl from 'hyphenopoly/min/patterns/uk.hpb?url'

import { createHyphenationEngine } from './ui5HyphenationEngine'

const patternUrls: Record<string, string> = {
  'bg': patternBgUrl,
  'ca': patternCaUrl,
  'da': patternDaUrl,
  'de': patternDeUrl,
  'el-monoton': patternElMonotonUrl,
  'en-us': patternEnUsUrl,
  'et': patternEtUrl,
  'es': patternEsUrl,
  'fi': patternFiUrl,
  'fr': patternFrUrl,
  'hr': patternHrUrl,
  'hi': patternHiUrl,
  'hu': patternHuUrl,
  'it': patternItUrl,
  'lt': patternLtUrl,
  'nb-no': patternNbNoUrl,
  'nl': patternNlUrl,
  'pt': patternPtUrl,
  'ru': patternRuUrl,
  'sl': patternSlUrl,
  'sv': patternSvUrl,
  'th': patternThUrl,
  'tr': patternTrUrl,
  'uk': patternUkUrl,
}

type Hyphenator = (text: string) => string
const hyphenators = new Map<string, Promise<Hyphenator>>()
let wasmEngine: Promise<WebAssembly.Module | undefined> | undefined

export function resolveHyphenationLanguage(locale: string | undefined): string | null {
  const languageTag = locale?.trim().toLowerCase().replaceAll('_', '-')
  if (!languageTag)
    return null

  const language = languageTag.split('-')[0]
  const pattern = language === 'en'
    ? 'en-us'
    : language === 'nb' || language === 'no'
      ? 'nb-no'
      : language === 'el'
        ? 'el-monoton'
        : language

  return pattern && Object.hasOwn(patternUrls, pattern) ? pattern : null
}

export function getHyphenationLocale(): string {
  if (typeof navigator === 'undefined')
    return ''
  return navigator.language || navigator.languages?.[0] || ''
}

async function readBinary(url: string): Promise<ArrayBuffer> {
  // A packed library can inline the assets. Decode them without a request to a data URL.
  const inline = /^data:[^;,]+;base64,(.+)$/.exec(url)?.[1]
  if (inline)
    return Uint8Array.from(atob(inline), character => character.charCodeAt(0)).buffer

  const response = await fetch(url)
  if (!response.ok)
    throw new Error(`Unable to load hyphenation data (HTTP ${response.status})`)
  return response.arrayBuffer()
}

async function loadWasmEngine(): Promise<WebAssembly.Module | undefined> {
  if (typeof WebAssembly === 'undefined')
    return undefined
  const bytes = await readBinary(hyphenopolyWasmUrl)
  // Some browsers expose WebAssembly while policy disables compilation.
  if (!WebAssembly.validate(bytes))
    return undefined
  try {
    return await WebAssembly.compile(bytes)
  }
  catch {
    return undefined
  }
}

function loadLanguage(language: string): Promise<Hyphenator> {
  const existing = hyphenators.get(language)
  if (existing)
    return existing

  wasmEngine ??= loadWasmEngine().catch((error: unknown) => {
    wasmEngine = undefined
    throw error
  })
  const initialized = Promise.all([readBinary(patternUrls[language]!), wasmEngine])
    .then(([pattern, engine]) => createHyphenationEngine(pattern, engine))
    .catch((error: unknown) => {
      hyphenators.delete(language)
      throw error
    })
  hyphenators.set(language, initialized)
  return initialized
}

const nativeHyphenation = new Map<string, boolean>()
/**
 * Hyphenation#canUseNativeHyphenation: the browser hyphenates `language` itself when a long word in a narrow
 * `hyphens: auto` box wraps onto more lines than without hyphenation. Without layout (SSR, jsdom) this is false.
 */
export function canUseNativeHyphenation(locale = getHyphenationLocale()): boolean {
  const language = locale?.trim().toLowerCase().replaceAll('_', '-').split('-')[0]
  if (!language || typeof document === 'undefined' || !document.body)
    return false
  const cached = nativeHyphenation.get(language)
  if (cached !== undefined)
    return cached
  const probe = (hyphens: string) => {
    const element = document.createElement('div')
    element.lang = language
    element.textContent = 'antidisestablishmentarianism'
    Object.assign(element.style, { position: 'absolute', visibility: 'hidden', width: '48px', fontSize: '20px', wordBreak: 'normal', hyphens })
    document.body.append(element)
    const height = element.offsetHeight
    element.remove()
    return height
  }
  const supported = probe('auto') > probe('manual')
  nativeHyphenation.set(language, supported)
  return supported
}

export async function hyphenateUi5Text(text: string, locale = getHyphenationLocale()): Promise<string> {
  const language = resolveHyphenationLanguage(locale)
  if (!text || !language || typeof document === 'undefined' || canUseNativeHyphenation(locale))
    return text

  try {
    const hyphenate = await loadLanguage(language)
    return hyphenate(text)
  }
  catch (error) {
    console.warn(`[UI5 Hyphenation] Unable to hyphenate ${language}`, error)
    return text
  }
}

export function usesNativeHyphenation(locale = getHyphenationLocale()): boolean {
  return resolveHyphenationLanguage(locale) === null
}
