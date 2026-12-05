import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density,mode,backgroundDesign,inset,showSeparators,disabledFirst,selectedFirst,activeFirst,multiSelectMode,footerText,noDataText,empty){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.list){window.list.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.list=new sap.m.List({id:'sap-list-base',headerText:'Products',footerText:footerText||null,noDataText:noDataText||null,backgroundDesign:backgroundDesign,inset:inset,showSeparators:showSeparators,mode:mode,multiSelectMode:multiSelectMode});if(!empty){[['Notebook Basic 15','Computer system'],['Comfort Easy','Recreation'],['Ergo Screen','Flat screen monitor']].forEach(function(item,index){window.list.addItem(new sap.m.StandardListItem({title:item[0],description:item[1],enabled:!(disabledFirst&&index===0),selected:!!(selectedFirst&&index===0),type:activeFirst&&index===0?'Active':'Inactive'}))})}window.list.placeAt('mount');sap.ui.getCore().applyChanges();window.ready=true}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-list-pixels-'))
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

  const stories = [
    { name: 'Basic', id: 'sap-m-list--basic', mode: 'None' },
    { name: 'MultiSelect', id: 'sap-m-list--multi-select', mode: 'MultiSelect' },
    { name: 'MultiSelectSelectAll', id: 'sap-m-list--multi-select-select-all', mode: 'MultiSelect', multiSelectMode: 'SelectAll' },
    { name: 'SingleSelect', id: 'sap-m-list--single-select', mode: 'SingleSelect' },
    { name: 'SingleSelectSelected', id: 'sap-m-list--single-select-selected', mode: 'SingleSelect', selectedFirst: true },
    { name: 'SingleSelectLeft', id: 'sap-m-list--single-select-left', mode: 'SingleSelectLeft' },
    { name: 'SingleSelectMaster', id: 'sap-m-list--single-select-master', mode: 'SingleSelectMaster' },
    { name: 'Delete', id: 'sap-m-list--delete', mode: 'Delete' },
    { name: 'TransparentInset', id: 'sap-m-list--transparent', mode: 'None', backgroundDesign: 'Transparent', inset: true },
    { name: 'Focus', id: 'sap-m-list--basic', mode: 'None', focus: true },
    { name: 'DisabledRows', id: 'sap-m-list--disabled-rows', mode: 'None', disabledFirst: true },
    { name: 'MultiSelectSelected', id: 'sap-m-list--multi-select-selected', mode: 'MultiSelect', selectedFirst: true },
    { name: 'ActiveRowsHover', id: 'sap-m-list--active-rows', mode: 'None', activeFirst: true, hover: true },
    { name: 'ActiveRowsPressed', id: 'sap-m-list--active-rows-pressed', mode: 'None', activeFirst: true, pressed: true },
    { name: 'ResponsivePhoneWidth', id: 'sap-m-list--responsive', mode: 'None', viewportWidth: 360 },
    { name: 'ResponsiveWideWidth', id: 'sap-m-list--responsive', mode: 'None', viewportWidth: 1280 },
    { name: 'Footer', id: 'sap-m-list--footer', mode: 'None', footerText: '3 products' },
    { name: 'NoData', id: 'sap-m-list--no-data', mode: 'None', noDataText: 'No products', empty: true },
  ]
  const storiesToRun = stories.filter(story => !process.env.UI5_LIST_PIXEL_STORY || story.name === process.env.UI5_LIST_PIXEL_STORY)
  for (const density of ['cozy', 'compact']) {
    for (const story of storiesToRun) {
      await client.Page.setDeviceMetricsOverride({ ...viewport, width: story.viewportWidth ?? viewport.width })
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(story.mode)},${JSON.stringify(story.backgroundDesign ?? 'Solid')},${JSON.stringify(story.inset ?? false)},${JSON.stringify(story.showSeparators ?? 'All')},${JSON.stringify(story.disabledFirst ?? false)},${JSON.stringify(story.selectedFirst ?? false)},${JSON.stringify(story.activeFirst ?? false)},${JSON.stringify(story.multiSelectMode ?? 'Default')},${JSON.stringify(story.footerText ?? null)},${JSON.stringify(story.noDataText ?? null)},${JSON.stringify(story.empty ?? false)})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-list-base.sapMList"))'), 'SAPUI5 List')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      await evaluate(client, `Promise.all([document.fonts.load('14px "72"'),document.fonts.load('16px "72"')])`)
      await disableMotion(client)
      if (story.focus)
        await evaluate(client, 'document.querySelector(".sapMLIBFocusable")?.focus({focusVisible:true})')
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: story.hover ? 120 : viewport.width - 4, y: story.hover ? 88 : viewport.height - 4 })
      if (story.pressed)
        await client.Input.dispatchMouseEvent({ type: 'mousePressed', x: 120, y: 88, button: 'left', clickCount: 1 })
      if (story.pressed) {
        await client.Input.dispatchMouseEvent({ type: 'mouseReleased', x: 120, y: 88, button: 'left', clickCount: 1 })
        await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        await delay(140)
      }
      const reference = await capture(client, '#sap-list-base')

      await navigate(client, `${storybookUrl}/iframe.html?id=${story.id}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMList"))'), 'Vue List story')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate(client, `Promise.all([document.fonts.load('14px "72"'),document.fonts.load('16px "72"')])`)
      await disableMotion(client)
      await evaluate(client, `(() => {for(const node of [document.documentElement,document.body]){node.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');node.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy');node.classList.remove('sapUiSizeCondensed')}})()`)
      if (story.focus)
        await evaluate(client, 'document.querySelector(".sapMLIBFocusable")?.focus({focusVisible:true})')
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: story.hover ? 120 : viewport.width - 4, y: story.hover ? 88 : viewport.height - 4 })
      if (story.pressed)
        await client.Input.dispatchMouseEvent({ type: 'mousePressed', x: 120, y: 88, button: 'left', clickCount: 1 })
      if (story.pressed) {
        await client.Input.dispatchMouseEvent({ type: 'mouseReleased', x: 120, y: 88, button: 'left', clickCount: 1 })
        await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        await delay(140)
      }
      const actual = await capture(client, '.sapMList')
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
      const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
      if (diff !== 0 || Math.floor(reference.width) !== Math.floor(actual.width) || Math.floor(reference.height) !== Math.floor(actual.height)) {
        const debugDirectory = join(process.cwd(), '.list-pixel-debug')
        await mkdir(debugDirectory, { recursive: true })
        const { png: _referencePng, ...referenceDetails } = reference
        const { png: _actualPng, ...actualDetails } = actual
        await Promise.all([
          writeFile(join(debugDirectory, `${density}-${story.name}-reference.png`), reference.png),
          writeFile(join(debugDirectory, `${density}-${story.name}-actual.png`), actual.png),
          ...(diffImage ? [writeFile(join(debugDirectory, `${density}-${story.name}-diff.png`), PNG.sync.write(diffImage))] : []),
          writeFile(join(debugDirectory, `${density}-${story.name}-details.json`), JSON.stringify({ reference: referenceDetails, actual: actualDetails }, null, 2)),
        ])
        throw new Error(`${density} ${story.name}: pixels=${diff}; SAP List ${reference.width}x${reference.height} ${JSON.stringify(referenceDetails)} vs Vue List ${JSON.stringify(actualDetails)}`)
      }
      process.stdout.write(`PASS ${density} ${story.name}: SAPUI5 and Vue List match exactly (${reference.width}x${reference.height})\n`)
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
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await rm(tempRoot, { recursive: true, force: true })
      break
    }
    catch (error) {
      if (error.code !== 'EBUSY') {
        console.error('Could not remove the temporary Edge test profile:', error)
        process.exitCode = 1
        break
      }
      if (attempt === 4) {
        console.error('Could not remove the temporary Edge test profile after closing Edge:', error)
        process.exitCode = 1
      }
      await delay(250)
    }
  }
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

async function disableMotion(cdp) {
  await evaluate(cdp, `(() => { const style=document.createElement('style'); style.textContent='*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.append(style) })()`)
}

async function waitFor(callback, label) {
  for (let attempt = 0; attempt < 180; attempt++) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const box=n=>{const r=n.getBoundingClientRect();const s=getComputedStyle(n),before=getComputedStyle(n,'::before'),after=getComputedStyle(n,'::after');return {className:n.className,x:r.x,y:r.y,width:r.width,height:r.height,active:n.matches(':active'),focused:n.matches(':focus'),before:{content:before.content,background:before.background,opacity:before.opacity},after:{content:after.content,background:after.background,opacity:after.opacity},display:s.display,alignItems:s.alignItems,alignSelf:s.alignSelf,margin:s.margin,padding:s.padding,border:s.border,borderRadius:s.borderRadius,outline:s.outline,outlineOffset:s.outlineOffset,boxShadow:s.boxShadow,opacity:s.opacity,filter:s.filter,transform:s.transform,font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,background:s.background,fontWeight:s.fontWeight}};const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,className:el.className,parts:[...el.querySelectorAll('.sapMLIB.sapMSLI,.sapMLIBContent,.sapMILIContentWrapper,.sapMILILabel,.sapMILIDiv,.sapMInputBase,.sapMInputBaseInner,.sapMLIBSelectM,.sapMCb,.sapMCbBg,.sapMListFtr')].map(box),textNodes:[...el.querySelectorAll('.sapMSLITitle,.sapMSLIDescription')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {className:n.className,text:n.textContent,rect:{x:r.x,y:r.y,width:r.width,height:r.height},computed:{color:s.color,font:s.font,lineHeight:s.lineHeight,opacity:s.opacity,fontWeight:s.fontWeight,letterSpacing:s.letterSpacing},parent:n.parentElement.className}})}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const shot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.floor(data.width), height: Math.floor(data.height), scale: 1 } })
  return { ...data, bodyClass: await evaluate(cdp, 'document.body.className'), bodyFont: await evaluate(cdp, 'getComputedStyle(document.body).font'), png: Buffer.from(shot.data, 'base64') }
}
