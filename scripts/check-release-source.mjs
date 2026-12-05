import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstat, readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import process from 'node:process'
import { parse } from 'yaml'

const roots = process.argv.slice(2).map(directory => resolve(directory))
if (!roots.length)
  roots.push(resolve(import.meta.dirname, '..'))

const sourceCheck = 'scripts/check-release-source.mjs'
const releaseChecks = new Set([sourceCheck, 'scripts/check-package.mjs'])
const privateContents = [
  ['proprietary stylesheet notice', /\bSAPUI5\s*\(c\)[^\r\n]{0,150}all rights reserved/i],
  ['proprietary message-bundle source', /(?:generated|copied|extracted|adapted|modified) from[^\r\n]{1,150}\bsap\.(?:ui\.comp|fe|ushell|suite)\b/i],
]
const textFile = /\.(?:[cm]?[jt]sx?|vue|json|ya?ml|css|html|mdx?|properties|xml|cds|csv|sql|svg|txt)$/i
const restrictedPath = /(?:^|\/)(?:references\/sapui5|BusinessSuiteInAppSymbols\.[^/]+)(?:\/|$)/i
const localConfig = /^(?:\.env(?:\.(?!example$).+)?|\.npmrc\.local|.+\.(?:key|p12|pfx))$/i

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

function readTar(file, ...entries) {
  return execFileSync('tar', [entries.length ? '-xOzf' : '-tzf', file, ...entries], { encoding: 'utf8' })
}

async function auditVendor(file, project, lock) {
  const names = new Set(readTar(file).trim().split('\n'))
  const pkg = JSON.parse(readTar(file, 'package/package.json'))
  if (basename(file) !== `${pkg.name.replace('@ui5-vue/', 'ui5-vue-')}-${pkg.version}.tgz` || !/^@ui5-vue\/(?:core|odata)$/.test(pkg.name))
    return 'vendor archive has unexpected package metadata'
  if (pkg.license !== project.license)
    return `vendor archive license ${pkg.license} does not match ${project.license}`
  if (['LICENSE', 'NOTICE', 'VITESSE-LICENSE.txt', 'OPENUI5-LICENSE.txt', 'THIRDPARTY.md'].some(notice => !names.has(`package/${notice}`)))
    return 'vendor archive is missing license notices'

  const relative = `file:vendor/${basename(file)}`
  const entry = lock?.packages?.[`${pkg.name}@${relative}`]?.resolution
  const integrity = `sha512-${createHash('sha512').update(await readFile(file)).digest('base64')}`
  if (entry?.integrity !== integrity || entry?.tarball !== relative)
    return 'vendor archive does not match the pnpm lockfile'
}

async function auditRepository(root) {
  const project = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const listed = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' })
  const paths = [...new Set(listed.split('\0').filter(Boolean))].sort()
  const lock = paths.includes('pnpm-lock.yaml') ? parse(await readFile(join(root, 'pnpm-lock.yaml'), 'utf8')) : undefined
  const reviewedFonts = project.name === '@ui5-vue/components'
    ? JSON.parse(await readFile(join(root, 'licenses/SAP-THEMING-FONT-SOURCES.json'), 'utf8')).sha256
    : {}
  const denylist = await loadPrivateDenylist(root)
  const findings = []
  let count = 0

  for (const path of paths) {
    const file = join(root, path)
    const status = await lstat(file).catch((error) => {
      if (error.code !== 'ENOENT')
        throw error
    })
    // A tracked deletion is absent from the proposed release tree.
    if (!status)
      continue
    count++
    if (!status.isFile()) {
      findings.push(`${path}: expected a regular file in the source tree`)
      continue
    }
    if (restrictedPath.test(path) || localConfig.test(basename(path)) || denylist.some(([, pattern]) => pattern.test(path))) {
      findings.push(`${path}: private input or local configuration`)
      continue
    }
    if (/^72[-\w]*\.(?:woff2?|ttf|otf)$/i.test(basename(path))) {
      const expected = reviewedFonts[basename(path)]
      const digest = createHash('sha256').update(await readFile(file)).digest('hex')
      if (path !== `assets/openui5-horizon/fonts/${basename(path)}` || !expected || digest !== expected)
        findings.push(`${path}: 72 font does not match the reviewed SAP source`)
    }
    if (/^vendor\/[^/]+\.tgz$/.test(path)) {
      const reason = await auditVendor(file, project, lock)
      if (reason)
        findings.push(`${path}: ${reason}`)
    }
    if (!textFile.test(path) || releaseChecks.has(path))
      continue
    const contents = await readFile(file, 'utf8')
    for (const [reason, pattern] of [...privateContents, ...denylist]) {
      if (pattern.test(contents))
        findings.push(`${path}: ${reason}`)
    }
  }

  if (findings.length) {
    for (const finding of findings)
      console.error(`${project.name} ${finding}`)
    process.exitCode = 1
  }
  else {
    console.log(`Checked ${count} source files and local dependency archives for ${project.name}.`)
  }
}

for (const root of roots)
  await auditRepository(root)
