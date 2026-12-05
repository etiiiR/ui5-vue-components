import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const version = '11.35.1'
const source = `https://registry.npmjs.org/@sap-theming/theming-base-content/-/theming-base-content-${version}.tgz`
const archiveIntegrity = 'D2Z9sSlUO8FGHO5RZh70Jr1VsHrWxpbxCPK9gXqOP+dD27hzufSll8HCXRddi30uJmQ/oBQchCef0DKWSD/e8g=='
const destination = new URL('../assets/openui5-horizon/fonts/', import.meta.url)
const notices = new URL('../licenses/', import.meta.url)
const families = [
  ['72', '72full', '72-Regular', 400],
  ['72', '72full', '72-Light', 300],
  ['72', '72full', '72-SemiboldDuplex', 600],
  ['72', '72full', '72-Bold', 700],
  ['72', '72full', '72-Black', 900],
  ['72Mono', '72Monofull', '72Mono-Regular', 400],
  ['72Mono', '72Monofull', '72Mono-Bold', 700],
]
const aliases = [
  ['72-Bold', '72-Boldfull', '72-Bold', 400],
  ['72-Light', '72-Lightfull', '72-Light', 300],
  ['72-SemiboldDuplex', '72-SemiboldDuplexfull', '72-SemiboldDuplex', 400],
  ['72Black', '72Blackfull', '72-Black', 400],
  ['72Mono-Bold', '72Mono-Boldfull', '72Mono-Bold', 400],
]
const faces = [...families, ...aliases].flatMap(([family, extended, stem, weight]) => [
  { family, filename: `${stem}.woff2`, weight },
  { family: extended, filename: `${stem}-full.woff2`, weight },
])

const input = process.argv[2]
const archive = input ? await readFile(input) : new Uint8Array(await (await fetch(source)).arrayBuffer())
if (createHash('sha512').update(archive).digest('base64') !== archiveIntegrity)
  throw new Error(`SAP Theming Base Content ${version} archive failed integrity verification`)

const temp = await mkdtemp(join(tmpdir(), 'ui5-horizon-fonts-'))
try {
  const filename = join(temp, 'content.tgz')
  await writeFile(filename, archive)
  const { stdout: license } = await execute('tar', ['-xOzf', filename, 'package/LICENSE.txt'], { encoding: 'buffer' })
  const hashes = {}
  for (const font of new Set(faces.map(face => face.filename))) {
    const entry = `package/content/Base/baseLib/baseTheme/fonts/${font}`
    const { stdout: data } = await execute('tar', ['-xOzf', filename, entry], { encoding: 'buffer' })
    if (data.toString('ascii', 0, 4) !== 'wOF2')
      throw new Error(`Expected a WOFF2 font at ${entry}`)
    await writeFile(new URL(font, destination), data)
    hashes[font] = createHash('sha256').update(data).digest('hex')
  }
  const rules = faces.map(({ family, filename, weight }) => `@font-face {\n  font-family: '${family}';\n  src: url('./fonts/${filename}') format('woff2');\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n}`)
  await writeFile(new URL('../typography.css', destination), `/*! Fonts from SAP Theming Base Content ${version} (Apache-2.0). */\n${rules.join('\n\n')}\n`)
  await writeFile(new URL('SAP-THEMING-BASE-APACHE-2.0.txt', notices), license)
  await writeFile(new URL('SAP-THEMING-FONT-SOURCES.json', notices), `${JSON.stringify({ source, sha512: archiveIntegrity, sha256: hashes }, null, 2)}\n`)
}
finally {
  await rm(temp, { recursive: true, force: true })
}
