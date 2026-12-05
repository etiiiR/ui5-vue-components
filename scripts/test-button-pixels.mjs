import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')

const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule

const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const overflowToggleOnly = process.argv.includes('--overflow-toggle-only')
const overflowButtonOnly = process.argv.includes('--overflow-button-only')
const toggleStyleOverride = process.argv.includes('--toggle-style-override')
const toggleOnly = process.argv.includes('--toggle-only') || toggleStyleOverride
const toggleStyleClass = 'rounded-xl bg-amber-50 text-emerald-700 ring-2 ui5-toggle-parity-override'
const toggleStyleCss = `.rounded-xl .sapMBtnInner{border-radius:.75rem!important}.bg-amber-50 .sapMBtnInner{background-color:#fffbeb!important}.text-emerald-700 .sapMBtnInner{color:#047857!important}.ring-2{box-shadow:inset 0 0 0 2px #d946ef!important}`
const viewport = { width: Number(process.env.UI5_BUTTON_PIXEL_VIEWPORT_WIDTH) || 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const allStates = [
  { name: 'default', story: 'default', text: 'Save', type: 'Default' },
  { name: 'emphasized', story: 'emphasized', text: 'Save', type: 'Emphasized' },
  { name: 'transparent', story: 'transparent', text: 'Save', type: 'Transparent' },
  { name: 'accept', story: 'accept', text: 'Accept', type: 'Accept' },
  { name: 'reject', story: 'reject', text: 'Reject', type: 'Reject' },
  { name: 'ghost', story: 'ghost', text: 'Save', type: 'Ghost' },
  { name: 'back', story: 'back', text: 'Back', type: 'Back' },
  { name: 'up', story: 'up', text: 'Up', type: 'Up' },
  { name: 'critical', story: 'critical', text: 'Critical', type: 'Critical' },
  { name: 'negative', story: 'negative', text: 'Negative', type: 'Negative' },
  { name: 'success', story: 'success', text: 'Success', type: 'Success' },
  { name: 'neutral', story: 'neutral', text: 'Neutral', type: 'Neutral' },
  { name: 'attention', story: 'attention', text: 'Attention', type: 'Attention' },
  { name: 'unstyled', story: 'unstyled', text: 'Unstyled', type: 'Unstyled' },
  { name: 'disabled', story: 'disabled', text: 'Save', type: 'Default', enabled: false },
  { name: 'with-icon', story: 'with-icon', text: 'Save', type: 'Default', icon: 'sap-icon://save' },
  { name: 'icon-after', story: 'icon-after', text: 'Save', type: 'Default', icon: 'sap-icon://save', iconFirst: false },
  { name: 'icon-only', story: 'icon-only', text: '', type: 'Default', icon: 'sap-icon://settings', ariaLabel: 'Settings' },
  { name: 'with-badge', story: 'with-badge', text: 'Notifications', type: 'Default', badge: { value: '7', animation: 'Update' } },
  { name: 'attention-badge', story: 'attention-badge', text: 'Notifications', type: 'Default', badgeStyle: 'Attention', badge: { value: '1', animation: 'Update' } },
]
const overflowToggleStates = [
  { name: 'toolbar-icon-only', story: 'toolbar', text: 'Follow', icon: 'sap-icon://add', inOverflow: false },
  { name: 'overflow-text', story: 'overflow-menu', text: 'Follow', icon: 'sap-icon://add', inOverflow: true },
  { name: 'overflow-pressed', story: 'overflow-menu-pressed', text: 'Follow', icon: 'sap-icon://add', inOverflow: true, pressed: true },
]
const overflowButtonStates = [
  { name: 'toolbar-icon-only', story: 'toolbar', text: 'Save', icon: 'sap-icon://save', tooltip: 'Save', inOverflow: false },
  { name: 'overflow-text', story: 'overflow-menu', text: 'Save', icon: 'sap-icon://save', tooltip: 'Save', inOverflow: true },
  { name: 'overflow-custom-tooltip', story: 'overflow-menu-with-tooltip', text: 'Save', icon: 'sap-icon://save', tooltip: 'More information', inOverflow: true },
]
const toggleStates = [
  { name: 'default', story: 'default', text: 'Follow', type: 'Default', icon: 'sap-icon://add', pressed: false },
  { name: 'pressed', story: 'pressed', text: 'Follow', type: 'Default', icon: 'sap-icon://add', pressed: true },
  { name: 'disabled', story: 'disabled', text: 'Follow', type: 'Default', icon: 'sap-icon://add', enabled: false },
  { name: 'unstyled', story: 'unstyled', text: 'Follow', type: 'Unstyled', icon: 'sap-icon://add', pressed: true },
  { name: 'focused', story: 'default', text: 'Follow', type: 'Default', icon: 'sap-icon://add', pressed: false, focus: true },
  { name: 'hovered', story: 'default', text: 'Follow', type: 'Default', icon: 'sap-icon://add', pressed: false, hover: true },
  { name: 'icon-only', story: 'icon-only', text: '', type: 'Default', icon: 'sap-icon://settings', pressed: false, ariaLabel: 'Settings' },
  { name: 'icon-only-focused', story: 'icon-only', text: '', type: 'Default', icon: 'sap-icon://settings', pressed: false, ariaLabel: 'Settings', focus: true },
  { name: 'icon-only-hovered', story: 'icon-only', text: '', type: 'Default', icon: 'sap-icon://settings', pressed: false, ariaLabel: 'Settings', hover: true },
]
const requestedStates = process.env.UI5_BUTTON_PIXEL_STATES?.split(',').map(value => value.trim()).filter(Boolean)
const states = overflowButtonOnly
  ? overflowButtonStates
  : overflowToggleOnly
    ? overflowToggleStates
    : toggleStyleOverride && requestedStates?.length
      ? toggleStates.filter(state => requestedStates.includes(state.name))
      : toggleOnly
        ? requestedStates?.length ? toggleStates.filter(state => requestedStates.includes(state.name)) : toggleStates
        : requestedStates?.length ? allStates.filter(state => requestedStates.includes(state.name)) : allStates
const storyPrefix = overflowButtonOnly ? 'sap-m-overflowtoolbarbutton' : overflowToggleOnly ? 'sap-m-overflowtoolbartogglebutton' : toggleOnly ? 'sap-m-togglebutton' : 'sap-m-button'
const referenceControl = overflowButtonOnly ? 'OverflowToolbarButton' : overflowToggleOnly ? 'OverflowToolbarToggleButton' : toggleOnly ? 'ToggleButton' : 'Button'

function referenceHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SAPUI5 Button reference</title>
    <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
    <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{box-sizing:border-box;width:724px;padding:16px}${toggleStyleOverride ? toggleStyleCss : ''}</style></head>
    <body class="sapUiBody"><main id="mount"></main><script>
      sap.ui.getCore().attachInit(function(){
        window.sapButton = new sap.m.${referenceControl}({id:'sap-button-reference'});
        window.sapButton.placeAt('mount');
        sap.ui.getCore().applyChanges();
        window.setButtonState = function(state, density) {
          document.documentElement.classList.toggle('sapUiSizeCompact', density === 'compact');
          document.body.classList.toggle('sapUiSizeCompact', density === 'compact');
          sapButton.setText(state.text || '');
          sapButton.setType(state.type || 'Default');
          sapButton.setIcon(state.icon || '');
          sapButton.setIconFirst(state.iconFirst !== false);
          sapButton.setEnabled(state.enabled !== false);
          sapButton.setTooltip(state.tooltip || null);
          if (typeof sapButton.setPressed === 'function') sapButton.setPressed(state.pressed === true);
          if (${overflowToggleOnly || overflowButtonOnly}) sapButton._bInOverflow = state.inOverflow === true;
          sapButton.invalidate();
          sapButton.removeBadgeCustomData();
          if (state.badge) {
            sapButton.setBadgeStyle(state.badgeStyle || 'Default');
            sapButton.addCustomData(new sap.m.BadgeCustomData({ value: state.badge.value, animation: state.badge.animation || 'Update' }));
          } else {
            sapButton.setBadgeStyle('Default');
          }
          sap.ui.getCore().applyChanges();
        };
        window.sapButtonPixelReferenceReady = true;
      });
    </script></body></html>`
}

async function waitFor(callback, { timeout = 45_000, description = 'condition' } = {}) {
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
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))))')
}

async function captureButton(client) {
  await waitForPaint(client)
  const bounds = await evaluate(client, `(() => {
    const element = document.querySelector('.sapMBtnBase');
    if (!element) throw new Error('Missing sap.m.Button root');
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const inner = element.querySelector('.sapMBtnInner');
    const innerStyle = inner && getComputedStyle(inner);
    const badge = element.querySelector('.sapMBadgeIndicator');
    const icon = element.querySelector('.sapMBtnIcon');
    const iconStyle = icon && getComputedStyle(icon);
    const iconBefore = icon && getComputedStyle(icon, '::before');
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, className: element.className, hasBadge: Boolean(badge),
      style: { color: style.color, background: style.backgroundColor, border: style.border, borderRadius: style.borderRadius, fontFamily: style.fontFamily, fontSize: style.fontSize },
      innerStyle: innerStyle && { color: innerStyle.color, background: innerStyle.backgroundColor, border: innerStyle.border, borderRadius: innerStyle.borderRadius, fontFamily: innerStyle.fontFamily, fontSize: innerStyle.fontSize, padding: innerStyle.padding },
      icon: iconStyle && { className: icon.className, content: icon.getAttribute('data-sap-ui-icon-content'), style: { color: iconStyle.color, fontFamily: iconStyle.fontFamily, fontSize: iconStyle.fontSize, lineHeight: iconStyle.lineHeight, width: iconStyle.width, height: iconStyle.height }, before: { content: iconBefore.content, fontFamily: iconBefore.fontFamily, fontSize: iconBefore.fontSize } } };
  })()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`Button has no rendered size: ${JSON.stringify(bounds)}`)
  const padding = bounds.hasBadge ? 10 : 0
  const clip = { x: Math.floor(bounds.x - padding), y: Math.floor(bounds.y - padding), width: Math.ceil(bounds.width + padding * 2), height: Math.ceil(bounds.height + padding * 2), scale: 1 }
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { ...bounds, png: Buffer.from(screenshot.data, 'base64') }
}

async function applyButtonInteraction(client, state) {
  if (!state.focus)
    await evaluate(client, `document.activeElement instanceof HTMLElement && document.activeElement.blur()`)
  if (state.focus)
    await evaluate(client, `document.querySelector('.sapMBtnBase')?.focus()`)
  if (state.hover) {
    const point = await evaluate(client, `(() => {const rect=document.querySelector('.sapMBtnBase')?.getBoundingClientRect();return rect?{x:rect.x+rect.width/2,y:rect.y+rect.height/2}:null})()`)
    if (!point)
      throw new Error('ToggleButton root is missing for hover comparison.')
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: point.x, y: point.y })
  }
  else {
    // Clear the previous state's real pointer hover before capturing the next state.
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 2, y: viewport.height - 2 })
  }
}

function compare(reference, candidate) {
  const ref = PNG.sync.read(reference.png)
  const actual = PNG.sync.read(candidate.png)
  if (ref.width !== actual.width || ref.height !== actual.height)
    return { pixels: null, error: `size differs: SAP ${ref.width}x${ref.height}, Vue ${actual.width}x${actual.height}` }
  const diff = new PNG({ width: ref.width, height: ref.height })
  const pixels = pixelmatch(ref.data, actual.data, diff.data, ref.width, ref.height, { threshold: 0.05 })
  return { pixels, diff: PNG.sync.write(diff), error: pixels ? `${pixels} differing pixels (${(pixels / (ref.width * ref.height) * 100).toFixed(3)}%)` : undefined }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-button-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
let debugDirectory
const referenceServer = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml())
})
referenceServer.listen(0, '127.0.0.1')
await once(referenceServer, 'listening')
const referencePort = referenceServer.address().port
const errors = []
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, { description: 'Edge debugging port' })
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), { description: 'Edge page target' })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, `http://127.0.0.1:${referencePort}/`)
  await waitFor(async () => {
    const ready = await evaluate(client, 'window.sapButtonPixelReferenceReady === true')
    if (!ready)
      return false
    return true
  }, { timeout: 30_000, description: 'SAPUI5 1.153 Button (check the SAPUI5 boot script and network access)' }).catch(async (error) => {
    const details = await evaluate(client, `({ readyState: document.readyState, sap: !!window.sap, body: document.body?.innerText, scripts: [...document.scripts].map(script => ({ src: script.src, readyState: script.readyState })), title: document.title })`)
    throw new Error(`${error.message}\nBrowser state: ${JSON.stringify(details)}\nPage errors: ${errors.join(' | ')}`)
  })
  await waitFor(() => evaluate(client, `(() => [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'))()`), { timeout: 30_000, description: 'SAP Horizon text font' })

  const referenceCaptures = new Map()
  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      await evaluate(client, `setButtonState(${JSON.stringify(state)}, ${JSON.stringify(density)})`)
      await applyButtonInteraction(client, state)
      if (toggleStyleOverride)
        await evaluate(client, `document.querySelector('#sap-button-reference')?.classList.add(...${JSON.stringify(toggleStyleClass.split(' '))})`)
      referenceCaptures.set(`${density}/${state.name}`, await captureButton(client))
    }
  }

  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      const reference = referenceCaptures.get(`${density}/${state.name}`)
      await navigate(client, `${storybookUrl}/iframe.html?id=${storyPrefix}--${state.story}&viewMode=story`)
      await waitFor(() => evaluate(client, `!!document.querySelector('.sapMBtnBase')`), { timeout: 15_000, description: `Vue Button ${state.name}` }).catch(async (error) => {
        const page = await evaluate(client, `({ url: location.href, title: document.title, state: document.readyState, body: document.body?.innerText, errors: [...document.querySelectorAll('[data-storybook-error]')].map(node => node.textContent) })`)
        throw new Error(`${error.message}\nStorybook page: ${JSON.stringify(page)}`)
      })
      if (state.badge) {
        await waitFor(() => evaluate(client, `!!document.querySelector('.sapMBadgeIndicator')`), { timeout: 10_000, description: `Vue Button badge ${state.name}` }).catch(async (error) => {
          const html = await evaluate(client, `document.querySelector('.sapMBtnBase')?.outerHTML`)
          throw new Error(`${error.message}\nVue button DOM: ${html}`)
        })
      }
      await evaluate(client, `(() => { document.documentElement.classList.toggle('sapUiSizeCompact', ${JSON.stringify(density)} === 'compact'); document.body.classList.toggle('sapUiSizeCompact', ${JSON.stringify(density)} === 'compact'); })()`)
      await applyButtonInteraction(client, state)
      if (toggleStyleOverride) {
        await evaluate(client, `(() => {
          const style = document.createElement('style');
          style.textContent = ${JSON.stringify(toggleStyleCss)};
          document.head.append(style);
          const root = document.querySelector('.sapMToggleButton');
          if (!root) throw new Error('ToggleButton root is missing for the override comparison.');
          root.classList.add(...${JSON.stringify(toggleStyleClass.split(' '))});
        })()`)
      }
      const candidate = await captureButton(client)
      const comparison = compare(reference, candidate)
      if (process.env.UI5_BUTTON_PIXEL_KEEP_DEBUG === '1' && (state.badge || comparison.error)) {
        debugDirectory ??= await mkdtemp(join(tmpdir(), 'ui5-button-badge-debug-'))
        const prefix = `${density}-${state.name}`
        await Promise.all([
          writeFile(join(debugDirectory, `${prefix}-sap.png`), reference.png),
          writeFile(join(debugDirectory, `${prefix}-vue.png`), candidate.png),
          comparison.diff && writeFile(join(debugDirectory, `${prefix}-diff.png`), comparison.diff),
        ].filter(Boolean))
      }
      const errorsForState = []
      if (comparison.error)
        errorsForState.push(`${comparison.error}${toggleStyleOverride ? `; classes SAP=${reference.className}, Vue=${candidate.className}` : ''}`)
      if (reference.width !== candidate.width || reference.height !== candidate.height)
        errorsForState.push(`bounds differ: SAP ${reference.width}x${reference.height}, Vue ${candidate.width}x${candidate.height}`)
      if (JSON.stringify(reference.style) !== JSON.stringify(candidate.style) || JSON.stringify(reference.innerStyle) !== JSON.stringify(candidate.innerStyle))
        errorsForState.push(`computed styles differ: SAP ${JSON.stringify(reference.style)} ${JSON.stringify(reference.innerStyle)}, Vue ${JSON.stringify(candidate.style)} ${JSON.stringify(candidate.innerStyle)}`)
      if (comparison.error && reference.icon && candidate.icon && JSON.stringify(reference.icon) !== JSON.stringify(candidate.icon))
        errorsForState.push(`icon differs: SAP ${JSON.stringify(reference.icon)}, Vue ${JSON.stringify(candidate.icon)}`)
      if (errorsForState.length)
        errors.push(`${density}/${state.name}: ${errorsForState.join('; ')}`)
      else
        process.stdout.write(`PASS ${density}/${state.name}: ${reference.width}x${reference.height}, exact pixels\n`)
    }
  }

  if (errors.length)
    throw new Error(errors.join('\n'))
}
finally {
  await client?.close().catch(() => {})
  referenceServer.close()
  if (edge && edge.exitCode == null) {
    const edgeExited = once(edge, 'exit')
    edge.kill()
    await Promise.race([edgeExited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
  if (debugDirectory)
    process.stdout.write(`Badge pixel debug images: ${debugDirectory}\n`)
}
