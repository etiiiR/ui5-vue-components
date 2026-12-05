/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6018'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
assert.ok(edgePath, 'Microsoft Edge was found')

const modes = process.argv.includes('--overflow-menu-button-only')
  ? ['Overflow']
  : process.env.UI5_MENU_BUTTON_MODES?.split(',') ?? ['Regular', 'Split']
const densities = process.env.UI5_MENU_BUTTON_DENSITIES?.split(',') ?? ['cozy', 'compact']
const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.menuButtonReferenceReady=true})</script></body></html>`

async function waitFor(predicate, description, timeout = 90000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await predicate()
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.result.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page ${url}`)
}

async function capture(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(client, `(() => {const el=document.querySelector('.sapMMenuBtn');if(!el)throw Error('Missing .sapMMenuBtn');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const details = await evaluate(client, `(() => {const el=document.querySelector('.sapMMenuBtn'),s=getComputedStyle(el),r=el.getBoundingClientRect(),buttons=[...el.querySelectorAll('.sapMBtn')].map(b=>{const rb=b.getBoundingClientRect(),c=getComputedStyle(b);return{text:b.innerText,x:rb.x,y:rb.y,width:rb.width,height:rb.height,border:c.border,borderRadius:c.borderRadius,font:c.font,color:c.color,background:c.backgroundColor}});return{root:{x:r.x,y:r.y,width:r.width,height:r.height},rootStyle:{display:s.display,width:s.width,height:s.height,font:s.font},buttons}})()`)
  const image = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...bounds, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { bounds, details, png: PNG.sync.read(Buffer.from(image.data, 'base64')) }
}

function renderReference(mode, density) {
  const isOverflow = mode === 'Overflow'
  const text = mode === 'Split' ? 'Save' : 'Actions'
  const icon = mode === 'Split' ? 'sap-icon://save' : isOverflow ? 'sap-icon://action-settings' : ''
  const constructor = isOverflow ? 'sap.m.OverflowToolbarMenuButton' : 'sap.m.MenuButton'
  const modeSetting = isOverflow ? '' : `,buttonMode:${JSON.stringify(mode)}`
  return `(() => {const active=${JSON.stringify(density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')};for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===active);document.body.classList.toggle(size,size===active)}if(window.control){window.control.destroy();window.control=null}document.getElementById('mount').innerHTML='<div style="position:absolute;left:32px;top:32px"><span id="ref-menu-button"></span></div>';const menu=new sap.m.Menu({items:[new sap.m.MenuItem({text:'Open'}),new sap.m.MenuItem({text:'Save'})]});window.control=new ${constructor}({id:'sap-menu-button-reference',text:${JSON.stringify(text)},icon:${JSON.stringify(icon)}${modeSetting},menu});window.control.placeAt('ref-menu-button');sap.ui.getCore().applyChanges();return true})()`
}

const referenceServer = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-menu-button-pixels-'))
assert.ok(resolve(tempRoot).startsWith(`${resolve(tmpdir())}${sep}`), 'Edge profile is isolated under the OS temp directory')
const profile = join(tempRoot, 'edge-profile')
let passed = false
let edge
let client

try {
  referenceServer.listen(0, '127.0.0.1')
  await once(referenceServer, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    const candidate = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(candidate) && candidate > 0 ? candidate : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
  const differences = []

  for (const density of densities) {
    for (const mode of modes) {
      await navigate(client, referenceUrl)
      await waitFor(() => evaluate(client, 'window.menuButtonReferenceReady === true && Boolean(window.sap?.m?.MenuButton)'), 'SAPUI5 1.153 MenuButton')
      await evaluate(client, renderReference(mode, density))
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMMenuBtn")?.getBoundingClientRect().width)'), 'SAP MenuButton rendering')
      await waitFor(() => evaluate(client, 'getComputedStyle(document.querySelector(".sapMBtnInner")).fontFamily.includes("72")'), 'SAP MenuButton Horizon styling')
      const reference = await capture(client)

      const story = mode === 'Overflow' ? 'sap-m-overflowtoolbarmenubutton--in-toolbar' : `sap-m-menubutton--${mode.toLowerCase()}`
      await navigate(client, `${storybookUrl}/iframe.html?id=${story}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMMenuBtn"))'), `Vue MenuButton ${mode}`)
      await evaluate(client, `(() => {const active=${JSON.stringify(density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')};for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===active);document.body.classList.toggle(size,size===active)}})()`)
      await evaluate(client, 'document.querySelector(".sapMBtn")?.focus()')
      const actual = await capture(client)
      const sameBounds = reference.png.width === actual.png.width && reference.png.height === actual.png.height
      const diff = sameBounds ? pixelmatch(reference.png.data, actual.png.data, null, reference.png.width, reference.png.height, { threshold: 0.05 }) : Math.max(reference.png.width * reference.png.height, actual.png.width * actual.png.height)
      if (process.env.KEEP_MENU_BUTTON_PIXELS) {
        await writeFile(join(tempRoot, `${density}-${story}-sap.png`), PNG.sync.write(reference.png))
        await writeFile(join(tempRoot, `${density}-${story}-vue.png`), PNG.sync.write(actual.png))
      }
      differences.push({ density, mode, reference: `${reference.png.width}x${reference.png.height}`, vue: `${actual.png.width}x${actual.png.height}`, differingPixels: diff, ...(diff ? { sap: reference.details, vue: actual.details } : {}) })
      console.log(`${density}/${mode}: ${diff} differing pixels`)
    }
  }
  const mismatches = differences.filter(result => result.differingPixels > 0)
  assert.equal(mismatches.length, 0, `SAPUI5 and Vue MenuButton pixels match: ${JSON.stringify(mismatches)}`)
  console.log(`MenuButton SAPUI5 pixel parity passed: ${differences.length} states, 0 differing pixels`)
  passed = true
}
finally {
  await client?.close()
  edge?.kill()
  if (edge)
    await Promise.race([once(edge, 'exit'), delay(5000)])
  // Surviving Edge helper processes keep their HTTP connections open; drop them before closing.
  referenceServer.closeAllConnections?.()
  await new Promise(resolve => referenceServer.close(resolve))
  // Edge can hold its profile lock briefly after exit; a leftover temp profile is not a test failure.
  if (!process.env.KEEP_MENU_BUTTON_PIXELS)
    await rm(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}
// Detached Edge helper processes can keep the event loop alive on Windows; failures still throw above.
if (passed)
  process.exit(0)
