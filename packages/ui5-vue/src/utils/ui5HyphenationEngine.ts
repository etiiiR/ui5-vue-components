/*! Adapted from Hyphenopoly 2.6.1 (MIT), copyright Mathias Nater. See licenses/HYPHENOPOLY-MIT.txt. */

const wasmPageSize = 65536
const minWordLength = 6
const maxWordLength = 61
const boundary = '_'.charCodeAt(0)
const decoder = new TextDecoder('utf-16le')

interface HyphenationExports {
  convert: () => number
  hyphenate: (leftmin: number, rightmin: number) => number
}

function readPatternLayout(pattern: ArrayBuffer) {
  if (pattern.byteLength < 32)
    throw new Error('The hyphenation pattern header is incomplete')

  const header = new DataView(pattern)
  const magic = header.getUint32(0, true)
  const translateOffset = header.getUint32(4, true)
  const patternsOffset = header.getUint32(8, true)
  const patternsLength = header.getUint32(12, true)
  const leftmin = header.getUint32(16, true)
  const rightmin = header.getUint32(20, true)
  const trieEntries = header.getUint32(24, true)
  const valueStoreLength = header.getUint32(28, true)
  if (magic !== 0x01627068 || translateOffset < 32 || translateOffset >= patternsOffset || patternsOffset + patternsLength > pattern.byteLength)
    throw new Error('The hyphenation pattern does not use the expected HPB 1 layout')

  const valueStoreOffset = 1280
  const valuesEnd = valueStoreOffset + valueStoreLength
  // The engine expects the next four-byte boundary, even when valuesEnd is aligned.
  const patternTrieOffset = valuesEnd + 4 - valuesEnd % 4
  const wordOffset = patternTrieOffset + trieEntries * 4
  const hpbOffset = wordOffset + 576
  const heapPages = Math.max(32, Math.ceil((hpbOffset + pattern.byteLength) / wasmPageSize))
  if (heapPages > 256 || leftmin > maxWordLength || rightmin > maxWordLength)
    throw new Error('The hyphenation pattern exceeds the engine limits')

  return {
    heapPages,
    hpbOffset,
    leftmin: Math.max(3, leftmin),
    rightmin: Math.max(3, rightmin),
    offsets: {
      hpbPatternsOffset: hpbOffset + patternsOffset,
      hpbTranslateOffset: hpbOffset + translateOffset,
      hyphenatedWordOffset: wordOffset + 320,
      hyphenPointsOffset: wordOffset + 256,
      patternsLength,
      patternTrieOffset,
      translatedWordOffset: wordOffset + 128,
      valueStoreOffset,
      wordOffset,
    },
  }
}

export async function createHyphenationEngine(pattern: ArrayBuffer, wasm: WebAssembly.Module | undefined) {
  const { heapPages, hpbOffset, leftmin, rightmin, offsets } = readPatternLayout(pattern)
  const memory = wasm ? new WebAssembly.Memory({ initial: heapPages, maximum: 256 }) : undefined
  // asm.js requires a power-of-two heap up to 16 MiB.
  const heap = memory?.buffer ?? new ArrayBuffer(2 ** Math.ceil(Math.log2(heapPages)) * wasmPageSize)
  new Uint8Array(heap).set(new Uint8Array(pattern), hpbOffset)

  let engine: HyphenationExports
  if (wasm && memory) {
    const instance = await WebAssembly.instantiate(wasm, { env: { memory, memoryBase: 0 }, ext: offsets })
    engine = instance.exports as WebAssembly.Exports & HyphenationExports
  }
  else {
    const { asmHyphenEngine } = await import('../../../../assets/hyphenopoly/hyphenEngine.asm.js')
    engine = asmHyphenEngine({ Uint8Array, Uint16Array, Int32Array, Math }, offsets, heap)
  }

  const alphabetSize = engine.convert()
  const alphabet = decoder.decode(new Uint16Array(heap, 770, alphabetSize - 1))
  const letters = alphabet.replaceAll('-', '').replace(/[\\[\]^]/g, '\\$&')
  const words = new RegExp(`[\\w${letters}\u200C-]{${minWordLength},}`, 'gi')
  const input = new Uint16Array(heap, offsets.wordOffset, 64)
  const output = new Uint16Array(heap, offsets.hyphenatedWordOffset, 128)

  function hyphenateWord(word: string) {
    if (word.length < minWordLength || word.length > maxWordLength)
      return word
    input[0] = word.length + 2
    input[1] = boundary
    for (let index = 0; index < word.length; index++)
      input[index + 2] = word.charCodeAt(index)
    input[word.length + 2] = boundary
    return engine.hyphenate(leftmin, rightmin) === 1 ? decoder.decode(output.subarray(1, output[0]! + 1)) : word
  }

  return (text: string) => text.replace(words, word => word.split('-').map(hyphenateWord).join('-\u200B'))
}
