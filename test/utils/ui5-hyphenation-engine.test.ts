// @vitest-environment node
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { createHyphenationEngine } from '../../packages/ui5-vue/src/utils/ui5HyphenationEngine'

const resolve = createRequire(import.meta.url).resolve
async function readBinary(file: string) {
  return new Uint8Array(await readFile(resolve(`hyphenopoly/min/${file}`))).buffer
}

describe('hyphenation fallback engine', () => {
  it('loads two languages with the same WebAssembly module and keeps their patterns separate', async () => {
    const wasm = await WebAssembly.compile(await readBinary('hyphenEngine.wasm'))
    const [english, turkish] = await Promise.all([
      readBinary('patterns/en-us.hpb').then(pattern => createHyphenationEngine(pattern, wasm)),
      readBinary('patterns/tr.hpb').then(pattern => createHyphenationEngine(pattern, wasm)),
    ])
    expect(english('internationalization')).toBe('inter\u00ADna\u00ADtion\u00ADal\u00ADiza\u00ADtion')
    expect(turkish('uluslararası')).toBe('ulus\u00ADla\u00ADra\u00ADrası')
    expect(english('internationalization')).toBe('inter\u00ADna\u00ADtion\u00ADal\u00ADiza\u00ADtion')
  })

  it('produces the same soft hyphens and compound break opportunities with asm.js', async () => {
    const pattern = await readBinary('patterns/en-us.hpb')
    const wasm = await WebAssembly.compile(await readBinary('hyphenEngine.wasm'))
    const [webAssembly, asm] = await Promise.all([
      createHyphenationEngine(pattern, wasm),
      createHyphenationEngine(pattern, undefined),
    ])
    const text = 'internationalization-standardization'
    expect(asm(text)).toBe(webAssembly(text))
    expect(asm(text)).toContain('-\u200B')
  })

  it('rejects truncated HPB headers', async () => {
    await expect(createHyphenationEngine(new ArrayBuffer(16), undefined)).rejects.toThrow('header is incomplete')
  })
})
