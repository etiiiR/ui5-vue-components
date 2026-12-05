import { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const sourceDirectory = new URL('../licenses/hyphenopoly-pattern-sources/', import.meta.url)
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const manifest = JSON.parse(await readFile(new URL('manifest.json', sourceDirectory), 'utf8'))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

const outputHashes = new Set()
for (const file of await readdir(dist, { recursive: true })) {
  if (file.endsWith('.hpb')) {
    outputHashes.add(sha256(await readFile(join(dist, file))))
  }
  else if (file.endsWith('.js')) {
    const script = await readFile(join(dist, file), 'utf8')
    // Vite's library build can inline HPB data instead of emitting .hpb files.
    for (const [, base64] of script.matchAll(/data:[^;"']+;base64,(aHBiA[\w+/=]+)/g))
      outputHashes.add(sha256(Buffer.from(base64, 'base64')))
  }
}

const temp = await mkdtemp(join(tmpdir(), 'ui5-hpb-'))
try {
  const converter = await readFile(new URL('tex2hpb.cjs.txt', sourceDirectory))
  if (sha256(converter) !== manifest.converterSha256)
    throw new Error('The pinned Hyphenopoly converter changed')
  await writeFile(join(temp, 'tex2hpb.cjs'), converter)

  for (const [locale, { minima, sha256: expectedHash, sources }] of Object.entries(manifest.patterns)) {
    const prefix = `hyph-${locale}`
    for (const [name, expectedSourceHash] of Object.entries(sources)) {
      const bytes = await readFile(new URL(name, sourceDirectory))
      if (sha256(bytes) !== expectedSourceHash)
        throw new Error(`The checked-in source changed: ${name}`)
      const contents = name.endsWith('.pat.txt') ? Buffer.concat([Buffer.from(`${minima.join('')}\n`), bytes]) : bytes
      await writeFile(join(temp, name), contents)
    }

    const inputs = ['lic', 'chr', 'pat', 'hyp'].map(suffix => `${prefix}.${suffix}.txt`)
    await execute(process.execPath, ['tex2hpb.cjs', ...inputs, prefix], { cwd: temp })
    const rebuilt = await readFile(join(temp, `${prefix}.hpb`))
    if (sha256(rebuilt) !== expectedHash || !outputHashes.has(expectedHash))
      throw new Error(`The distributed ${locale} hyphenation data does not match its source`)
  }
}
finally {
  await rm(temp, { recursive: true, force: true })
}

console.log(`Rebuilt and verified ${Object.keys(manifest.patterns).length} distributed Hyphenopoly patterns.`)
