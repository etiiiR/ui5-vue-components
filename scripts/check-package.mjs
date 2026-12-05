import { createHash } from 'node:crypto'
import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'

const packageRoot = join(import.meta.dirname, '..')
const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'))
const requiredNotices = ['LICENSE', 'NOTICE', 'VITESSE-LICENSE.txt', 'OPENUI5-LICENSE.txt', 'THIRDPARTY.md']
if (manifest.name !== '@ui5-vue/odata')
  requiredNotices.push('UNICODE-LICENSE.txt')
if (manifest.name === '@ui5-vue/components') {
  requiredNotices.push(
    'licenses/VUEUSE-MIT.txt',
    'licenses/DOMPURIFY-APACHE-2.0.txt',
    'licenses/HYPHENOPOLY-MIT.txt',
    'licenses/HYPHENOPOLY-PATTERNS.txt',
    'licenses/hyphenopoly-pattern-sources/README.md',
    'licenses/hyphenopoly-pattern-sources/LPPL-1.3c.txt',
    'licenses/hyphenopoly-pattern-sources/MPL-1.1.txt',
    'licenses/SAP-THEMING-BASE-APACHE-2.0.txt',
    'licenses/SAP-THEMING-FONT-SOURCES.json',
  )
}

for (const notice of requiredNotices) {
  if (!(await stat(join(packageRoot, notice))).size)
    throw new Error(`Empty package notice: ${notice}`)
  if (!manifest.files.some(entry => notice === entry || notice.startsWith(`${entry}/`)))
    throw new Error(`Notice is missing from package.json files: ${notice}`)
}

/**
 * Private identifiers (customer hosts, backend service names, local folder names)
 * must not appear in the public source, including this script. List them as one
 * regular expression per line in the gitignored `.release-denylist.local` file
 * at the repository root; lines starting with # are comments.
 */
async function loadPrivateDenylist(root) {
  const text = await readFile(join(root, '.release-denylist.local'), 'utf8').catch(() => '')
  const lines = text.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'))
  return lines.length ? [['private identifier from .release-denylist.local', new RegExp(lines.join('|'), 'i')]] : []
}

const forbidden = [
  ...await loadPrivateDenylist(packageRoot),
  ['SAPUI5 CDN build data', /\/references\/sapui5\/|https:\/\/(?:[^/]*\.)?ui5\.sap\.com\/[^\s"']*\/resources\//i],
  ['proprietary SAPUI5 stylesheet notice', /\bSAPUI5\s*\(c\)[^\r\n]{0,150}all rights reserved/i],
  ['proprietary message-bundle source', /(?:generated|copied|extracted|adapted|modified) from[^\r\n]{1,150}\bsap\.(?:ui\.comp|fe|ushell|suite)\b/i],
  ['unverified Business Suite font', /\bBusinessSuiteInAppSymbols\.(?:woff2?|ttf|otf)\b/i],
]

const dist = join(packageRoot, 'dist')
const { sha256: reviewedFonts } = JSON.parse(await readFile(join(packageRoot, 'licenses/SAP-THEMING-FONT-SOURCES.json'), 'utf8'))
for (const [filename, digest] of Object.entries(reviewedFonts)) {
  const bytes = await readFile(join(dist, 'fonts', filename))
  if (createHash('sha256').update(bytes).digest('hex') !== digest)
    throw new Error(`The built font differs from SAP Theming Base Content: ${filename}`)
}

const findings = []
async function audit(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, item.name)
    if (item.isDirectory()) {
      await audit(file)
      continue
    }
    if (!item.isFile())
      throw new Error(`Unexpected package output entry: ${file}`)
    if (/^72[-\w]*\.(?:woff2?|ttf|otf)$/i.test(item.name) && (!Object.hasOwn(reviewedFonts, item.name) || file !== join(dist, 'fonts', item.name)))
      findings.push(`${file}: unverified 72 font`)
    for (const [reason, pattern] of forbidden) {
      if (pattern.test(item.name))
        findings.push(`${file}: ${reason}`)
    }
    if (!/\.(?:m?[jt]s|css|json|svg|html|md)$/i.test(item.name))
      continue
    const contents = await readFile(file, 'utf8')
    for (const [reason, pattern] of forbidden) {
      if (pattern.test(contents))
        findings.push(`${file}: ${reason}`)
    }
  }
}

await stat(join(dist, 'index.js'))
await audit(dist)
if (findings.length) {
  for (const finding of findings)
    console.error(finding)
  process.exitCode = 1
}
else {
  console.log(`Checked the package notices and built files for ${manifest.name}.`)
}
