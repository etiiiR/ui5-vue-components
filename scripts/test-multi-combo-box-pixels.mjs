import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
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
const rtl = false
const viewport = { width: phone ? 375 : 1200, height: 900, deviceScaleFactor: 1, mobile: phone }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge or Google Chrome was not found.')

const tempDir = await mkdtemp(join(root, '.tmp-multi-combo-box-'))
let browser
let client
const items = [
  { key: 'hardware', text: 'Hardware', additionalText: '100' },
  { key: 'software', text: 'Software', additionalText: '200' },
  { key: 'services', text: 'Services', additionalText: '300' },
]
const fixtures = [
  { story: 'standard', options: { selectedKeys: ['hardware'], showSelectAll: true }, states: ['closed', 'focused', 'open', 'filtered', 'selected', 'confirmed', 'reopened'] },
  { story: 'with-secondary-values', options: { selectedKeys: ['hardware'], showSelectAll: true, showSecondaryValues: true }, states: ['closed', 'open'] },
  { story: 'disabled', options: { selectedKeys: ['hardware'], enabled: false }, states: ['closed'] },
  { story: 'visual-parity', options: { placeholder: 'Success', valueState: 'Success', items: [{ key: '0', text: 'item 0' }, { key: '1', text: 'item 1' }] }, states: ['closed', 'open'] },
]
function referenceHtml(density, story) {
  const fixture = fixtures.find(fixture => fixture.story === story) || fixtures[0]
  const { items: fixtureItems = items, ...options } = fixture.options
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en-US" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body class="sapUiBody sapUiSize${density === 'compact' ? 'Compact' : 'Cozy'}"><div id="fixture"></div><script>sap.ui.getCore().attachInit(()=>sap.ui.require(['sap/m/MultiComboBox','sap/ui/core/ListItem'],(MultiComboBox,Item)=>{window.control=new MultiComboBox('reference',{width:'300px',...${JSON.stringify(options)},items:${JSON.stringify(fixtureItems)}.map(item=>new Item(item))});window.control.placeAt('fixture');sap.ui.getCore().applyChanges();window.ready=true;}));</script></body></html>`
}
const server = createServer((request, response) => {
  const density = new URL(request.url, 'http://localhost').searchParams.get('density') || 'cozy'
  response.writeHead(200, { 'content-type': 'text/html' })
  response.end(referenceHtml(density, new URL(request.url, 'http://localhost').searchParams.get('story')))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const referenceUrl = `http://127.0.0.1:${server.address().port}`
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
  let failures = 0
  for (const density of process.env.UI5_MULTI_COMBO_DENSITY ? [process.env.UI5_MULTI_COMBO_DENSITY] : ['cozy', 'compact']) {
    for (const fixture of fixtures.filter(f => !process.env.UI5_MULTI_COMBO_STORY || f.story === process.env.UI5_MULTI_COMBO_STORY)) {
      const captures = {}
      const states = fixture.states.filter(state => !process.env.UI5_MULTI_COMBO_STATE || state === process.env.UI5_MULTI_COMBO_STATE)
      for (const implementation of ['vue', 'sap']) {
        const storyUrl = `${storybookUrl}/iframe.html?id=sap-m-multicombobox--${fixture.story}&viewMode=story&globals=ui5Density:${density}`
        await client.Page.navigate({ url: implementation === 'vue' ? storyUrl : `${referenceUrl}?density=${density}&story=${fixture.story}` })
        await waitFor('Boolean(document.querySelector(".sapMMultiComboBox"))', `${implementation} MultiComboBox`, 60000)
        await evaluate('document.fonts.ready')
        await evaluate('document.querySelector(\'#__vue-devtools-container__\')?.remove();true')
        await delay(500)
        for (const state of states) {
          if (state === 'focused')
            await evaluate('document.querySelector(".sapMMultiComboBox input").focus()')
          if (state === 'filtered') {
            await evaluate(`document.querySelector(${JSON.stringify(phone ? '.sapMMultiComboBoxPicker input' : '.sapMMultiComboBox input')}).focus()`)
            await client.Input.insertText({ text: 'Se' })
          }
          if (state === 'selected') {
            const point = await evaluate(`(()=>{const r=document.querySelector('.sapMMultiComboBoxPicker [role="option"] .sapMCb').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
            await client.Input.dispatchMouseEvent({ type: 'mousePressed', ...point, button: 'left', clickCount: 1 })
            await client.Input.dispatchMouseEvent({ type: 'mouseReleased', ...point, button: 'left', clickCount: 1 })
          }
          if (state === 'confirmed') {
            if (implementation === 'sap')
              await evaluate('window.control.close();true')
            else
              await evaluate(`(()=>{let instance=document.querySelector('.sapMMultiComboBox').__vueParentComponent;while(instance&&instance.type.__name!=='Ui5MultiComboBox')instance=instance.parent;instance.exposed.close()})()`)
          }
          if (state === 'open' || state === 'reopened') {
            if (implementation === 'sap')
              await evaluate('window.control.open();true')
            else
              await evaluate(`(()=>{let instance=document.querySelector('.sapMMultiComboBox').__vueParentComponent;while(instance&&instance.type.__name!=='Ui5MultiComboBox')instance=instance.parent;instance.exposed.open()})()`)
          }
          await delay(500)
          const selector = ['open', 'filtered', 'selected', 'reopened'].includes(state) ? '.sapMMultiComboBoxPicker' : '.sapMMultiComboBox'
          captures[`${implementation}-${state}`] = await capture(selector)
          if (process.env.UI5_MULTI_COMBO_DEBUG)
            console.log(JSON.stringify({ implementation, state, metrics: await evaluate(`Array.from(document.querySelectorAll('.sapMPopoverHeader,.sapMValueStateHeaderRoot,.sapMValueStateHeaderText,.sapMDialogSubHeader,.sapMDialogSubHeader .sapMTB,.sapMDialogSubHeader .sapMInputBase,.sapMDialogSubHeader .sapMBtn,.sapMDialogSubHeader .sapMInputBaseContentWrapper')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{cls:e.className,y:r.y,h:r.height,x:r.x,w:r.width,padding:s.padding,height:s.height,font:s.font,fontFamily:s.fontFamily,lineHeight:s.lineHeight,margin:s.margin,align:s.alignItems}})`), active: await evaluate('document.activeElement?.outerHTML.slice(0,500)'), anchor: await evaluate(`(()=>{const e=document.querySelector('.sapMMultiComboBoxPicker');return e?.__vueParentComponent?.props?.openBy?.outerHTML?.slice(0,500)??null})()`), html: await evaluate(`document.querySelector(${JSON.stringify(selector)}).outerHTML`) }))
        }
      }
      for (const state of states) {
        const vue = captures[`vue-${state}`]
        const sap = captures[`sap-${state}`]
        const sameBounds = vue.png.width === sap.png.width && vue.png.height === sap.png.height && vue.bounds.x === sap.bounds.x && vue.bounds.y === sap.bounds.y
        let pixels = -1
        let diff
        if (sameBounds) {
          diff = new PNG({ width: sap.png.width, height: sap.png.height })
          pixels = pixelmatch(vue.png.data, sap.png.data, diff.data, sap.png.width, sap.png.height, { threshold: 0.1 })
        }
        console.log(JSON.stringify({ density, story: fixture.story, state, pixels, vue: vue.bounds, sap: sap.bounds }))
        if (pixels !== 0) {
          failures++
          for (const [name, png] of [['vue', vue.png], ['sap', sap.png], ...(diff ? [['diff', diff]] : [])]) await writeFile(`/private/tmp/multi-combo-${density}-${fixture.story}-${state}-${name}.png`, PNG.sync.write(png))
        }
      }
    }
  }
  if (failures)
    throw new Error(`${failures} MultiComboBox comparisons differ`)
}

finally {
  server.close()
  await client?.close()
  browser?.kill()
  await rm(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
