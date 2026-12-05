#!/usr/bin/env tsx
// ─────────────────────────────────────────────────────────────────────────────
// UI5 for Vue BSP Deployment Script
//
// Uses @sap-ux/deploy-tooling — same engine as SAP Fiori Tools VS Code ext —
// to deploy the Vue 3 SPA as a BSP application to SAP ABAP.
//
// Usage:
//   pnpm run deploy                          # build + deploy
//   pnpm run deploy -- --no-build           # deploy existing dist/ without rebuild
//   pnpm run deploy -- --dry-run            # build and package locally, without SAP access
//   pnpm run deploy -- --transport EC4K000  # override CTS transport
// ─────────────────────────────────────────────────────────────────────────────

import { Buffer } from 'node:buffer'
import { execFileSync, execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { pathToFileURL } from 'node:url'

// Declared at top — avoids TDZ errors on Windows ESM
// .wasm/.hpb: the Hyphenopoly engine and patterns; .webmanifest: the PWA manifest. The ABAP repository rejects
// file types it does not know (/UI5/UI5_REP_LOAD 072), so every shipped type is listed here.
const BINARY_EXTS = new Set(['.woff', '.woff2', '.ttf', '.otf', '.eot', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.pdf', '.zip', '.wasm', '.hpb'])
const TEXT_EXTS = new Set(['.js', '.mjs', '.cjs', '.css', '.html', '.json', '.xml', '.txt', '.map', '.svg', '.webmanifest'])
// Build output that is not part of the BSP: the Netlify headers file, the SSR manifest, the dev check pages and
// documentation copied from public/ (e.g. fonts/README.md; the repository rejects .md files).
const NON_BSP_FILES = [/^_headers$/, /^\.vite\//, /^__[\w-]+\.html$/, /\.md$/i]

// Fonts to keep — all others pruned to reduce ZIP size
const KEEP_FONTS = [
  '72-Regular.',
  '72-Bold.',
  '72-Light.',
  '72-Semibold.',
  'SAP-icons.',
  'SAP-icons-TNT.',
  'BusinessSuiteInAppSymbols.',
]

// CRC-32 lookup table — must be at top level, used by buildZip before any await
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    t[i] = c
  }
  return t
})()

const ROOT = path.resolve(import.meta.dirname, '..')

// ── Load .env ─────────────────────────────────────────────────────────────────
loadDotEnv()

// ── CLI overrides ─────────────────────────────────────────────────────────────
const args = parseArgs()

// ── Load deploy config ────────────────────────────────────────────────────────
const cfgFile = args.config ? String(args.config) : 'deploy.config.ts'
const cfgUrl = pathToFileURL(path.join(ROOT, cfgFile)).href
const { default: cfg } = await import(cfgUrl)

const isStorybook = Boolean(args.storybook)

if (args.transport)
  cfg.app.transport = String(args.transport)
if (args['no-build'])
  cfg.build.buildFirst = false
if (!/^\w+$/.test(cfg.app.name))
  die('BSP_APP_NAME may contain only letters, digits, and underscores.')

await main()

// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  const bspBase = `/sap/bc/ui5_ui5/sap/${cfg.app.name.toLowerCase()}/`

  const isDryRun = Boolean(args['dry-run'])

  console.log('\n🚀  UI5 for Vue BSP Deployment\n')
  console.log(`   System:    ${cfg.target.url}`)
  console.log(`   Client:    ${cfg.target.client}`)
  console.log(`   BSP App:   ${cfg.app.name}`)
  console.log(`   Package:   ${cfg.app.package}`)
  console.log(`   Transport: ${cfg.app.transport || '(none — local/$TMP)'}`)
  console.log(`   BSP URL:   ${cfg.target.url}${bspBase}\n`)

  if (!isDryRun) {
    if (!cfg.target.username)
      cfg.target.username = await prompt('  SAP Username: ')
    if (!cfg.target.password)
      cfg.target.password = await promptPassword('  SAP Password: ')
    console.log()
  }

  // ── 1. Build ────────────────────────────────────────────────────────────────
  if (cfg.build.buildFirst) {
    if (isStorybook) {
      console.log('📦  Building Storybook…')
      execSync('pnpm run build-storybook', { cwd: ROOT, stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production', SB_SCOPE: '' } })
    }
    else {
      console.log(`📦  Building Vue SPA (base=${bspBase})…`)
      execSync('pnpm run build:spa', {
        cwd: ROOT,
        stdio: 'inherit',
        env: {
          ...process.env,
          NODE_ENV: 'production',
          BSP_APP_NAME: cfg.app.name,
          VITE_SPA: 'true',
          VITE_APP_BASE_URL: bspBase,
          // Application specific build variables of the deploy config (e.g. VITE_APP_START_ROUTE).
          ...cfg.build.env,
        },
      })
      fixBuiltHtml(path.join(ROOT, cfg.build.outputDir), bspBase)
    }
    console.log('   ✓ Build complete\n')
  }

  // ── 2. Post-process output ──────────────────────────────────────────────────
  const outputDir = path.join(ROOT, cfg.build.outputDir)
  if (!fs.existsSync(outputDir))
    die(`Build output not found at ${cfg.build.outputDir}. Run without --no-build first.`)

  if (isStorybook)
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'verify-storybook-index.mjs'), path.join(outputDir, 'index.json')], { cwd: ROOT, stdio: 'inherit' })

  const before = collectFiles(outputDir)
  console.log(`📂  Found ${before.length} files in ${cfg.build.outputDir}`)

  pruneUnusedFonts(outputDir)
  pruneNonBspFiles(outputDir)
  writeManifest(outputDir, bspBase)
  writeBspTypeFiles(outputDir)
  if (!isStorybook)
    validateBspOutput(outputDir, bspBase)

  const after = collectFiles(outputDir)
  console.log(`   ✓ ${after.length} files after pruning + BSP markers + manifest.json\n`)

  // ── 3. Package and deploy ───────────────────────────────────────────────────
  try {
    const zipBuf = await buildZip(outputDir)
    console.log(`   Archive: ${(zipBuf.length / 1024).toFixed(0)} KB`)
    if (isDryRun) {
      console.log(`\n✅  Dry run passed. ${after.length} files are ready for ${cfg.target.url}${bspBase}`)
      return
    }
    console.log('🔗  Connecting to SAP via @sap-ux/deploy-tooling…')
    await deployWithSapUx(zipBuf)
  }
  catch (e: unknown) {
    const msg = (e as Error).message ?? String(e)
    console.error(`\n  ✗ Deployment failed: ${msg}`)
    if (msg.includes('404') || msg.includes('not found') || msg.includes('Ressource')) {
      console.error('\n  📋 ICF service not activated. Ask SAP Basis to activate in SICF:')
      console.error('       /sap/bc/adt/filestore/ui5-bsp/')
      console.error('       /sap/bc/adt/')
      console.error('       /sap/bc/ui5_ui5/\n')
    }
    else if (msg.includes('401') || msg.includes('auth')) {
      console.error('     Check ODATA_USERNAME / ODATA_PASSWORD in .env\n')
    }
    else if (msg.includes('403') || msg.includes('CSRF')) {
      console.error('     CSRF / permissions error — ensure user has BSP_DEPLOY authorization.\n')
    }
    process.exit(1)
  }

  console.log('\n✅  Deployment successful!\n')
  console.log(`   URL: ${cfg.target.url}${bspBase}\n`)
  console.log('   Next steps:')
  console.log('   • Activate ICF node in SICF if not already active')
  console.log('   • Register in Fiori Launchpad (PFCG / Launchpad Designer)')
  if (cfg.app.transport) {
    console.log(`   • Release transport ${cfg.app.transport} via SE09/SE10 when ready`)
  }
  console.log()
}

// ── @sap-ux/deploy-tooling ────────────────────────────────────────────────────

async function deployWithSapUx(zipBuf: Buffer) {
  const { deploy } = await import('@sap-ux/deploy-tooling/dist/base/index.js').catch(() => {
    throw new Error('@sap-ux/deploy-tooling is not installed. Run: pnpm add -D @sap-ux/deploy-tooling')
  })

  const logger = {
    level: 'info',
    info: (msg: string) => {
      if (msg)
        console.log(`   ℹ ${msg}`)
    },
    warn: (msg: string) => console.warn(`   ⚠ ${msg}`),
    error: (msg: string) => console.error(`   ✗ ${msg}`),
    debug: (_: string) => {},
  }

  const deployConfig = {
    target: {
      url: cfg.target.url,
      client: cfg.target.client,
      scp: false,
    },
    app: {
      name: cfg.app.name,
      description: cfg.app.description,
      package: cfg.app.package,
      ...(cfg.app.transport ? { transport: cfg.app.transport } : {}),
    },
    credentials: {
      username: cfg.target.username,
      password: cfg.target.password,
    },
    strictSsl: !cfg.target.ignoreTLS,
    yes: true,
    retry: true,
    // Vite asset dir is assets/ — exclude heavy unused font variants
    exclude: [
      'assets/72-Black*',
      'assets/72-BoldItalic*',
      'assets/72-Condensed*',
      'assets/72-CondensedBold*',
      'assets/72-Italic*',
      'assets/72-Light-full*',
      'assets/72-Regular-full*',
      'assets/72-Bold-full*',
      'assets/72-Semibold-full*',
      'assets/72-SemiboldDuplex*',
      'assets/72Mono*',
    ],
  }

  console.log('   Uploading to SAP ABAP BSP repository…')
  await deploy(zipBuf, deployConfig as never, logger as never)
}

// ── Post-build HTML fixes ─────────────────────────────────────────────────────

/**
 * Fix built index.html for BSP deployment:
 * 1. Vite SPA mode uses HashRouter so only index.html matters
 * 2. All asset paths must be absolute from bspBase (not relative ./)
 * 3. Remove any dev-only scripts that may have leaked into the build
 */
function fixBuiltHtml(dir: string, bspBase: string) {
  const htmlPath = path.join(dir, 'index.html')
  if (!fs.existsSync(htmlPath))
    return

  let html = fs.readFileSync(htmlPath, 'utf-8')
  const before = html

  // Prevent proxy/gateway from caching index.html
  if (!html.includes('Cache-Control')) {
    html = html.replace(
      '<meta name="viewport"',
      '<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />\n    <meta http-equiv="Pragma" content="no-cache" />\n    <meta http-equiv="Expires" content="0" />\n    <meta name="viewport"',
    )
  }

  // Remove any @vite/client HMR script that leaked into production build
  html = html.replace(/<script[^>]*@vite\/client[^>]*><\/script>\s*/g, '')
  html = html.replace(/<link[^>]*@vite\/client[^>]*>\s*/g, '')

  // Fix Windows absolute paths (C:\...) in src/href attributes
  // Vite sometimes emits them on Windows when base is set
  html = html.replace(/(src|href)="[A-Z]:\\[^"]+"/gi, (match, attr) => {
    const filename = match.replace(/.*[/\\]/, '').replace(/"$/, '')
    return `${attr}="${bspBase}assets/${filename}"`
  })

  // Ensure asset paths use the full BSP base (not relative ./)
  // Vite with base set should do this, but guard anyway
  html = html.replace(/(src|href)="\.\/(assets\/[^"]+)"/g, `$1="${bspBase}$2"`)

  if (html !== before) {
    fs.writeFileSync(htmlPath, html, 'utf-8')
    console.log('   ✓ Fixed index.html (asset paths, dev script removal)')
  }
}

// ── Font pruning ──────────────────────────────────────────────────────────────

function pruneUnusedFonts(dir: string) {
  let removed = 0
  const files = collectFiles(dir)
  // Vite hashes bundled fonts (assets/SAP-icons-BTEo8KGL.woff2), so a font the CSS, JS or HTML names is always kept;
  // the name list only decides about the unreferenced copies from public/.
  const sources = files
    .filter(file => ['.css', '.js', '.mjs', '.html'].includes(path.extname(file).toLowerCase()))
    .map(file => fs.readFileSync(file, 'utf-8'))
    .join('\n')
  for (const file of files) {
    const ext = path.extname(file).toLowerCase()
    const name = path.basename(file)
    if (!['.woff', '.woff2', '.ttf', '.otf'].includes(ext))
      continue
    const keep = sources.includes(name) || KEEP_FONTS.some(k => name.includes(k))
    if (!keep) {
      fs.unlinkSync(file)
      removed++
    }
  }
  if (removed)
    console.log(`   Pruned ${removed} unused font files`)
}

// ── BSP type marker files ─────────────────────────────────────────────────────

function writeBspTypeFiles(dir: string) {
  const binaryPaths: string[] = []
  const textPaths: string[] = []

  for (const file of collectFiles(dir)) {
    const rel = path.relative(dir, file).replace(/\\/g, '/')
    const ext = path.extname(file).toLowerCase()
    if (BINARY_EXTS.has(ext))
      binaryPaths.push(rel)
    else if (TEXT_EXTS.has(ext))
      textPaths.push(rel)
  }

  const binaryGlobs = [...BINARY_EXTS].map(e => `*${e}`)
  const textGlobs = [...TEXT_EXTS].map(e => `*${e}`)
  fs.writeFileSync(path.join(dir, '.Ui5RepositoryBinaryFiles'), [...binaryGlobs, ...binaryPaths].join('\n'), 'utf-8')
  // /UI5/UI5_REPOSITORY_LOAD reads .Ui5RepositoryTextFiles; its messages also name .UI5RepositoryTextFiles.
  const textFiles = [...textGlobs, ...textPaths].join('\n')
  fs.rmSync(path.join(dir, '.UI5RepositoryTextFiles'), { force: true })
  fs.writeFileSync(path.join(dir, '.Ui5RepositoryTextFiles'), textFiles, 'utf-8')
}

function pruneNonBspFiles(dir: string) {
  for (const file of collectFiles(dir)) {
    const rel = path.relative(dir, file).replace(/\\/g, '/')
    if (NON_BSP_FILES.some(pattern => pattern.test(rel)))
      fs.rmSync(file, { force: true })
  }
  fs.rmSync(path.join(dir, '.vite'), { recursive: true, force: true })
}

// ── SAP manifest.json ─────────────────────────────────────────────────────────

function writeManifest(dir: string, bspBase: string) {
  const appId = cfg.app.name.toLowerCase()
  const semObj = cfg.app.semanticObject
  const action = 'display' // intent action

  const manifest = {
    '_version': '1.21.0',

    'sap.app': {
      id: appId,
      type: 'application',
      title: cfg.app.title,
      description: cfg.app.description,
      applicationVersion: { version: '1.0.0' },
      dataSources: {},
      crossNavigation: {
        inbounds: {
          [`${semObj}-${action}`]: {
            semanticObject: semObj,
            action,
            title: cfg.app.title,
            subTitle: cfg.app.description,
            icon: 'sap-icon://grid',
            signature: {
              parameters: {},
              additionalParameters: 'allowed',
            },
          },
        },
      },
    },

    'sap.ui': {
      technology: 'HTML5',
      icons: {
        'icon': 'sap-icon://grid',
        'favIcon': '',
        'phone': '',
        'phone@2': '',
        'tablet': '',
        'tablet@2': '',
      },
      deviceTypes: { desktop: true, tablet: true, phone: false },
      supportedThemes: ['sap_horizon', 'sap_fiori_3'],
    },

    'sap.ui5': {
      flexEnabled: true,
      dependencies: {
        minUI5Version: '1.108.0',
        libs: {},
      },
      models: {},
      routing: {},
    },

    'sap.fiori': {
      registrationIds: [],
      archeType: 'transactional',
    },

    'sap.platform.abap': {
      uri: bspBase,
    },
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8')
}

function validateBspOutput(dir: string, bspBase: string) {
  const htmlPath = path.join(dir, 'index.html')
  const manifestPath = path.join(dir, 'manifest.json')
  const textMarkerPath = path.join(dir, '.Ui5RepositoryTextFiles')
  if (!fs.existsSync(htmlPath) || !fs.existsSync(manifestPath) || !fs.existsSync(textMarkerPath))
    throw new Error('BSP output is missing index.html, manifest.json, or the UI5 text-file marker.')

  const html = fs.readFileSync(htmlPath, 'utf-8')
  if (!html.includes(`${bspBase}assets/`))
    throw new Error(`BSP index.html does not reference assets under ${bspBase}. Build with pnpm run build:spa.`)
  if (fs.existsSync(path.join(dir, 'table-basic.html')) || fs.existsSync(path.join(dir, 'mdc.html')))
    throw new Error('BSP SPA output contains prerendered route pages; rebuild with pnpm run build:spa.')

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as {
    'sap.platform.abap'?: { uri?: string }
  }
  if (manifest['sap.platform.abap']?.uri !== bspBase)
    throw new Error('BSP manifest URI does not match the configured application path.')

  const textFiles = fs.readFileSync(textMarkerPath, 'utf-8').split(/\r?\n/)
  if (!textFiles.includes('manifest.json'))
    throw new Error('UI5 text-file marker does not include manifest.json.')
}

// ── ZIP builder (pure Node — no archiver CJS/ESM issues) ─────────────────────

async function buildZip(dir: string): Promise<Buffer> {
  const zlib = await import('node:zlib')

  // Minimal ZIP format implementation
  const entries: { name: string, data: Buffer, crc: number, compressed: Buffer }[] = []

  for (const file of collectFiles(dir)) {
    const rel = path.relative(dir, file).replace(/\\/g, '/')
    const data = fs.readFileSync(file)
    const crc = crc32(data)
    const compressed = zlib.deflateRawSync(data, { level: 9 })
    // Use stored (uncompressed) if deflate makes it larger
    entries.push({
      name: rel,
      data,
      crc,
      compressed: compressed.length < data.length ? compressed : data,
    })
  }

  const chunks: Buffer[] = []
  const localOffsets: number[] = []
  let offset = 0

  for (const e of entries) {
    localOffsets.push(offset)
    const useDeflate = e.compressed.length < e.data.length
    const nameBytes = Buffer.from(e.name, 'utf-8')
    const lh = Buffer.alloc(30 + nameBytes.length)
    lh.writeUInt32LE(0x04034B50, 0) // local file header sig
    lh.writeUInt16LE(20, 4) // version needed
    lh.writeUInt16LE(0x0800, 6) // general flags: UTF-8
    lh.writeUInt16LE(useDeflate ? 8 : 0, 8) // compression method
    lh.writeUInt16LE(0, 10) // last mod time
    lh.writeUInt16LE(0, 12) // last mod date
    lh.writeUInt32LE(e.crc >>> 0, 14)
    lh.writeUInt32LE(e.compressed.length, 18)
    lh.writeUInt32LE(e.data.length, 22)
    lh.writeUInt16LE(nameBytes.length, 26)
    lh.writeUInt16LE(0, 28)
    nameBytes.copy(lh, 30)
    chunks.push(lh, e.compressed)
    offset += lh.length + e.compressed.length
  }

  // Central directory
  const cdStart = offset
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!
    const useDeflate = e.compressed.length < e.data.length
    const nameBytes = Buffer.from(e.name, 'utf-8')
    const cd = Buffer.alloc(46 + nameBytes.length)
    cd.writeUInt32LE(0x02014B50, 0) // central dir sig
    cd.writeUInt16LE(20, 4) // version made by
    cd.writeUInt16LE(20, 6) // version needed
    cd.writeUInt16LE(0x0800, 8) // flags: UTF-8
    cd.writeUInt16LE(useDeflate ? 8 : 0, 10)
    cd.writeUInt16LE(0, 12)
    cd.writeUInt16LE(0, 14)
    cd.writeUInt32LE(e.crc >>> 0, 16)
    cd.writeUInt32LE(e.compressed.length, 20)
    cd.writeUInt32LE(e.data.length, 24)
    cd.writeUInt16LE(nameBytes.length, 28)
    cd.writeUInt16LE(0, 30) // extra field length
    cd.writeUInt16LE(0, 32) // comment length
    cd.writeUInt16LE(0, 34) // disk number start
    cd.writeUInt16LE(0, 36) // internal attrs
    cd.writeUInt32LE(0, 38) // external attrs
    cd.writeUInt32LE(localOffsets[i]!, 42)
    nameBytes.copy(cd, 46)
    chunks.push(cd)
    offset += cd.length
  }

  // End of central directory
  const cdSize = offset - cdStart
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054B50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(cdSize, 12)
  eocd.writeUInt32LE(cdStart, 16)
  eocd.writeUInt16LE(0, 20)
  chunks.push(eocd)

  return Buffer.concat(chunks)
}

function crc32(buf: Buffer): number {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]!) & 0xFF]! ^ (crc >>> 8)
  return (crc ^ 0xFFFFFFFF) >>> 0
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function collectFiles(dir: string): string[] {
  const r: string[] = []
  for (const e of fs.readdirSync(dir)) {
    const f = path.join(dir, e)
    fs.statSync(f).isDirectory() ? r.push(...collectFiles(f)) : r.push(f)
  }
  return r
}

function parseArgs(): Record<string, string | boolean> {
  const r: Record<string, string | boolean> = {}
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) {
    if (argv[i]!.startsWith('--')) {
      const k = argv[i]!.slice(2)
      r[k] = argv[i + 1] && !argv[i + 1]!.startsWith('--') ? argv[++i]! : true
    }
  }
  return r
}

function loadDotEnv() {
  const f = path.join(ROOT, '.env')
  if (!fs.existsSync(f))
    return
  for (const line of fs.readFileSync(f, 'utf-8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#'))
      continue
    const eq = t.indexOf('=')
    if (eq < 0)
      continue
    const k = t.slice(0, eq).trim()
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    if (!(k in process.env))
      process.env[k] = v
  }
}

function prompt(q: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(q, (answer) => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

async function promptPassword(q: string): Promise<string> {
  process.stdout.write(q)
  return new Promise((resolve) => {
    const ch: string[] = []
    if (process.stdin.isTTY)
      process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdin.setEncoding('utf-8')
    const h = (c: string) => {
      if (c === '\r' || c === '\n') {
        if (process.stdin.isTTY)
          process.stdin.setRawMode(false)
        process.stdin.pause()
        process.stdin.removeListener('data', h)
        process.stdout.write('\n')
        resolve(ch.join(''))
      }
      else if (c === '\u0003') {
        process.exit()
      }
      else if (c === '\u007F') {
        ch.pop()
      }
      else {
        ch.push(c)
      }
    }
    process.stdin.on('data', h)
  })
}

function die(msg: string): never {
  console.error(`\n  ✗ ${msg}\n`)
  process.exit(1)
}
