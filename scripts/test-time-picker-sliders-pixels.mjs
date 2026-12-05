import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const phone = process.argv.includes('--phone')
const rtl = process.argv.includes('--rtl')
const styled = process.argv.includes('--styled')
const viewport = { width: phone ? 375 : 1200, height: 700, deviceScaleFactor: 1, mobile: phone }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge or Google Chrome was not found.')

const tempDir = await mkdtemp(join(root, '.tmp-time-picker-sliders-'))
let browser
let client
function referenceHtml(density, options) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en-US" data-sap-ui-rtl="${rtl}" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}.p-8{padding:2rem;border:1px solid #0057d2}</style></head><body class="sapUiBody sapUiSize${density === 'compact' ? 'Compact' : 'Cozy'}"><div id="fixture"></div><script>sap.ui.getCore().attachInit(function(){sap.ui.require(['sap/m/TimePickerSliders'],function(Sliders){window.picker=new Sliders('reference',{localeId:'en-US',width:'20rem',height:'20rem',...${JSON.stringify(options)}});${styled ? 'window.picker.addStyleClass(\'p-8\');' : ''}window.changes=[];window.picker.attachChange(e=>changes.push(e.getParameter('value')));window.picker.placeAt('fixture');sap.ui.getCore().applyChanges();window.ready=true;});});</script></body></html>`
}
async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function waitFor(expression, description, timeout = 30000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    if (await evaluate(expression))
      return
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}: ${await evaluate('JSON.stringify({href:location.href,readyState:document.readyState,bodyText:document.body?.innerText?.slice(0,300),sapVersion:window.sap?.ui?.version,ready:window.ready,bodyLength:document.body?.innerHTML?.length,html:document.body?.innerHTML?.slice(-1600),scripts:[...document.scripts].map(script=>script.src).filter(Boolean),resources:performance.getEntriesByType("resource").slice(-12).map(resource=>resource.name)})')}`)
}

async function capture(selector) {
  const bounds = await evaluate(`(() => { const element=document.querySelector(${JSON.stringify(selector)}); if(!element)return null; const r=element.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height}; })()`)
  if (!bounds?.width || !bounds?.height)
    throw new Error(`Missing or empty visual target: ${selector}`)
  const left = Math.floor(bounds.x)
  const top = Math.floor(bounds.y)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: left, y: top, width: Math.ceil(bounds.x + bounds.width) - left, height: Math.ceil(bounds.y + bounds.height) - top, scale: 1 } })
  const png = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  return { bounds, png }
}

try {
  browser = spawn(edgePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-sync',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=msEdgeFirstRunExperience,msEdgeOnboarding',
    `--window-size=${viewport.width},${viewport.height}`,
    '--force-device-scale-factor=1',
    `--user-data-dir=${join(tempDir, 'edge-profile')}`,
    '--remote-debugging-port=0',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })

  const activePortFile = join(tempDir, 'edge-profile', 'DevToolsActivePort')
  for (let index = 0; index < 100 && !existsSync(activePortFile); index++)
    await delay(100)
  if (!existsSync(activePortFile))
    throw new Error('Edge remote debugging port did not start.')
  const activePort = Number((await readFile(activePortFile, 'utf8')).split('\n')[0])
  const targets = await CDP.List({ host: '127.0.0.1', port: activePort })
  const target = targets.find(item => item.type === 'page')
  if (!target)
    throw new Error('Edge page target was not found.')
  client = await CDP({ host: '127.0.0.1', port: activePort, target })
  await client.Page.enable()
  await client.Runtime.enable()
  await client.Log.enable()
  await client.Network.enable()
  client.Runtime.exceptionThrown(({ exceptionDetails }) => console.error('Browser exception:', exceptionDetails.exception?.description ?? exceptionDetails.text))
  client.Log.entryAdded(({ entry }) => {
    if (entry.level === 'error')
      console.error('Browser error:', entry.text)
  })
  client.Network.loadingFailed(({ errorText, requestId }) => console.error('Browser request failed:', requestId, errorText))
  client.Network.responseReceived(({ response, requestId }) => {
    if (response.status >= 400)
      console.error('Browser HTTP error:', requestId, response.status, response.url)
  })
  await client.Emulation.setDeviceMetricsOverride(viewport)

  await client.Emulation.setFocusEmulationEnabled({ enabled: true })
  if (phone) {
    await client.Emulation.setUserAgentOverride({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' })
    await client.Emulation.setTouchEmulationEnabled({ enabled: true })
  }
  if (rtl)
    await client.Page.addScriptToEvaluateOnNewDocument({ source: 'document.addEventListener("DOMContentLoaded",()=>document.documentElement.dir="rtl")' })
  const cases = styled
    ? [{ story: 'styled', options: { value: '09:30 AM', displayFormat: 'hh:mm a', minutesStep: 5, width: '22rem', height: '22rem' } }]
    : [
        { story: 'basic', options: { value: '09:30 AM', displayFormat: 'hh:mm a', minutesStep: 5 } },
        { story: 'twenty-four-hour', options: { value: '13:45', displayFormat: 'HH:mm', support2400: true, minutesStep: 5 } },
        { story: 'seconds', options: { value: '09:30:15 AM', displayFormat: 'hh:mm:ss a', minutesStep: 5, secondsStep: 5 } },
      ]
  let failures = 0
  for (const density of process.env.UI5_SLIDER_DENSITY ? [process.env.UI5_SLIDER_DENSITY] : ['cozy', 'compact']) {
    for (const fixture of phone || rtl ? cases.slice(0, 1) : cases) {
      const captures = {}
      for (const implementation of ['vue', 'sap']) {
        await client.Page.navigate({ url: `${storybookUrl}/iframe.html?id=sap-m-timepickersliders--${fixture.story}&viewMode=story&globals=ui5Density:${density}` })
        await waitFor('Boolean(document.querySelector(".sapMTimePickerContainer"))', 'Vue sliders')
        if (implementation === 'sap') {
          await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml(density, fixture.options))});document.close()`)
          await waitFor('window.ready === true && Boolean(document.querySelector(".sapMTimePickerContainer"))', 'SAP sliders', 60000)
        }
        await evaluate('document.fonts.ready')
        await evaluate('document.querySelector(\'#__vue-devtools-container__\')?.remove();true')
        for (const state of ['collapsed', 'hours', 'hover', 'pressed', 'wheeled', 'minutes', ...(['basic', 'styled'].includes(fixture.story) ? ['period'] : []), ...(fixture.story === 'twenty-four-hour' ? ['end-of-day'] : [])]) {
          if (state !== 'collapsed') {
            const logicalIndex = state === 'minutes' ? 1 : state === 'period' ? 2 : 0
            const index = rtl ? 2 - logicalIndex : logicalIndex
            await evaluate(`document.querySelectorAll('.sapMTPColumn')[${index}].focus()`)
            if (state === 'end-of-day') {
              await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34 })
              await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34 })
            }
          }
          if (state === 'wheeled') {
            const point = await evaluate(`(() => {const r=document.querySelector('.sapMTimePickerContainer').getBoundingClientRect();return {x:r.x+20,y:r.y+70}})()`)
            await client.Input.dispatchMouseEvent({ type: 'mouseWheel', deltaY: 120, deltaX: 0, ...point })
          }
          if (state === 'hover' || state === 'pressed') {
            const point = await evaluate(`(() => {const r=document.querySelector('.sapMTPSliderExpanded .sapMTPPickerSelectionFrame').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
            await client.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
            if (state === 'pressed')
              await client.Input.dispatchMouseEvent({ type: 'mousePressed', button: 'left', clickCount: 1, ...point })
          }
          else {
            await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: 0, y: 0 })
          }
          await delay(350)
          captures[`${implementation}-${state}`] = await capture('.sapMTimePickerContainer')
          if (state === 'pressed')
            await client.Input.dispatchMouseEvent({ type: 'mouseReleased', button: 'left', clickCount: 1, x: 0, y: 0 })
        }
      }
      for (const [key, vue] of Object.entries(captures).filter(([key]) => key.startsWith('vue-'))) {
        const state = key.slice(4)
        const sap = captures[`sap-${state}`]
        const { width, height } = sap.png
        if (vue.png.width !== width || vue.png.height !== height)
          throw new Error(`Bounds differ: ${density} ${fixture.story} ${state}: ${JSON.stringify([vue.bounds, sap.bounds])}`)
        const diff = new PNG({ width, height })
        const pixels = pixelmatch(vue.png.data, sap.png.data, diff.data, width, height, { threshold: 0.1 })
        console.log(JSON.stringify({ density, story: fixture.story, state, pixels, percent: pixels * 100 / (width * height) }))
        if (pixels > 0) {
          failures++
          for (const [name, png] of [['vue', vue.png], ['sap', sap.png], ['diff', diff]])
            await writeFile(`/private/tmp/sliders-${density}-${fixture.story}-${state}-${name}.png`, PNG.sync.write(png))
        }
      }
    }
  }
  if (process.env.UI5_KEEP_SLIDER_CAPTURE)
    await writeFile('/private/tmp/time-picker-sliders.png', PNG.sync.write(await capture('.sapMTimePickerContainer').then(capture => capture.png)))
  if (failures)
    throw new Error(`${failures} slider comparisons differ from SAPUI5 1.153.0`)
}

finally {
  await client?.close()
  browser?.kill()
  await rm(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
