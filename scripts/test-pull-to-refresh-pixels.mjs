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
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6006'
const mode = process.argv[2] || 'desktop'
const modes = new Set(['desktop', 'compact', 'touch', 'touch-compact', 'touch-release', 'touch-loading', 'desktop-loading', 'touch-rtl', 'touch-compact-rtl', 'touch-custom-icon', 'touch-overrides'])
if (!modes.has(mode))
  throw new Error(`Unsupported mode: ${mode}.`)
const touchMode = mode.includes('touch')
const compactMode = mode.includes('compact')
const rtlMode = mode.endsWith('-rtl')
const customIconMode = mode.endsWith('-custom-icon')
const overrideMode = mode.endsWith('-overrides')
const state = mode.endsWith('-release') ? 'release' : mode.endsWith('-loading') ? 'loading' : 'normal'
const customIcon = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="14" fill="%230064d9"/%3E%3Cpath d="M10 16h12M16 10v12" stroke="white" stroke-width="3"/%3E%3C/svg%3E'
if (state === 'release' && !touchMode)
  throw new Error('Release state is only supported in touch mode.')
const viewport = { width: 384, height: 384, deviceScaleFactor: 1, mobile: touchMode }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en" data-sap-ui-animation-mode="none"${rtlMode ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-mobile="${touchMode}" data-sap-ui-rtl="${rtlMode}" data-sap-ui-async="false"></script><style>html,body,#viewport{margin:0;height:100%}#viewport{width:calc(100% - 15px)}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody${compactMode ? ' sapUiSizeCompact' : ''}"><div id="viewport"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(){sap.ui.Device.support.touch=${touchMode};new sap.m.VBox({items:[new sap.m.PullToRefresh({id:'sap-p2r-reference',description:'Last updated just now',${customIconMode ? `showIcon:true,customIcon:${JSON.stringify(customIcon)},` : ''}})]}).placeAt('viewport');sap.ui.getCore().applyChanges();const control=sap.ui.getCore().byId('sap-p2r-reference');if('${state}'!=='normal'){control.setState(${state === 'release' ? 1 : 2});sap.ui.getCore().applyChanges()}if(${overrideMode}){control.addStyleClass('p2r-consumer-override');const root=control.getDomRef();root.style.borderRadius='8px';root.style.outline='2px solid rgb(0, 100, 217)'}document.documentElement.setAttribute('data-sap-ui-animation-mode','none')}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-pull-refresh-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  await navigate(client, `http://127.0.0.1:${server.address().port}/`)
  process.stdout.write('Loaded SAPUI5 reference page\n')
  await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
  await evaluate(client, 'render()')
  await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-p2r-reference"))'), 'SAPUI5 PullToRefresh')
  await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
  process.stdout.write('SAPUI5 control and fonts ready\n')
  if (state !== 'normal')
    await delay(300)
  const reference = await capture(client, '#sap-p2r-reference')
  process.stdout.write('Captured SAPUI5 control\n')
  if (process.env.UI5_PULL_REFRESH_DEBUG_STYLES)
    process.stdout.write(`SAP control styles: ${JSON.stringify(await inspect(client, '#sap-p2r-reference'))}\n`)
  const storyName = customIconMode ? 'touch-custom-icon' : overrideMode ? 'touch-overrides' : touchMode ? 'touch' : 'desktop'
  await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-pulltorefresh--${storyName}&viewMode=story`)
  await evaluate(client, `document.documentElement.classList.add("sapUiTheme-sap_horizon", "sapUI5Scope"${compactMode ? ', "sapUiSizeCompact"' : ', "sapUiSizeCozy"'}); document.body.classList.add("sapUiBody"${compactMode ? ', "sapUiSizeCompact"' : ', "sapUiSizeCozy"'});document.documentElement.setAttribute("data-sap-ui-animation-mode","none");${rtlMode ? 'document.documentElement.dir="rtl";document.body.dir="rtl";' : ''} document.documentElement.insertAdjacentHTML("beforeend", "<style>.vue-devtools__anchor-btn{display:none!important}</style>")`)
  const controlSelector = touchMode ? '.sapMPullDownTouch' : '.sapMPullDownNontouch'
  await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(controlSelector)}))`), 'Vue PullToRefresh')
  if (state !== 'normal') {
    await evaluate(client, `(()=>{const control=document.querySelector(${JSON.stringify(controlSelector)});const key=String.fromCharCode(32);control.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));if(${state === 'loading'})control.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true,cancelable:true}))})()`)
  }
  await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
  process.stdout.write('Vue control and fonts ready\n')
  if (state !== 'normal')
    await delay(300)
  const actual = await capture(client, controlSelector)
  process.stdout.write('Captured Vue control\n')
  if (process.env.UI5_PULL_REFRESH_DEBUG_STYLES)
    process.stdout.write(`Vue control styles: ${JSON.stringify(await inspect(client, controlSelector))}\n`)
  const refPng = PNG.sync.read(reference.png)
  const actualPng = PNG.sync.read(actual.png)
  const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
  const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
  if (diff !== 0 && process.env.UI5_PULL_REFRESH_CAPTURE_DIR) {
    const { mkdir, writeFile } = await import('node:fs/promises')
    const directory = process.env.UI5_PULL_REFRESH_CAPTURE_DIR
    await mkdir(directory, { recursive: true })
    await writeFile(join(directory, 'pull-refresh-sap.png'), reference.png)
    await writeFile(join(directory, 'pull-refresh-vue.png'), actual.png)
    if (diffImage)
      await writeFile(join(directory, 'pull-refresh-diff.png'), PNG.sync.write(diffImage))
  }
  if (Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height))
    throw new Error(`Geometry mismatch; SAP ${reference.width}x${reference.height} vs Vue ${actual.width}x${actual.height}`)
  if (diff === 0)
    process.stdout.write(`PASS: SAPUI5 and Vue PullToRefresh ${mode} match (${reference.width}x${reference.height})\n`)
  else
    process.stdout.write(`VISUAL REVIEW REQUIRED: ${diff} differing pixels at ${reference.width}x${reference.height}; captures were saved if UI5_PULL_REFRESH_CAPTURE_DIR is set.\n`)
}
finally {
  if (client)
    await client.close()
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
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  process.stdout.write(`Capture size ${data.width}x${data.height} at ${data.x},${data.y}\n`)
  await evaluate(cdp, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false })
  const source = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const width = Math.ceil(data.width)
  const height = Math.ceil(data.height)
  const cropped = new PNG({ width, height })
  PNG.bitblt(source, cropped, Math.round(data.x), Math.round(data.y), width, height, 0, 0)
  return { ...data, png: PNG.sync.write(cropped) }
}

async function inspect(cdp, selector) {
  return evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});const style=getComputedStyle(el);const describe=node=>{const style=getComputedStyle(node);const before=getComputedStyle(node,'::before');const r=node.getBoundingClientRect();return {tag:node.tagName,classes:node.className,text:node.textContent,display:style.display,visibility:style.visibility,opacity:style.opacity,color:style.color,backgroundColor:style.backgroundColor,fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,direction:style.direction,textAlign:style.textAlign,float:style.float,margin:style.margin,content:before.content,iconFont:before.fontFamily,iconColor:before.color,rect:{x:r.x,y:r.y,width:r.width,height:r.height}}};const ancestors=[];for(let node=el.parentElement;node;node=node.parentElement)ancestors.push(describe(node));const r=el.getBoundingClientRect();const busy=el.querySelector('.sapUiLocalBusyIndicatorAnimation');const dot=busy?.firstElementChild;const before=dot?getComputedStyle(dot,'::before'):null;return {text:el.innerText,classes:el.className,display:style.display,visibility:style.visibility,opacity:style.opacity,color:style.color,backgroundColor:style.backgroundColor,groupBackground:style.getPropertyValue('--sapGroup_ContentBackground'),theme:document.documentElement.className,fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,direction:style.direction,textAlign:style.textAlign,boxSizing:style.boxSizing,paddingTop:style.paddingTop,paddingBottom:style.paddingBottom,borderBottomWidth:style.borderBottomWidth,minHeight:style.minHeight,overflow:style.overflow,marginTop:style.marginTop,busyIndicator:busy?{className:busy.className,fontSize:getComputedStyle(busy).fontSize,animationName:getComputedStyle(dot).animationName,animationDuration:getComputedStyle(dot).animationDuration,transform:getComputedStyle(dot).transform,backgroundColor:getComputedStyle(dot).backgroundColor,before:before?{animationName:before.animationName,animationDuration:before.animationDuration,opacity:before.opacity,backgroundColor:before.backgroundColor}:null,rect:(()=>{const b=busy.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}})(),dot:dot?{fontSize:getComputedStyle(dot).fontSize,width:getComputedStyle(dot).width,height:getComputedStyle(dot).height,rect:(()=>{const d=dot.getBoundingClientRect();return {x:d.x,y:d.y,width:d.width,height:d.height}})()}:null}:null,children:[...el.children].map(describe),ancestors,rect:{x:r.x,y:r.y,width:r.width,height:r.height}}})()`)
}
