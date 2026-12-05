import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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

const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const edgePath = [
  process.env.UI5_BROWSER_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:24px;top:24px}.carouselParityPage{display:grid;place-items:center;width:100%;height:100%;font-size:2rem}</style></head><body class="sapUiBody"><div id="mount"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density,empty,settings){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.carousel){window.carousel.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';settings=settings||{};if(settings.customLayout){settings.customLayout=new (sap.ui.requireSync('sap/m/CarouselLayout'))(settings.customLayout)}const titles=settings.numeric?Array.from({length:9},(_,index)=>'Page '+(index+1)):['Welcome','Details','Summary'];delete settings.numeric;const pages=empty?[]:titles.map((title,index)=>new sap.ui.core.HTML({content:'<div class="carouselParityPage">'+(index+1)+'. '+title+'</div>'}));window.carousel=new sap.m.Carousel({id:'sap-carousel-reference',width:'36rem',height:'18rem',pages,...settings});window.carousel.placeAt('mount');sap.ui.getCore().applyChanges();window.carouselReady=true}})</script></body></html>`

const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-carousel-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge
let client
const browserErrors = []
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => browserErrors.push(exceptionDetails.exception?.description || exceptionDetails.text))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      browserErrors.push(args.map(argument => argument.value || argument.description).join(' '))
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  const scenarios = [
    { state: 'basic' },
    { state: 'empty' },
    { state: 'looping', settings: { loop: true } },
    { state: 'top-indicator', settings: { pageIndicatorPlacement: 'Top' } },
    { state: 'over-content-top', settings: { pageIndicatorPlacement: 'OverContentTop' } },
    { state: 'over-content-bottom', settings: { pageIndicatorPlacement: 'OverContentBottom' } },
    { state: 'indicator-arrows', settings: { arrowsPlacement: 'PageIndicator' } },
    { state: 'indicator-arrows-top', settings: { arrowsPlacement: 'PageIndicator', pageIndicatorPlacement: 'Top' } },
    { state: 'indicator-arrows-hidden', settings: { arrowsPlacement: 'PageIndicator', showPageIndicator: false } },
    { state: 'without-indicator', settings: { showPageIndicator: false } },
    { state: 'numeric-indicator', settings: { numeric: true } },
    { state: 'multi-page-layout', settings: { customLayout: { visiblePagesCount: 2, scrollMode: 'VisiblePages' } } },
    { state: 'responsive-layout', settings: { customLayout: { responsive: true, minPageWidth: 148 } } },
    { state: 'basic', interaction: 'hover' },
    { state: 'basic', interaction: 'next' },
    { state: 'basic', interaction: 'focus' },
    { state: 'basic', interaction: 'rtl-next' },
    { state: 'basic', interaction: 'last' },
    { state: 'basic', interaction: 'pressed' },
    { state: 'basic', interaction: 'padding' },
    { state: 'transparent-background', settings: { backgroundDesign: 'Transparent', pageIndicatorBackgroundDesign: 'Transparent', pageIndicatorBorderDesign: 'None' } },
    { state: 'solid-background', settings: { backgroundDesign: 'Solid', pageIndicatorBackgroundDesign: 'Translucent' } },
  ]
  for (const { state, settings = {}, interaction } of scenarios.filter(({ state, interaction }) => !process.env.UI5_CAROUSEL_SCENARIOS || process.env.UI5_CAROUSEL_SCENARIOS.split(',').includes(interaction ?? state))) {
    for (const density of ['cozy', 'compact']) {
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(state === 'empty')},${JSON.stringify(settings)})`)
      await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(state === 'empty' ? '.sapMCrslNoDataItem' : '.sapMCrslItem')}))`), 'SAPUI5 Carousel state')
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 1, y: viewport.height - 1 })
      await prepareState(client, state, interaction)
      const reference = await capture(client, '.sapMCrsl')

      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-carousel--${state}&viewMode=story`)
      await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(state === 'empty' ? '.sapMCrslNoDataItem' : '.sapMCrslItem')}))`), 'Vue Carousel story state')
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 1, y: viewport.height - 1 })
      await prepareState(client, state, interaction)
      const actual = await capture(client, '.sapMCrsl')
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      // Separate SAP and Storybook documents rasterize a few font edge pixels differently.
      const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
        ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.25 })
        : -1
      if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height) {
        if (process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1') {
          await Promise.all([
            writeFile(join(tempRoot, `${state}-${density}-sap.png`), reference.png),
            writeFile(join(tempRoot, `${state}-${density}-vue.png`), actual.png),
          ])
          process.stderr.write(`Carousel captures retained in ${tempRoot}\n`)
        }
        throw new Error(`${state}${interaction ? `/${interaction}` : ''}/${density}: pixels=${diff}; SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.details)} vs Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.details)}`)
      }
      process.stdout.write(`PASS ${state}${interaction ? `/${interaction}` : ''}/${density}: SAPUI5 and Vue Carousel match within font raster tolerance (${reference.width}x${reference.height})\n`)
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
  for (let attempt = 0; attempt < (process.env.UI5_PIXEL_KEEP_FAILURE_CAPTURES === '1' ? 0 : 5); attempt++) {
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
        console.warn(`Edge still holds its temporary test profile open: ${tempRoot}`)
        break
      }
      await delay(250)
    }
  }
}

async function prepareState(cdp, state, interaction) {
  if (state === 'empty') {
    await waitFor(() => evaluate(cdp, `(() => { const use = document.querySelector('.sapMIllustration use'); const id = use?.getAttribute('href')?.slice(1); return id && document.getElementById(id); })()`), 'empty illustration asset')
  }
  if (interaction === 'rtl-next') {
    await evaluate(cdp, 'document.documentElement.dir=\'rtl\'; if(window.carousel){sap.ui.getCore().getConfiguration().setRTL(true);sap.ui.getCore().applyChanges()}')
    // Vue also measures direction when its responsive observer runs.
    await cdp.Page.setDeviceMetricsOverride({ ...viewport, width: viewport.width + 1 })
    await delay(50)
    await cdp.Page.setDeviceMetricsOverride(viewport)
  }
  if (interaction === 'focus')
    await evaluate(cdp, 'document.querySelector(\'.sapMCrslItem\').focus()')
  if (interaction?.includes('next'))
    await evaluate(cdp, 'document.querySelector(\'.sapMCrslNext\').click()')
  if (interaction === 'last')
    await evaluate(cdp, 'document.querySelector(\'.sapMCrslNext\').click();document.querySelector(\'.sapMCrslNext\').click()')
  if (interaction === 'padding')
    await evaluate(cdp, 'document.querySelector(\'.sapMCrsl\').classList.add(\'sapUiContentPadding\');document.querySelector(\'.sapMCrsl\').style.setProperty(\'--_sap_m_Carousel_ControlsNoArrowsHeight\',\'3rem\')')
  if (interaction === 'pressed') {
    const point = await evaluate(cdp, '(() => { const r=document.querySelector(\'.sapMCrsl\').getBoundingClientRect(); return {x:r.right-25,y:r.y+110} })()')
    await cdp.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
    await cdp.Input.dispatchMouseEvent({ type: 'mousePressed', button: 'left', clickCount: 1, ...point })
  }
  if (interaction === 'hover') {
    const point = await evaluate(cdp, '(() => { const r=document.querySelector(\'.sapMCrsl\').getBoundingClientRect(); return {x:r.x+20,y:r.y+20} })()')
    await cdp.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
  }
  await delay(600)
}

async function navigate(cdp, url) {
  await cdp.Input.dispatchMouseEvent({ type: 'mouseReleased', button: 'left', x: viewport.width - 1, y: viewport.height - 1, clickCount: 1 })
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
  const details = await evaluate(client, 'JSON.stringify({body:document.body?.innerText,html:document.body?.innerHTML.slice(0,2500)})').catch(() => 'unavailable')
  throw new Error(`Timed out waiting for ${label}; browser errors=${JSON.stringify(browserErrors)}; page=${details}`)
}

async function capture(cdp, selector) {
  await evaluate(cdp, 'Promise.race([document.fonts.ready.then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 3000))])')
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,details:{className:el.className,display:getComputedStyle(el).display,children:[...el.children].map(child=>{const bounds=child.getBoundingClientRect();return {className:child.className,width:bounds.width,height:bounds.height}})}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const shot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(shot.data, 'base64') }
}
