// Fast generic Vue-vs-SAPUI5 pixel comparison for Storybook stories.
//
// One headless Chrome/Edge, one SAPUI5 1.153 reference page (served from the
// local CDN cache) and one Storybook tab are reused for every story. For each
// story the script reads its args from Storybook, constructs the same
// `sap.m.<Control>` with those args (plain-object args become child controls
// of the aggregation's type), and compares both rendered roots pixel by pixel.
//
//   node scripts/compare-stories.mjs [title-regex] [--compact] [--json out.json]
//
// Stories whose args cannot be expressed as UI5 settings (slots, render
// functions, abstract aggregation types) are reported as "skip", not failures.
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { sanitize } from 'storybook/internal/csf'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const args = process.argv.slice(2)
const titleFilter = new RegExp(args.find(arg => !arg.startsWith('--') && args[args.indexOf(arg) - 1] !== '--json') ?? '.', 'i')
const densities = args.includes('--compact') ? ['cozy', 'compact'] : ['cozy']
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : undefined
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6007'
const browserPath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}#mount{display:block}</style></head>
<body class="sapUiBody"><div id="mount"></div><script>
sap.ui.getCore().attachInit(function () {
  var current
  function settingsFor(Type, input) {
    var meta = Type.getMetadata(), out = {}, skipped = []
    var props = meta.getAllProperties(), aggs = meta.getAllAggregations(), events = meta.getAllEvents()
    Object.keys(input || {}).forEach(function (key) {
      var value = input[key]
      if (value === undefined || value === null || events[key]) return
      if (props[key]) {
        if (typeof value !== 'object' || Array.isArray(value)) out[key] = value
        else skipped.push(key)
        return
      }
      var agg = aggs[key]
      if (agg && typeof value === 'object') {
        var ChildType = sap.ui.require(agg.type.replace(/\\./g, '/'))
        if (!ChildType || ChildType.getMetadata().isAbstract()) { skipped.push(key); return }
        var make = function (entry) { var child = settingsFor(ChildType, entry); skipped = skipped.concat(child.skipped.map(function (k) { return key + '.' + k })); return new ChildType(child.settings) }
        out[key] = agg.multiple ? [].concat(value).map(make) : make(value)
        return
      }
      if (key !== 'id' && key !== 'class' && key !== 'style') skipped.push(key)
    })
    return { settings: out, skipped: skipped }
  }
  window.renderControl = function (name, input, density) {
    document.body.classList.toggle('sapUiSizeCompact', density === 'compact')
    document.body.classList.toggle('sapUiSizeCozy', density !== 'compact')
    if (current) { current.destroy(); current = null }
    var Type = sap.ui.requireSync('sap/m/' + name)
    var aggs = Type.getMetadata().getAllAggregations()
    // Preload aggregation child types used by plain-object args.
    Object.keys(input || {}).forEach(function (key) { if (aggs[key] && typeof input[key] === 'object') try { sap.ui.requireSync(aggs[key].type.replace(/\\./g, '/')) } catch (e) {} })
    var result = settingsFor(Type, input)
    current = new Type(result.settings)
    current.placeAt('mount')
    sap.ui.getCore().applyChanges()
    var dom = current.getDomRef()
    return { skipped: result.skipped, rootClass: dom && dom.classList[0], rootClasses: dom ? Array.prototype.slice.call(dom.classList) : [] }
  }
  window.ready = true
})
</script></body></html>`

const server = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' })
  response.end(referenceHtml)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const referenceUrl = `http://127.0.0.1:${server.address().port}/`

const profile = await mkdtemp(join(tmpdir(), 'ui5-compare-'))
const browser = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' })
let exitCode = 1
try {
  const portFile = join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 200 && !existsSync(portFile); i++) await delay(50)
  const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
  const connect = async (url) => {
    const target = await CDP.New({ port, url: 'about:blank' })
    const client = await CDP({ port, target })
    await client.Page.enable()
    await client.Runtime.enable()
    await client.Emulation.setDeviceMetricsOverride({ width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    await client.Page.navigate({ url })
    return client
  }
  const evaluate = async (client, expression) => {
    const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true, timeout: 15000 })
    if (result.exceptionDetails)
      throw new Error(result.exceptionDetails.exception?.description?.split('\n')[0] ?? result.exceptionDetails.text)
    return result.result.value
  }
  const waitFor = async (client, expression, label, timeout = 30000) => {
    const deadline = Date.now() + timeout
    while (Date.now() < deadline) {
      if (await evaluate(client, expression).catch(() => false))
        return
      await delay(50)
    }
    throw new Error(`Timed out waiting for ${label}`)
  }
  const capture = async (client, selector) => {
    // Background tabs get no animation frames: front the tab and never wait on rAF unbounded.
    await client.Page.bringToFront()
    await evaluate(client, 'Promise.race([document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))), new Promise(r => setTimeout(r, 300))])')
    const box = await evaluate(client, `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })()`)
    if (!box || !box.width || !box.height)
      return null
    const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: Math.ceil(box.width), height: Math.ceil(box.height), scale: 1 } })
    return { box, png: PNG.sync.read(Buffer.from(shot.data, 'base64')) }
  }

  const [sap, vue] = await Promise.all([connect(referenceUrl), connect(`${storybook}/iframe.html?id=__none__&viewMode=story`)])
  console.error('step: tabs open')
  await waitFor(sap, 'window.ready === true && sap.ui.getCore().isThemeApplied()', 'SAPUI5 bootstrap', 60000)
  console.error('step: SAPUI5 ready')
  await waitFor(vue, 'Boolean(window.__STORYBOOK_PREVIEW__?.storyStoreValue)', 'Storybook preview', 60000)
  console.error('step: storybook ready')
  const index = await (await fetch(`${storybook}/index.json`)).json()
  const stories = Object.values(index.entries).flatMap((entry) => {
    if (entry.type !== 'story' || !entry.title.startsWith('sap.m/'))
      return []
    const control = entry.id.startsWith('sap-m-table--') ? 'Table' : entry.title.split('/').at(-1)
    const apiTitle = `sap.m/${control}`
    return entry.id.startsWith(`${sanitize(apiTitle)}--`) && (titleFilter.test(apiTitle) || titleFilter.test(entry.title))
      ? [{ story: entry, control }]
      : []
  })

  const results = []
  for (const { story, control } of stories) {
    for (const density of densities) {
      const row = { story: story.id, density, status: 'skip', detail: '' }
      results.push(row)
      try {
        const info = await evaluate(vue, `window.__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId: ${JSON.stringify(story.id)} }).then(s => ({ args: JSON.parse(JSON.stringify(s.initialArgs ?? {})), hasRender: Boolean(s.originalStoryFn && s.originalStoryFn.length !== undefined && s.parameters?.__isArgsStory === false) }))`)
        const sapResult = await evaluate(sap, `(() => { try { return window.renderControl(${JSON.stringify(control)}, ${JSON.stringify(info.args)}, ${JSON.stringify(density)}) } catch (e) { return { error: String(e) } } })()`)
        if (sapResult.error) {
          row.detail = `SAP: ${sapResult.error.slice(0, 120)}`
          continue
        }
        if (!sapResult.rootClass) {
          row.detail = 'SAP renders nothing'
          continue
        }
        await vue.Page.navigate({ url: `${storybook}/iframe.html?id=${story.id}&viewMode=story` })
        // Match on the first SAP root class the Vue story also renders (state classes differ per control).
        const classes = JSON.stringify(sapResult.rootClasses.filter(name => /^sap[A-Z]/.test(name)))
        await waitFor(vue, `${classes}.some(name => document.querySelector('#storybook-root .' + name))`, `Vue root for ${sapResult.rootClass}`, 5000)
        sapResult.rootClass = await evaluate(vue, `${classes}.find(name => document.querySelector('#storybook-root .' + name))`)
        await evaluate(vue, `document.body.classList.toggle('sapUiSizeCompact', ${density === 'compact'}); document.body.classList.toggle('sapUiSizeCozy', ${density !== 'compact'}); 1`)
        const [reference, actual] = [await capture(sap, '#mount > *'), await capture(vue, `#storybook-root .${sapResult.rootClass}`)]
        if (!reference || !actual) {
          row.detail = 'no rendered size'
          continue
        }
        row.size = { sap: `${reference.png.width}x${reference.png.height}`, vue: `${actual.png.width}x${actual.png.height}` }
        row.skipped = sapResult.skipped
        if (reference.png.width !== actual.png.width || reference.png.height !== actual.png.height) {
          row.status = 'fail'
          row.detail = `size SAP ${row.size.sap} vs Vue ${row.size.vue}`
        }
        else {
          const diff = pixelmatch(reference.png.data, actual.png.data, undefined, reference.png.width, reference.png.height, { threshold: 0.05 })
          row.diff = diff
          row.status = diff === 0 ? 'pass' : 'fail'
          row.detail = diff ? `${diff} px differ` : ''
        }
        if (sapResult.skipped.length)
          row.detail += ` (args not mapped: ${sapResult.skipped.join(', ')})`
      }
      catch (error) {
        row.status = 'error'
        row.detail = String(error.message ?? error).slice(0, 160)
      }
      process.stdout.write(`${row.status.toUpperCase().padEnd(5)} ${story.id} ${density}${row.detail ? ` - ${row.detail}` : ''}\n`)
    }
  }
  const count = status => results.filter(row => row.status === status).length
  console.log(`\n${results.length} checks: ${count('pass')} pass, ${count('fail')} fail, ${count('skip')} skip, ${count('error')} error`)
  if (jsonOut)
    await writeFile(jsonOut, JSON.stringify(results, null, 2))
  exitCode = count('fail') || count('error') ? 1 : 0
}
finally {
  if (process.platform === 'win32' && browser.pid)
    spawn('taskkill', ['/pid', String(browser.pid), '/T', '/F'], { stdio: 'ignore' })
  else
    browser.kill()
  server.close()
  setTimeout(() => rm(profile, { recursive: true, force: true }).catch(() => {}), 500).unref()
  setTimeout(() => process.exit(exitCode), 1000)
}
