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
import { createGenerator, presetWind3 } from 'unocss'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const uno = await createGenerator({ presets: [presetWind3()] })
const utilityCss = (await uno.generate('!p-8')).css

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

const tempDir = await mkdtemp(join(root, '.tmp-message-popover-'))
let browser
let client
const messages = [
  { id: 'required', type: 'Error', title: 'Product ID is required', subtitle: 'Product 3', description: 'Enter a product ID before saving.' },
  { id: 'price', type: 'Warning', title: 'Price is below the recommended range', subtitle: 'Product 5', description: 'Review the pricing policy.' },
  { id: 'saved', type: 'Information', title: 'Draft saved', description: 'Your changes are saved as a draft.' },
]
const fixtures = [
  { story: 'open', options: {}, items: messages, states: ['list', 'hover', 'warning', 'details', 'back', 'outside', 'reopen'] },
  { story: 'initially-collapsed', options: { initiallyExpanded: false }, items: messages, states: ['collapsed', 'expanded'] },
  { story: 'single-message', options: {}, items: [messages[0]], states: ['details', 'back'] },
  { story: 'grouped', options: { groupItems: true }, items: [{ id: 'a', type: 'Error', title: 'First error', groupName: 'Input' }, { id: 'b', type: 'Warning', title: 'Second issue', groupName: 'Input' }], states: ['list'] },
  { story: 'active-title', options: {}, items: [{ id: 'active', type: 'Error', title: 'Product ID is required', activeTitle: true, description: 'Enter a product ID before saving.' }, { id: 'saved', type: 'Success', title: 'Draft saved' }], states: ['list', 'details'] },
  { story: 'scrolling-messages', options: {}, items: Array.from({ length: 20 }, (_, index) => ({ id: `message-${index}`, type: index % 2 ? 'Warning' : 'Error', title: `Message ${index + 1}`, subtitle: `Product ${index + 1}`, description: 'Review the product before saving.' })), states: ['list', 'scrolled'] },
]
function referenceHtml(density, story) {
  const fixture = fixtures.find(fixture => fixture.story === story) || fixtures[0]
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en-US" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}#fixture{height:24rem;padding:2rem}</style></head><body class="sapUiBody sapUiSize${density === 'compact' ? 'Compact' : 'Cozy'}"><div id="fixture"></div><script>sap.ui.getCore().attachInit(()=>sap.ui.require(['sap/m/MessagePopover','sap/m/MessageItem','sap/m/Button'],(MessagePopover,MessageItem,Button)=>{const opener=new Button('message-popover-opener',{text:'Show messages',press:()=>window.popover.openBy(opener)});opener.placeAt('fixture');window.popover=new MessagePopover('reference',{...${JSON.stringify(fixture.options)},items:${JSON.stringify(fixture.items)}.map(({id,...item})=>new MessageItem('native-'+id,item))});sap.ui.getCore().applyChanges();window.popover.openBy(opener);window.ready=true;}));</script></body></html>`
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
  async function click(selector) {
    const point = await evaluate(`(()=>{const e=Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height);if(!e)throw new Error('Missing target '+${JSON.stringify(selector)});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
    await client.Input.dispatchMouseEvent({ type: 'mousePressed', button: 'left', clickCount: 1, ...point })
    await client.Input.dispatchMouseEvent({ type: 'mouseReleased', button: 'left', clickCount: 1, ...point })
  }
  let failures = 0
  for (const density of process.env.UI5_MESSAGE_DENSITY ? [process.env.UI5_MESSAGE_DENSITY] : ['cozy', 'compact']) {
    for (const fixture of fixtures.filter(f => !process.env.UI5_MESSAGE_STORY || f.story === process.env.UI5_MESSAGE_STORY)) {
      const captures = {}
      const states = fixture.states.filter(state => !process.env.UI5_MESSAGE_STATE || state === process.env.UI5_MESSAGE_STATE)
      for (const implementation of ['vue', 'sap']) {
        const storyUrl = `${storybookUrl}/iframe.html?id=sap-m-messagepopover--${fixture.story}&viewMode=story&globals=ui5Density:${density}`
        await client.Page.navigate({ url: implementation === 'vue' ? storyUrl : `${referenceUrl}?density=${density}&story=${fixture.story}` })
        await waitFor('Boolean(document.querySelector(".sapMMsgPopover"))', `${implementation} MessagePopover`, 60000)
        await evaluate('document.fonts.ready')
        await evaluate('document.querySelector(\'#__vue-devtools-container__\')?.remove();true')
        await delay(500)
        for (const state of states) {
          if (state === 'hover') {
            const point = await evaluate(`(()=>{const r=document.querySelector('.sapMMsgViewItemWarning').getBoundingClientRect();return{x:r.x+60,y:r.y+20}})()`)
            await client.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
          }
          if (state === 'warning' || state === 'expanded')
            await click('.sapMMsgViewBtnWarning')
          if (state === 'details' && fixture.story !== 'single-message')
            await click('.sapMMsgViewItem .sapMLIBImgNav')
          if (state === 'back')
            await click('.sapMMsgViewBackBtn')
          if (state === 'outside') {
            await client.Input.dispatchMouseEvent({ type: 'mousePressed', button: 'left', clickCount: 1, x: 5, y: 5 })
            await client.Input.dispatchMouseEvent({ type: 'mouseReleased', button: 'left', clickCount: 1, x: 5, y: 5 })
          }
          if (state === 'reopen') {
            await evaluate('document.querySelector(\'.sapMMsgPopover\').focus()')
            await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
            await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
            await delay(400)
            const status = await evaluate(`(()=>{const e=document.querySelector('.sapMMsgPopover');return {visible:!!e&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().height>0,active:document.activeElement?.outerHTML.slice(0,200),apiOpen:e?.__vueParentComponent?.exposed?.isOpen?.(),html:e?.outerHTML.slice(0,400)}})()`)
            if (status.visible)
              throw new Error(`${implementation} failed to close on Escape: ${JSON.stringify(status)}`)
            await click('#message-popover-opener')
          }
          if (state === 'scrolled')
            await evaluate(`(()=>{const e=Array.from(document.querySelectorAll('.sapMMsgView .sapMPage>section')).find(e=>e.getBoundingClientRect().height);e.scrollTop=300})()`)
          await delay(500)
          if (!await evaluate('Boolean(document.querySelector(".sapMMsgPopover"))'))
            throw new Error(`${implementation} unexpectedly closed in ${state}`)
          captures[`${implementation}-${state}`] = await capture('.sapMMsgPopover')
          if (process.env.UI5_MESSAGE_DEBUG)
            console.log(JSON.stringify({ implementation, story: fixture.story, state, env: await evaluate(`({classes:document.documentElement.className,focusVisible:document.activeElement?.matches(':focus-visible'),system:window.sap?.ui?.Device?.system})`), active: await evaluate('document.activeElement?.outerHTML.slice(0,600)'), metrics: await evaluate(`Array.from(document.querySelectorAll('.sapMMsgViewItem,.sapMSLITitleOnly,.sapMLnk,.sapMMsgPopoverCloseBtn .sapMBtnIcon')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{cls:e.className,rect:[r.x,r.y,r.width,r.height],padding:s.padding,line:s.lineHeight,font:s.fontSize,display:s.display}})`), footer: await evaluate(`Array.from(document.querySelectorAll('.sapMDialogFooter button,.sapMDialogFooter .sapMBtnInner,.sapMDialogFooter .sapMTB')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{class:e.className,rect:[r.x,r.y,r.width,r.height],padding:s.padding,margin:s.margin,minWidth:s.minWidth}})`), roots: await evaluate(`Array.from(document.querySelectorAll('.sapMMsgView')).map(e=>({id:e.id,uid:e.__vueParentComponent?.uid,page:e.__vueParentComponent?.setupState?.page,selected:e.__vueParentComponent?.exposed?.getSelectedItem?.()?.id,connected:e.isConnected}))`), html: await evaluate('document.querySelector(".sapMMsgPopover").outerHTML') }))
        }
        if (implementation === 'vue' && fixture.story === 'open') {
          await evaluate(`(()=>{const style=document.createElement('style');style.textContent=${JSON.stringify(utilityCss)};document.head.append(style)})()`)
          const styled = await evaluate(`(async()=>{let instance=document.querySelector('.sapMMsgPopover').__vueParentComponent;while(instance&&instance.type.__name!=='Ui5MessagePopover')instance=instance.parent;const api=instance?.exposed;if(!api)throw new Error('MessagePopover API not found');api.addStyleClass('!p-8');await new Promise(resolve=>setTimeout(resolve,50));const element=api.getDomRef();const padding=getComputedStyle(element).padding;api.removeStyleClass('!p-8');return padding})()`)
          if (styled !== '32px')
            throw new Error(`Tailwind padding override failed: ${JSON.stringify(styled)}`)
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
          for (const [name, png] of [['vue', vue.png], ['sap', sap.png], ...(diff ? [['diff', diff]] : [])]) await writeFile(`/private/tmp/message-${density}-${fixture.story}-${state}-${name}.png`, PNG.sync.write(png))
        }
      }
    }
  }
  if (failures)
    throw new Error(`${failures} MessagePopover comparisons differ`)
}

finally {
  server.close()
  await client?.close()
  browser?.kill()
  await rm(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
