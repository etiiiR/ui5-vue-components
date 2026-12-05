import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const source = new URL('../node_modules/hyphenopoly/min/hyphenEngine.asm.js', import.meta.url)
const output = new URL('../assets/hyphenopoly/', import.meta.url)
const bytes = await readFile(source)
const digest = createHash('sha256').update(bytes).digest('hex')
if (digest !== '13b0d414ce3fbadfe9dd2b7abda4b330de5f1b9737cbe59dc70c521de944f1e8')
  throw new Error('The Hyphenopoly 2.6.1 asm.js engine differs from the reviewed input')
await mkdir(output, { recursive: true })
await writeFile(new URL('hyphenEngine.asm.js', output), `${bytes.toString('utf8').trimEnd()}\n\n// Modified for Vue UI5: expose the engine as an ES module.\nexport { asmHyphenEngine }\n`)
