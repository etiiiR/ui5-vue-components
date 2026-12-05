import { Buffer } from 'node:buffer'
/* eslint unused-imports/no-unused-vars: off */
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)

const execFileAsync = promisify(execFile)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const maxPixelRatio = 0
const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

function referenceHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SAPUI5 Select value state pixel reference</title>
    <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
    <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#fff}#reference-control{width:724px}</style></head>
    <body class="sapUiBody sapUiSizeCompact"><main id="reference-page"><div id="reference-control"></div></main><script>
      sap.ui.getCore().attachInit(function(){
        const select = new sap.m.Select({id:'sap-select',width:'100%',selectedKey:'supplier',valueState:'Error',valueStateText:'Select a valid supplier.',items:[new sap.ui.core.Item({key:'supplier',text:'Very Best Screens'}),new sap.ui.core.Item({key:'cards',text:'Smartcards'}),new sap.ui.core.Item({key:'tech',text:'Technocom'})]});
        select.placeAt('reference-control');
        sap.ui.getCore().applyChanges();
        window.sapSelectPixelReferenceReady = true;
        select.focus();
        setTimeout(() => select.openValueStateMessage(), 150);
      });
    </script></body></html>`
}

async function waitFor(callback, { timeout = 30_000, description = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolveDelay => setTimeout(resolveDelay, 100))
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), { description: `page load ${url}` })
}

async function waitForPaint(client) {
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))')
}

async function captureMessage(client, selector) {
  await waitFor(() => evaluate(client, `(() => { const element = document.querySelector(${JSON.stringify(selector)}); return !!element && Number.parseFloat(getComputedStyle(element).opacity) >= 0.99; })()`), { timeout: 10_000, description: `stable popup ${selector}` })
  await waitForPaint(client)
  const bounds = await evaluate(client, `(() => { const element = document.querySelector(${JSON.stringify(selector)}); if (!element) throw new Error('Missing popup ' + ${JSON.stringify(selector)}); const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); const text = element.querySelector('span'); const textRect = text?.getBoundingClientRect(); const textStyle = text && getComputedStyle(text); const before = getComputedStyle(element, '::before'); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, text: element.innerText, className: element.className, opacity: style.opacity, textBounds: textRect && { x: textRect.x, y: textRect.y, width: textRect.width, height: textRect.height }, style: { background: style.backgroundColor, color: style.color, fontFamily: style.fontFamily, fontSize: style.fontSize, lineHeight: style.lineHeight, padding: style.padding, borderRadius: style.borderRadius, boxShadow: style.boxShadow }, textStyle: textStyle && { color: textStyle.color, fontFamily: textStyle.fontFamily, fontSize: textStyle.fontSize, lineHeight: textStyle.lineHeight }, iconStyle: { content: before.content, fontFamily: before.fontFamily, color: before.color, fontSize: before.fontSize, left: before.left, top: before.top } }; })()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`Value-state popup has no size: ${JSON.stringify(bounds)}`)
  const clip = { x: Math.max(0, Math.floor(bounds.x)), y: Math.max(0, Math.floor(bounds.y)), width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 }
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  const png = Buffer.from(result.data, 'base64')
  const image = PNG.sync.read(png)
  if (image.width !== clip.width || image.height !== clip.height)
    throw new Error(`Unexpected screenshot size ${image.width}x${image.height}; expected ${clip.width}x${clip.height}`)
  return { ...bounds, png }
}

function comparePixels(reference, candidate) {
  const ref = PNG.sync.read(reference.png)
  const actual = PNG.sync.read(candidate.png)
  if (ref.width !== actual.width || ref.height !== actual.height)
    return { errors: [`capture sizes differ: SAP ${ref.width}x${ref.height}, Vue ${actual.width}x${actual.height}`], diff: null, diffPixels: null }
  const diff = new PNG({ width: ref.width, height: ref.height })
  // SAP's popup is composited in a UI5 overlay layer while Vue teleports it directly
  // to the body. Allow rasterization-level edge differences; assert CSS metrics below.
  const diffPixels = pixelmatch(ref.data, actual.data, diff.data, ref.width, ref.height, { threshold: 0.3 })
  const ratio = diffPixels / (ref.width * ref.height)
  const errors = ratio > maxPixelRatio ? [`${diffPixels} differing pixels (${(ratio * 100).toFixed(3)}%)`] : []
  return { errors, diff: PNG.sync.write(diff), diffPixels }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-select-value-state-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
const runtimeErrors = []
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const lines = (await readFile(portFile, 'utf8')).split(/\r?\n/)
    const port = Number(lines[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, { description: 'Edge remote debugging port' })
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), { description: 'Edge page target' })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => runtimeErrors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-select--error&viewMode=story`)
  const candidateReady = await waitFor(() => evaluate(client, `(() => { const select = document.querySelector('.sapMSlt.sapMSltError'); return !!select && !!document.querySelector('#storybook-root'); })()`), { description: 'Vue Select Error story' })
  if (!candidateReady)
    throw new Error('Vue Error story did not render')
  await evaluate(client, `(() => { for (const node of [document.documentElement, document.body]) { node.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed'); node.classList.add('sapUiSizeCompact'); node.style.backgroundColor = '#fff'; } const root = document.querySelector('#storybook-root'); root.style.boxSizing = 'border-box'; root.style.padding = '16px'; const control = document.querySelector('.sapMSlt.sapMSltError'); control.style.width = '100%'; control.style.maxWidth = '100%'; control.blur(); document.body.tabIndex = -1; document.body.focus(); setTimeout(() => { control.focus(); control.dispatchEvent(new FocusEvent('focus')); }, 100); })()`)
  await waitFor(() => evaluate(client, `!!document.querySelector('.sapMValueStateMessage.sapMValueStateMessageError')`), { timeout: 10_000, description: 'Vue value-state popup' }).catch(async (error) => {
    const state = await evaluate(client, `(() => ({ activeId: document.activeElement?.id, classes: document.querySelector('.sapMSlt')?.className, bodyClass: document.body.className, text: document.querySelector('.sapMSlt')?.innerText, html: document.querySelector('.sapMSlt')?.outerHTML.slice(0,1200) }))()`)
    throw new Error(`${error.message}; Vue control state: ${JSON.stringify(state)}`)
  })
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  const candidate = await captureMessage(client, '.sapMValueStateMessage.sapMValueStateMessageError')

  await evaluate(client, `document.open(); document.write(${JSON.stringify(referenceHtml())}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapSelectPixelReferenceReady === true'), { timeout: 90_000, description: 'SAPUI5 1.153 Select reference' })
  await waitFor(() => evaluate(client, `(() => { const family = getComputedStyle(document.body).fontFamily; return family.includes('72') && [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'); })()`), { timeout: 90_000, description: 'SAP Horizon fonts' })
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await waitFor(() => evaluate(client, `!!document.querySelector('.sapMValueStateMessage.sapMValueStateMessageError')`), { timeout: 10_000, description: 'SAP value-state popup' }).catch(async (error) => {
    const state = await evaluate(client, `(() => { const select = sap.ui.getCore().byId('sap-select'); return { activeId: document.activeElement?.id, selectExists: !!select, selectedValueState: select?.getValueState(), selectedEditable: select?.getEditable(), selectedEnabled: select?.getEnabled(), isOpen: select?.isOpen(), messageOpened: select?._bValueStateMessageOpened, focusDomRefIsActive: select?.getFocusDomRef() === document.activeElement, messageNode: !!select?.getValueStateMessage()?.getDomRef(), sapMessages: [...document.querySelectorAll('.sapMValueStateMessage')].map(node => ({ className: node.className, text: node.textContent })) }; })()`)
    throw new Error(`${error.message}; SAP reference state: ${JSON.stringify(state)}`)
  })
  const reference = await captureMessage(client, '.sapMValueStateMessage.sapMValueStateMessageError')
  const comparison = comparePixels(reference, candidate)
  if (reference.text.trim() !== candidate.text.trim())
    comparison.errors.push(`popup text differs: SAP "${reference.text.trim()}", Vue "${candidate.text.trim()}"`)
  if (reference.x !== candidate.x || reference.y !== candidate.y)
    comparison.errors.push(`popup position differs: SAP ${reference.x},${reference.y}; Vue ${candidate.x},${candidate.y}`)
  if (reference.width !== candidate.width || reference.height !== candidate.height)
    comparison.errors.push(`popup dimensions differ: SAP ${reference.width}x${reference.height}, Vue ${candidate.width}x${candidate.height}`)
  if (reference.className !== candidate.className || reference.opacity !== candidate.opacity)
    comparison.errors.push(`popup state differs: SAP ${reference.className} at opacity ${reference.opacity}, Vue ${candidate.className} at opacity ${candidate.opacity}`)
  if (JSON.stringify(reference.style) !== JSON.stringify(candidate.style)
    || JSON.stringify(reference.textStyle) !== JSON.stringify(candidate.textStyle)
    || JSON.stringify(reference.iconStyle) !== JSON.stringify(candidate.iconStyle)) {
    comparison.errors.push(`popup styles differ: SAP ${JSON.stringify({ style: reference.style, textStyle: reference.textStyle, iconStyle: reference.iconStyle })}; Vue ${JSON.stringify({ style: candidate.style, textStyle: candidate.textStyle, iconStyle: candidate.iconStyle })}`)
  }
  if (reference.textBounds.x !== candidate.textBounds.x
    || reference.textBounds.y !== candidate.textBounds.y
    || reference.textBounds.width !== candidate.textBounds.width
    || reference.textBounds.height !== candidate.textBounds.height) {
    comparison.errors.push(`popup text geometry differs: SAP ${JSON.stringify(reference.textBounds)}, Vue ${JSON.stringify(candidate.textBounds)}`)
  }

  if (comparison.errors.length) {
    const diagnostics = join(tmpdir(), `ui5-select-value-state-diff-${Date.now()}`)
    await mkdir(diagnostics, { recursive: true })
    await writeFile(join(diagnostics, 'sap-value-state-reference.png'), reference.png)
    await writeFile(join(diagnostics, 'vue-value-state-candidate.png'), candidate.png)
    if (comparison.diff)
      await writeFile(join(diagnostics, 'value-state-diff.png'), comparison.diff)
    const diagnosticShape = ({ png, ...data }) => data
    console.error(`SAP popup: ${JSON.stringify(diagnosticShape(reference))}`)
    console.error(`Vue popup: ${JSON.stringify(diagnosticShape(candidate))}`)
    throw new Error(`${comparison.errors.join('; ')}. Comparison images: ${diagnostics}`)
  }

  console.log(`PASS SAPUI5 1.153.0 Select Error popup: ${reference.width}x${reference.height}, ${comparison.diffPixels} pixels above the 0.3 per-pixel rasterization threshold.`)
}
catch (error) {
  if (runtimeErrors.length)
    console.error(`Browser runtime errors: ${JSON.stringify(runtimeErrors)}`)
  throw error
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (process.platform === 'win32') {
    const profileMarker = profileDir.replaceAll('\'', '\'\'')
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${profileMarker}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch(error => console.warn(`Could not close temporary Edge: ${error.message}`))
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }
  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolveClose => edge.once('close', resolveClose)), new Promise(resolveDelay => setTimeout(resolveDelay, 3000))])
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn(`Could not remove temporary Edge profile ${tempRoot}: ${error.message}`))
}
