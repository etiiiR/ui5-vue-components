import { Buffer } from 'node:buffer'
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const execFileAsync = promisify(execFile)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6006'
const viewport = { width: 800, height: 240, deviceScaleFactor: 1, mobile: false }

function referenceHtml(density) {
  const densityClass = density === 'compact' ? ' sapUiSizeCompact' : ''
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;padding:0;background:#f5f6f7}#multi-input-host{width:20rem}</style></head><body class="sapUiBody${densityClass}"><main id="multi-input-host"></main><script>sap.ui.getCore().attachInit(function(){sap.ui.require(['sap/m/MultiInput','sap/m/Token','sap/ui/core/Item'],function(MultiInput,Token,Item){const control=new MultiInput({width:'20rem',tokens:[new Token({key:'AC',text:'Accessories'})],suggestionItems:[new Item({key:'AC',text:'Accessories'}),new Item({key:'FO',text:'Food'})],showSuggestion:true});control.placeAt('multi-input-host');sap.ui.getCore().applyChanges();window.openUi5MultiInputReady=true;});});</script></body></html>`
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function waitFor(check, description, timeout = 30_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      const result = await check()
      if (result)
        return result
    }
    catch {}
    await delay(200)
  }
  throw new Error(`Timed out waiting for ${description}`)
}
async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Browser evaluation failed')
  return result.result.value
}
async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page load: ${url}`)
}
async function capture(client) {
  const details = await evaluate(client, `(() => { const element = document.querySelector('.sapMMultiInput'); if (!element) return null; const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); return {bounds:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},style:{fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,padding:style.padding,width:style.width,height:style.height},html:element.outerHTML}; })()`)
  if (!details?.bounds.width || !details?.bounds.height)
    throw new Error(`MultiInput has no rendered bounds: ${JSON.stringify(details)}`)
  const { bounds } = details
  const clip = { x: Math.max(0, Math.floor(bounds.x)), y: Math.max(0, Math.floor(bounds.y)), width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 }
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { ...details, png: Buffer.from(result.data, 'base64') }
}
function compare(reference, candidate) {
  const ref = PNG.sync.read(reference.png)
  const cand = PNG.sync.read(candidate.png)
  if (ref.width !== cand.width || ref.height !== cand.height)
    return { diffPixels: null, ratio: null, error: `size differs: SAP ${ref.width}x${ref.height}, Vue ${cand.width}x${cand.height}` }
  const diff = new PNG({ width: ref.width, height: ref.height })
  const diffPixels = pixelmatch(ref.data, cand.data, diff.data, ref.width, ref.height, { threshold: 0.1 })
  return { diffPixels, ratio: diffPixels / (ref.width * ref.height), diff: PNG.sync.write(diff) }
}

const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-multi-input-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const activePortFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const content = await readFile(activePortFile, 'utf8')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge debugging port')
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), 'Edge page target')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of ['cozy', 'compact']) {
    const storyId = 'sap-m-multiinput--default'
    await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
    await waitFor(() => evaluate(client, 'document.querySelector(".sapMMultiInput") !== null'), `Vue MultiInput ${density} story`)
    await evaluate(client, `document.body.classList.toggle('sapUiSizeCompact', ${density === 'compact'})`)
    const candidate = await capture(client)
    await evaluate(client, `document.open();document.write(${JSON.stringify(referenceHtml(density))});document.close()`)
    await waitFor(() => evaluate(client, 'window.openUi5MultiInputReady === true'), `OpenUI5 MultiInput ${density}`, 90_000)
    await waitFor(() => evaluate(client, `(() => [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'))()`), 'SAP Horizon 72 font', 90_000)
    const reference = await capture(client)
    const result = compare(reference, candidate)
    if (result.error || result.ratio > 0) {
      const outputDir = join(tempRoot, density)
      await mkdir(outputDir, { recursive: true })
      await Promise.all([
        writeFile(join(outputDir, 'sap-reference.png'), reference.png),
        writeFile(join(outputDir, 'vue-candidate.png'), candidate.png),
        result.diff && writeFile(join(outputDir, 'diff.png'), result.diff),
        writeFile(join(outputDir, 'metrics.txt'), JSON.stringify({ reference: { bounds: reference.bounds, style: reference.style, html: reference.html }, candidate: { bounds: candidate.bounds, style: candidate.style, html: candidate.html }, diffPixels: result.diffPixels }, null, 2)),
      ].filter(Boolean))
      throw new Error(`${density}: ${result.error || `${(result.ratio * 100).toFixed(3)}% pixel difference (${result.diffPixels} pixels)`}`)
    }
    console.log(`PASS OpenUI5 1.153.0 MultiInput ${density}: ${result.diffPixels} differing pixels`)
  }
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (process.platform === 'win32') {
    const profileMarker = profileDir.replaceAll('"', '""')
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${profileMarker}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch(error => console.warn(`Could not close Edge profile: ${error.message}`))
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }
  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolve => edge.once('close', resolve)), delay(3000)])
  if (!process.env.UI5_KEEP_PIXEL_DIAGNOSTICS)
    await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn(`Could not remove temporary Edge profile: ${error.message}`))
}
