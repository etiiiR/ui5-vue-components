import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve, sep } from 'node:path'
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
const viewport = { width: 900, height: 700, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge or Google Chrome was not found.')

const referenceHtml = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="de-DE" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#fixture{box-sizing:border-box;width:900px;height:700px;padding:16px;background:#fff}</style></head><body class="sapUiBody sapUiSizeCozy"><main id="fixture"></main><script>sap.ui.getCore().attachInit(function(){const picker=new sap.m.TimePicker("sap-timepicker",{value:"09:30",valueFormat:"HH:mm",displayFormat:"HH:mm",width:"20rem"});picker.placeAt("fixture");window.sapTimePickerReady=true;window.sapTimePicker=picker;});</script></body></html>`
const tempDir = await mkdtemp(join(root, '.tmp-timepicker-pixels-'))
const relativeTemp = relative(root, tempDir)
if (!relativeTemp || relativeTemp.startsWith(`..${sep}`) || relativeTemp === '..')
  throw new Error('Refusing to use a temporary directory outside the repository.')

let browser
let client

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
  throw new Error(`Timed out waiting for ${description}: ${await evaluate('JSON.stringify({href:location.href,readyState:document.readyState,bodyText:document.body?.innerText?.slice(0,300),sapVersion:window.sap?.ui?.version,ready:window.sapTimePickerReady,bodyLength:document.body?.innerHTML?.length,html:document.body?.innerHTML?.slice(-1600),scripts:[...document.scripts].map(script=>script.src).filter(Boolean),resources:performance.getEntriesByType("resource").slice(-12).map(resource=>resource.name)})')}`)
}

async function capture(selector) {
  const bounds = await evaluate(`(() => { const element=document.querySelector(${JSON.stringify(selector)}); if(!element)return null; const r=element.getBoundingClientRect(); const buttons=[...element.querySelectorAll('.sapMPopoverFooter button')].map(button=>button.getBoundingClientRect()).filter(rect=>rect.width&&rect.height); const buttonBottom=Math.max(0,...buttons.map(rect=>rect.bottom)); const bottom=Math.max(r.bottom,buttonBottom); return {x:r.x,y:r.y,width:r.width,height:bottom-r.y,footerButtonBottom:buttonBottom}; })()`)
  if (!bounds?.width || !bounds?.height)
    throw new Error(`Missing or empty visual target: ${selector}`)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true })
  const page = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const left = Math.max(0, Math.floor(bounds.x))
  const top = Math.max(0, Math.floor(bounds.y))
  const right = Math.min(page.width, Math.ceil(bounds.x + bounds.width))
  const bottom = Math.min(page.height, Math.ceil(bounds.y + bounds.height))
  const png = new PNG({ width: right - left, height: bottom - top })
  PNG.bitblt(page, png, left, top, png.width, png.height, 0, 0)
  return { bounds, png }
}

async function measure(label, popupSelector, clockSelector) {
  const popup = await capture(popupSelector)
  const clock = await evaluate(`(() => { const e=document.querySelector(${JSON.stringify(clockSelector)}); if(!e)return null; const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}; })()`)
  const details = await evaluate(`(() => { const popup=document.querySelector(${JSON.stringify(popupSelector)});const rect=(s,root=document)=>{const e=root.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};const field=rect('.sapMTimePicker');const footer=rect('.sapMPopoverFooter',popup);const footerButtons=[...popup.querySelectorAll('.sapMPopoverFooter button')].map(button=>{const r=button.getBoundingClientRect();const s=getComputedStyle(button);return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},minWidth:s.minWidth,padding:s.padding,margin:s.margin,innerWidth:button.querySelector('.sapMBtnInner')?.getBoundingClientRect().width}});const face=document.querySelector('.sapMTPCDial');const inner=${label.includes('Vue') ? 'popup.querySelector(".sapMTPClockValueButtonActive .sapMBtnInner")' : 'popup.querySelector(".sapMBtn[role=spinbutton] .sapMBtnInner")'};const style=inner&&getComputedStyle(inner);return {field,footer,footerButtons,dialLabel:face?.getAttribute('data-label'),buttonClass:inner?.className,buttonBackground:style?.backgroundColor,buttonBorder:style?.borderColor,buttonRadius:style?.borderRadius};})()`)
  console.log(JSON.stringify({ label, popup: popup.bounds, clock, ...details }))
  return popup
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

  for (const density of ['cozy', 'compact']) {
    const storyUrl = `${storybookUrl}/iframe.html?id=sap-m-timepicker--basic&viewMode=story&globals=ui5Density:${density}`
    await client.Page.navigate({ url: storyUrl })
    await waitFor('Boolean(document.querySelector(".sapMTimePicker .sapMInputBaseIconEvents"))', `${density} Vue TimePicker field`)
    await evaluate('document.querySelector(".sapMTimePicker .sapMInputBaseIconEvents").click()')
    await waitFor('Boolean(document.querySelector(".ui5-vue-timepicker-popup .sapMTPClocksContainer"))', `${density} Vue TimePicker popup`)
    await evaluate('document.fonts?.ready')
    const vuePopup = await measure(`${density} Vue`, '.ui5-vue-timepicker-popup', '.sapMTPClocksContainer')

    await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml)});document.close()`)
    await waitFor('window.sapTimePickerReady === true && Boolean(window.sapTimePicker)', `${density} SAPUI5 TimePicker initialization`, 60000)
    await waitFor('window.sapTimePickerReady === true && Boolean(document.querySelector("#sap-timepicker"))', `${density} SAPUI5 TimePicker field`)
    if (density === 'compact')
      await evaluate('document.documentElement.classList.add("sapUiSizeCompact");document.body.classList.add("sapUiSizeCompact");document.documentElement.classList.remove("sapUiSizeCozy");document.body.classList.remove("sapUiSizeCozy")')
    await evaluate('window.sapTimePicker.toggleOpen(false)')
    await waitFor('window.sapTimePicker.isOpen() && Boolean(document.querySelector(".sapMTPClocksContainer"))', `${density} SAPUI5 TimePicker popup`)
    await evaluate('document.fonts?.ready')
    await delay(350)
    // eslint-disable-next-line no-template-curly-in-string -- browser-side code with its own template literal
    const sapPopupSelector = await evaluate('(() => { const popup=window.sapTimePicker.getAggregation("_picker").getAggregation("_popup").getDomRef(); if(!popup) throw new Error("SAPUI5 TimePicker popover DOM is missing"); return `#${CSS.escape(popup.id)}`; })()')
    const sapPopup = await measure(`${density} SAPUI5 1.153`, sapPopupSelector, '.sapMTPClocksContainer')

    const width = Math.min(vuePopup.png.width, sapPopup.png.width)
    const height = Math.min(vuePopup.png.height, sapPopup.png.height)
    const vueComparable = new PNG({ width, height })
    const sapComparable = new PNG({ width, height })
    PNG.bitblt(vuePopup.png, vueComparable, 0, 0, width, height, 0, 0)
    PNG.bitblt(sapPopup.png, sapComparable, 0, 0, width, height, 0, 0)
    const diffPng = new PNG({ width, height })
    const differentPixels = pixelmatch(vueComparable.data, sapComparable.data, diffPng.data, width, height, { threshold: 0.1, includeAA: true })
    if (process.env.UI5_KEEP_TIMEPICKER_CAPTURE) {
      await writeFile(join(root, `.tmp-timepicker-${density}-vue.png`), PNG.sync.write(vuePopup.png))
      await writeFile(join(root, `.tmp-timepicker-${density}-sap.png`), PNG.sync.write(sapPopup.png))
      await writeFile(join(root, `.tmp-timepicker-${density}-diff.png`), PNG.sync.write(diffPng))
    }
    const totalPixels = width * height
    console.log(JSON.stringify({ label: density, comparable: { width, height }, differentPixels, totalPixels, differencePercent: Number((differentPixels * 100 / totalPixels).toFixed(3)), exactPopupBounds: vuePopup.bounds.width === sapPopup.bounds.width && vuePopup.bounds.height === sapPopup.bounds.height }))
  }
}
finally {
  await client?.close()
  browser?.kill()
  await rm(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
