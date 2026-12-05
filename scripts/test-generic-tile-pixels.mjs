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
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: Number(process.env.UI5_GENERIC_TILE_VIEWPORT_WIDTH ?? 756), height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const common = { header: 'Revenue', subheader: 'Quarterly overview' }
const sampleImage = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'32\' height=\'32\' viewBox=\'0 0 32 32\'%3E%3Crect width=\'32\' height=\'32\' fill=\'%230070f2\'/%3E%3C/svg%3E'
const states = [
  { name: 'content-one-by-one', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne' } },
  { name: 'content-two-by-one', props: { ...common, mode: 'ContentMode', frameType: 'TwoByOne' } },
  { name: 'content-one-by-half', props: { ...common, mode: 'ContentMode', frameType: 'OneByHalf' } },
  { name: 'content-two-by-half', props: { ...common, mode: 'ContentMode', frameType: 'TwoByHalf' } },
  { name: 'content-two-thirds', props: { ...common, mode: 'ContentMode', frameType: 'TwoThirds' } },
  { name: 'content-auto-frame', props: { ...common, mode: 'ContentMode', frameType: 'Auto' } },
  { name: 'content-stretch', props: { ...common, mode: 'ContentMode', frameType: 'Stretch' } },
  { name: 'header-mode', props: { ...common, mode: 'HeaderMode', frameType: 'OneByOne' } },
  { name: 'article-mode', props: { ...common, mode: 'ArticleMode', frameType: 'OneByOne' } },
  { name: 'action-mode', props: { ...common, mode: 'ActionMode', frameType: 'TwoByOne' } },
  { name: 'line-mode', props: { ...common, mode: 'LineMode', appShortcut: 'Finance', systemInfo: 'EU West' } },
  { name: 'background-image', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', backgroundImage: sampleImage } },
  { name: 'header-image', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', headerImage: sampleImage, imageDescription: 'Blue square' } },
  { name: 'system-info-shortcut', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', systemInfo: 'EU West', appShortcut: 'Finance' } },
  { name: 'icon-one-by-one', props: { ...common, mode: 'IconMode', frameType: 'OneByOne', tileIcon: 'sap-icon://world', backgroundColor: '#0070f2' } },
  { name: 'icon-one-by-one-default', props: { ...common, mode: 'IconMode', frameType: 'OneByOne', tileIcon: 'sap-icon://world' } },
  { name: 'icon-two-by-half-badge', props: { ...common, mode: 'IconMode', frameType: 'TwoByHalf', tileBadge: ' NEW ', backgroundColor: '#0070f2' } },
  { name: 'tile-info-badge', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', badge: { text: 'NEW', src: 'sap-icon://world' } } },
  { name: 'loading', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', state: 'Loading' } },
  { name: 'failed', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', state: 'Failed', failedText: 'Could not load revenue' } },
  { name: 'disabled', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', state: 'Disabled' } },
  { name: 'url', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne', url: '/details' } },
  { name: 'content-focus', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne' }, interaction: 'focus' },
  { name: 'content-hover', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne' }, interaction: 'hover' },
  { name: 'content-pressed', props: { ...common, mode: 'ContentMode', frameType: 'OneByOne' }, interaction: 'pressed' },
  { name: 'responsive-two-by-one', props: { ...common, mode: 'ContentMode', frameType: 'TwoByOne', sizeBehavior: 'Responsive' } },
]
const requestedStates = process.env.UI5_GENERIC_TILE_STATES?.split(',').map(value => value.trim()).filter(Boolean)
const comparedStates = requestedStates?.length ? states.filter(state => requestedStates.includes(state.name)) : states
if (requestedStates?.length && comparedStates.length !== requestedStates.length)
  throw new Error(`Unknown GenericTile pixel states: ${requestedStates.filter(name => !states.some(state => state.name === name)).join(', ')}`)

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}*,*::before,*::after{animation:none!important;transition:none!important}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){window.render=function(density,props){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.documentElement.classList.toggle('sapUiSizeCozy',density==='cozy');document.body.classList.toggle('sapUiSizeCozy',density==='cozy');window.control?.destroy();document.getElementById('mount').innerHTML='';const content=new sap.m.TileContent({footer:'Updated today',content:new sap.m.Text({text:'$4.2M'})});const tileProps={...props};if(tileProps.badge)tileProps.badge=new sap.m.TileInfo(tileProps.badge);window.control=new sap.m.GenericTile({id:'sap-generic-tile-reference',...tileProps,tileContent:[content]});window.control.placeAt('mount');sap.ui.getCore().applyChanges();window.controlReady=true}});</script></body></html>`

const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-generic-tile-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  const references = new Map()
  for (const density of ['cozy', 'compact']) {
    for (const state of comparedStates) {
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(state.props)})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-generic-tile-reference.sapMGT"))'), 'SAPUI5 GenericTile')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAP Horizon fonts')
      if (state.interaction)
        await applyInteraction(client, '#sap-generic-tile-reference', state.interaction, 'sap')
      references.set(`${state.name}:${density}`, { ...await capture(client, '#sap-generic-tile-reference'), layout: await measure(client, '#sap-generic-tile-reference') })
      if (state.interaction === 'pressed')
        await releasePointer(client, '#sap-generic-tile-reference')
    }
  }

  for (const density of ['cozy', 'compact']) {
    for (const state of comparedStates) {
      const args = encodeURIComponent(Object.entries(state.props).filter(([, value]) => value === null || typeof value !== 'object').map(([key, value]) => `${key}:${value}`).join(';'))
      const story = ({
        'icon-one-by-one': 'icon-one-by-one',
        'icon-one-by-one-default': 'icon-one-by-one-default',
        'icon-two-by-half-badge': 'icon-two-by-half-badge',
        'tile-info-badge': 'tile-info-badge',
        'line-mode': 'line-mode',
        'background-image': 'background-image',
        'header-image': 'header-image',
        'system-info-shortcut': 'system-info-shortcut',
        'failed': 'failed',
      })[state.name] ?? 'basic'
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-generictile--${story}&viewMode=story&args=${args}`)
      await evaluate(client, `(() => {const style=document.createElement('style');style.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';document.head.appendChild(style)})()`)
      const expectedModeClass = {
        ContentMode: null,
        HeaderMode: 'sapMGTHeaderMode',
        IconMode: 'sapMGTIconMode',
        ArticleMode: 'sapMGTArticleMode',
        ActionMode: 'sapMGTActionMode',
        LineMode: 'sapMGTLineMode',
      }[state.props.mode]
      let vuePropsSnapshot
      try {
        await waitFor(async () => {
          vuePropsSnapshot = await evaluate(client, `(() => {
        const tile = document.querySelector('.sapMGT')
        if (!tile) return null
        const mode = !${JSON.stringify(expectedModeClass)} || tile.classList.contains(${JSON.stringify(expectedModeClass)})
        const loadState = ${JSON.stringify(state.props.state ?? 'Loaded')} === tile.className.match(/sapMGTState(\\w+)/)?.[1]
        const backgroundColor = ${JSON.stringify(state.props.backgroundColor ?? null)}
        const background = !backgroundColor || (${JSON.stringify(state.props.frameType === 'OneByOne')}
          ? tile.style.backgroundColor === 'rgb(0, 112, 242)'
          : ${JSON.stringify(Boolean(state.props.tileBadge))}
            ? getComputedStyle(tile.querySelector('.sapMGTTileIcon')).color === 'rgb(0, 112, 242)'
            : tile.querySelector('.sapMGTTwoByHalfIcon')?.style.backgroundColor === 'rgb(0, 112, 242)')
        const icon = !${JSON.stringify(state.props.tileIcon?.startsWith('sap-icon://') ?? false)} || Boolean(tile.querySelector('.sapMGTTileIcon[data-sap-ui-icon-content]'))
        const badge = !${JSON.stringify(Boolean(state.props.tileBadge))} || Boolean(tile.querySelector('.sapMGTileBadge'))
        const tileInfoBadge = !${JSON.stringify(Boolean(state.props.badge))} || (tile.querySelector('.sapMGTBadgeText')?.textContent === 'NEW' && Boolean(tile.querySelector('.sapMGTBadge .sapUiIcon')))
        return { ready: mode && loadState && background && icon && badge && tileInfoBadge, mode, loadState, background, icon, badge, tileInfoBadge, className: tile.className, style: tile.getAttribute('style'), text: tile.textContent.trim() }
          })()`)
          return vuePropsSnapshot?.ready
        }, `Vue GenericTile props ${state.name}`, 10_000)
      }
      catch (error) {
        throw new Error(`${error instanceof Error ? error.message : String(error)}: ${JSON.stringify(vuePropsSnapshot)}`)
      }
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue Horizon fonts')
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.documentElement.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy');document.body.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy');document.body.classList.add('sapUiBody')})()`)
      if (state.interaction)
        await applyInteraction(client, '.sapMGT', state.interaction, 'vue')
      await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
      const reference = references.get(`${state.name}:${density}`)
      const actual = await capture(client, '.sapMGT')
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
        ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
        : -1
      if (diff !== 0 || Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height)) {
        if (process.env.UI5_GENERIC_TILE_KEEP_FAILURE_IMAGES === '1' && diff >= 0) {
          const diffPng = new PNG({ width: refPng.width, height: refPng.height })
          pixelmatch(refPng.data, actualPng.data, diffPng.data, refPng.width, refPng.height, { threshold: 0.05 })
          await writeFile(join(tmpdir(), `${state.name}-${density}-sap.png`), reference.png)
          await writeFile(join(tmpdir(), `${state.name}-${density}-vue.png`), actual.png)
          await writeFile(join(tmpdir(), `${state.name}-${density}-diff.png`), PNG.sync.write(diffPng))
        }
        const compactLayout = layout => layout.map(({ className, x, y, width, height, background, color, font }) => ({ className, x, y, width, height, background, color, font }))
        throw new Error(`${state.name}/${density}: pixel diff ${diff}; SAP ${reference.width}x${reference.height}, Vue ${actual.width}x${actual.height}; ${JSON.stringify({ sap: compactLayout(reference.layout), vue: compactLayout(await measure(client, '.sapMGT')) })}`)
      }
      process.stdout.write(`PASS ${state.name}/${density}: exact GenericTile pixels (${reference.width}x${reference.height})\n`)
      if (state.interaction === 'pressed')
        await releasePointer(client, '.sapMGT')
    }
  }
}
finally {
  if (client) {
    await client.Browser.close().catch(() => {})
    await client.close()
  }
  if (edge && !edge.killed) {
    edge.kill()
    await Promise.race([once(edge, 'exit'), delay(3000)])
  }
  server.close()
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function navigate(cdp, url) {
  await cdp.Page.navigate({ url })
  await waitFor(() => evaluate(cdp, 'document.readyState !== "loading"'), `page ${url}`)
}

async function evaluate(cdp, expression) {
  const result = await cdp.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails))
  return result.result.value
}

async function capture(cdp, selector) {
  await evaluate(cdp, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('missing GenericTile ${selector}');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`GenericTile has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}

async function applyInteraction(cdp, selector, interaction, framework) {
  if (interaction === 'focus') {
    await evaluate(cdp, `document.querySelector(${JSON.stringify(selector)})?.focus({ preventScroll: true })`)
  }
  else if (interaction === 'pressed') {
    const eventType = framework === 'sap' ? 'touchstart' : 'pointerdown'
    await evaluate(cdp, `document.querySelector(${JSON.stringify(selector)})?.dispatchEvent(new Event(${JSON.stringify(eventType)}, { bubbles: true, cancelable: true }))`)
  }
  else {
    const bounds = await evaluate(cdp, `(() => {const r=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();return r&&{x:r.x+Math.floor(r.width/2),y:r.y+Math.floor(r.height/2)}})()`)
    if (!bounds)
      throw new Error(`Cannot ${interaction} missing GenericTile ${selector}`)
    await cdp.Input.dispatchMouseEvent({ type: 'mouseMoved', x: bounds.x, y: bounds.y })
  }
  await evaluate(cdp, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
}

async function releasePointer(cdp, selector) {
  await evaluate(cdp, `document.querySelector(${JSON.stringify(selector)})?.dispatchEvent(new Event('pointerup', { bubbles: true, cancelable: true }))`)
}

async function measure(cdp, selector) {
  return evaluate(cdp, `(() => {const root=document.querySelector(${JSON.stringify(selector)});const describe=el=>{const r=el.getBoundingClientRect();const s=getComputedStyle(el);return {tag:el.tagName,className:el.className,text:(el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,48),x:r.x,y:r.y,width:r.width,height:r.height,display:s.display,position:s.position,padding:s.padding,margin:s.margin,color:s.color,background:s.backgroundColor,font:s.font,lineHeight:s.lineHeight}};return [root,...root.querySelectorAll('[class]')].slice(0,24).map(el=>describe(el))})()`)
}

async function waitFor(callback, description, timeout = 45_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}
