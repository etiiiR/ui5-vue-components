import { readFile, writeFile } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const source = await readFile(new URL('packages/ui5-vue/src/utils/ui5Hyphenation.ts', root), 'utf8')
const version = JSON.parse(await readFile(new URL('node_modules/hyphenopoly/package.json', root), 'utf8')).version
const patternNames = [...new Set([...source.matchAll(/hyphenopoly\/min\/patterns\/([\w-]+\.hpb)\?url/g)].map(match => match[1]))].sort()
if (!patternNames.length)
  throw new Error('No bundled Hyphenopoly patterns found')

const sections = []
for (const name of patternNames) {
  const bytes = await readFile(new URL(`node_modules/hyphenopoly/min/patterns/${name}`, root))
  // The HPB 2.x converter places the license after its eight 32-bit header
  // fields and records the following section's byte offset in the second field.
  const end = bytes.readUInt32LE(4)
  if (bytes.toString('ascii', 0, 3) !== 'hpb' || end <= 32 || end >= bytes.length)
    throw new Error(`Invalid license section in ${name}`)
  const license = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(32, end)).replace(/\0+$/, '')
  if (!license.trim())
    throw new Error(`Missing embedded notice in ${name}`)
  sections.push(`=== ${name} ===\n\n${license.trimEnd()}`)
}
await writeFile(new URL('licenses/HYPHENOPOLY-PATTERNS.txt', root), `License notices embedded in the bundled Hyphenopoly ${version} pattern files.\n\n${sections.join('\n\n')}\n`)
