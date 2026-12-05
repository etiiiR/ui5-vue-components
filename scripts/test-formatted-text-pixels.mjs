import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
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
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const isGenericTag = process.env.UI5_PIXEL_CONTROL === 'generic-tag'
const controlLabel = isGenericTag ? 'GenericTag' : 'FormattedText'
const referenceId = isGenericTag ? 'sap-generic-tag-reference' : 'sap-formatted-text-reference'
const controlSelector = isGenericTag ? '.sapMGenericTag' : '.sapMFT'
const storyId = isGenericTag ? 'sap-m-generictag--basic' : 'sap-m-formattedtext--basic'
const genericTagProps = {
  text: process.env.UI5_GENERIC_TAG_TEXT || 'Quarterly revenue',
  status: process.env.UI5_GENERIC_TAG_STATUS || 'Success',
  design: process.env.UI5_GENERIC_TAG_DESIGN || 'Full',
  valueState: process.env.UI5_GENERIC_TAG_VALUE_STATE || 'None',
}
const allGenericTagVariants = isGenericTag
  ? [
      { name: 'success', ...genericTagProps },
      { name: 'error', ...genericTagProps, status: 'Error' },
      { name: 'warning', ...genericTagProps, status: 'Warning' },
      { name: 'information', ...genericTagProps, status: 'Information' },
      { name: 'neutral', ...genericTagProps, status: 'None' },
      { name: 'error-value-state', ...genericTagProps, status: 'Warning', valueState: 'Error' },
      { name: 'status-icon-hidden', ...genericTagProps, status: 'Warning', design: 'StatusIconHidden' },
      { name: 'long-text', ...genericTagProps, text: 'Quarterly revenue increased across all regions' },
      { name: 'focus', ...genericTagProps, visualState: 'focus' },
      { name: 'hover', ...genericTagProps, visualState: 'hover' },
      { name: 'active', ...genericTagProps, visualState: 'active' },
      { name: 'overflow', ...genericTagProps, text: 'Quarterly revenue increased across all regions worldwide', visualState: 'overflow' },
    ]
  : [{ name: 'default', ...genericTagProps }]
const requestedGenericTagVariants = process.env.UI5_GENERIC_TAG_VARIANTS?.split(',').map(value => value.trim()).filter(Boolean)
const genericTagVariants = requestedGenericTagVariants?.length
  ? allGenericTagVariants.filter(variant => requestedGenericTagVariants.includes(variant.name))
  : allGenericTagVariants
const referenceMarkup = isGenericTag
  ? `<div id="${referenceId}"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density,settings){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.documentElement.classList.toggle('sapUiSizeCozy',density==='cozy');document.body.classList.toggle('sapUiSizeCozy',density==='cozy');if(window.control){window.control.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.control=new sap.m.GenericTag({id:'${referenceId}',...settings});window.control.placeAt('mount');sap.ui.getCore().applyChanges();window.controlReady=true}})</script>`
  : `<main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.documentElement.classList.toggle('sapUiSizeCozy',density==='cozy');document.body.classList.toggle('sapUiSizeCozy',density==='cozy');if(window.control){window.control.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.control=new sap.m.FormattedText({id:'${referenceId}',htmlText:'<p>Some <strong>formatted</strong> text and <a href="https://example.com">a link</a>.</p>'});window.control.placeAt('mount');sap.ui.getCore().applyChanges();window.controlReady=true}})</script>`
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = (rtl = false) => `<!doctype html><html lang="en"${rtl ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge"${rtl ? ' data-sap-ui-rtl="true"' : ''} data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main>${referenceMarkup}</body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  const rtl = new URL(_request.url ?? '/', 'http://127.0.0.1').searchParams.has('rtl')
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml(rtl))
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-formatted-text-pixels-'))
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

  for (const density of ['cozy', 'compact']) {
    for (const direction of isGenericTag ? ['ltr', 'rtl'] : ['ltr']) {
      for (const variant of genericTagVariants) {
        const settings = isGenericTag ? Object.fromEntries(Object.entries(variant).filter(([key]) => key !== 'name' && key !== 'visualState')) : undefined
        await navigate(client, `http://127.0.0.1:${server.address().port}/${direction === 'rtl' ? '?rtl=true' : ''}`)
        await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
        await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(settings)})`)
        await waitFor(() => evaluate(client, `Boolean(document.querySelector("#${referenceId}${controlSelector}"))`), `SAPUI5 ${controlLabel}`)
        // The bootstrap can report ready before the Horizon theme CSS applies; wait for the theme font.
        await waitFor(() => evaluate(client, '(sap.ui.getCore().isThemeApplied?.() ?? true) && getComputedStyle(document.body).fontFamily.includes("72")'), 'SAPUI5 Horizon theme')
        await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
        if (isGenericTag)
          await applyGenericTagVisualState(client, variant.visualState, `#${referenceId}${controlSelector}`)
        if (isGenericTag)
          await evaluate(client, 'document.documentElement.style.overflowY="scroll"')
        const reference = await capture(client, `#${referenceId}`)

        const args = encodeURIComponent(Object.entries(settings ?? {}).map(([key, value]) => `${key}:${value}`).join(';'))
        await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story${isGenericTag ? `&args=${args}` : ''}`)
        await waitFor(() => evaluate(client, `Boolean(document.querySelector("${controlSelector}"))`), `Vue ${controlLabel} story`)
        await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
        if (isGenericTag) {
          await evaluate(client, `document.documentElement.dir=${JSON.stringify(direction)};document.body.dir=${JSON.stringify(direction)}`)
          await applyGenericTagVisualState(client, variant.visualState, controlSelector)
        }
        await evaluate(client, 'document.documentElement.style.overflowY="scroll"')
        await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.documentElement.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy');document.body.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy')})()`)
        await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 4, y: viewport.height - 4 })
        const actual = await capture(client, controlSelector)
        const refPng = PNG.sync.read(reference.png)
        const actualPng = PNG.sync.read(actual.png)
        const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
        const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
        if (diff !== 0 || Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height) || Math.abs(reference.x - actual.x) > 0.5 || Math.abs(reference.y - actual.y) > 0.5) {
          let bounds = 'unavailable'
          if (diffImage && diff > 0) {
            let left = diffImage.width
            let top = diffImage.height
            let right = 0
            let bottom = 0
            for (let y = 0; y < diffImage.height; y++) {
              for (let x = 0; x < diffImage.width; x++) {
                if (diffImage.data[(y * diffImage.width + x) * 4 + 3] > 0) {
                  left = Math.min(left, x)
                  top = Math.min(top, y)
                  right = Math.max(right, x)
                  bottom = Math.max(bottom, y)
                }
              }
            }
            bounds = `${left},${top}-${right},${bottom}`
          }
          const layoutSummary = value => ({ root: value.metrics.root, children: value.metrics.descendants.map(item => ({ className: item.className, x: item.x, y: item.y, width: item.width, height: item.height, padding: item.padding, margin: item.margin, background: item.background, color: item.color, fontFamily: item.fontFamily, iconContent: item.iconContent, before: item.before })) })
          throw new Error(`${density} ${direction} ${variant.name}: pixels=${diff}, bounds=${bounds}; SAP ${JSON.stringify(layoutSummary(reference))} vs Vue ${JSON.stringify(layoutSummary(actual))}`)
        }
        process.stdout.write(`PASS ${density} ${direction} ${variant.name}: SAPUI5 and Vue ${controlLabel} match (${reference.width}x${reference.height})\n`)
      }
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
    throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser evaluation failed')
  return result.result.value
}

async function applyGenericTagVisualState(cdp, state, selector) {
  if (state === 'rtl') {
    await evaluate(cdp, 'document.documentElement.dir="rtl";document.body.dir="rtl"')
  }
  else if (state === 'focus') {
    await evaluate(cdp, 'document.documentElement.classList.add("sap-desktop");document.body.tabIndex=0;document.body.focus()')
    await cdp.Input.dispatchKeyEvent({ type: 'keyDown', key: 'Tab', code: 'Tab' })
    await cdp.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Tab', code: 'Tab' })
    const focused = await evaluate(cdp, `document.activeElement===document.querySelector(${JSON.stringify(selector)})`)
    if (!focused)
      throw new Error(`Failed to focus ${selector}`)
  }
  else if (state === 'hover') {
    const point = await evaluate(cdp, `(() => {const rect=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();return rect&&{x:rect.left+rect.width/2,y:rect.top+rect.height/2}})()`)
    if (point)
      await cdp.Input.dispatchMouseEvent({ type: 'mouseMoved', x: point.x, y: point.y })
  }
  else if (state === 'active' || state === 'overflow') {
    const className = state === 'active' ? 'sapMGenericTagActive' : 'sapMGenericTagOverflowToolbar'
    await evaluate(cdp, `document.querySelector(${JSON.stringify(selector)})?.classList.add(${JSON.stringify(className)})`)
  }
}

async function waitFor(callback, label) {
  for (let attempt = 0; attempt < 180; attempt++) {
    const result = await callback()
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const rect=n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {tag:n.tagName,className:n.className,text:n.textContent.trim(),iconContent:n.getAttribute('data-sap-ui-icon-content'),before:getComputedStyle(n,'::before').content,x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,color:s.color,letterSpacing:s.letterSpacing,textDecoration:s.textDecoration,outline:s.outline,outlineOffset:s.outlineOffset,padding:s.padding,margin:s.margin,boxShadow:s.boxShadow,background:s.background,backgroundPosition:s.backgroundPosition}};const pseudo=p=>{const s=getComputedStyle(el,p);return {content:s.content,position:s.position,inset:s.inset,border:s.border,borderRadius:s.borderRadius}};const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,metrics:{root:rect(el),before:pseudo('::before'),after:pseudo('::after'),children:[...el.children].map(rect),descendants:[...el.querySelectorAll('*')].map(rect)}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(screenshot.data, 'base64') }
}
