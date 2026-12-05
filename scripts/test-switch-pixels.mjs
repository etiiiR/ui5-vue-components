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
const direction = process.env.UI5_SWITCH_DIRECTION === 'rtl' ? 'rtl' : 'ltr'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="de" data-sap-ui-rtl="${direction === 'rtl'}" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density,settings){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.control){window.control.destroy();sap.ui.getCore().applyChanges()}const mount=document.getElementById('mount');mount.innerHTML='';if(settings.composition==='toolbar'){mount.style.padding='1rem';const content=density==='compact'?[new sap.m.Text({text:'Compact'}),new sap.m.Switch({id:'sap-switch-toolbar-toggle'})]:[new sap.m.Text({text:'Settings'}),new sap.m.Switch({id:'sap-switch-toolbar-toggle'}),new sap.m.Text({text:'Notifications'})];window.control=new sap.m.Toolbar({id:'sap-switch-reference',width:'100%',content})}else if(settings.composition==='overflow-toolbar'){mount.style.padding='1rem';const layoutData=()=>new sap.m.OverflowToolbarLayoutData({priority:'Low'});const content=[new sap.m.Button({text:'Save',layoutData:layoutData()}),new sap.m.Switch({id:'sap-switch-toolbar-toggle'}),new sap.m.Button({text:'Share',layoutData:layoutData()})];window.control=new sap.m.OverflowToolbar({id:'sap-switch-reference',width:'100px',content})}else{window.control=new sap.m.Switch({id:'sap-switch-reference',state:false,...settings})}window.control.placeAt('mount');sap.ui.getCore().applyChanges();window.switchReady=true}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-switch-pixels-'))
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
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.Network.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER EXCEPTION ${JSON.stringify({ text: exceptionDetails.text, exception: exceptionDetails.exception?.description, url: exceptionDetails.url, line: exceptionDetails.lineNumber })}\n`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      process.stderr.write(`BROWSER CONSOLE ${args.map(argument => argument.value || argument.description || '').join(' ')}\n`)
  })
  client.Network.loadingFailed(({ requestId, errorText }) => process.stderr.write(`NETWORK ERROR ${requestId}: ${errorText}\n`))
  await client.Page.setDeviceMetricsOverride(viewport)
  if (direction === 'rtl') {
    await client.Page.addScriptToEvaluateOnNewDocument({ source: `if(location.pathname==='/iframe.html'){(()=>{const apply=()=>{document.documentElement?.setAttribute('dir','rtl');document.documentElement?.classList.add('sapUiRtl');if(document.body){document.body.setAttribute('dir','rtl');document.body.classList.add('sapUiRtl')}};apply();new MutationObserver(apply).observe(document,{childList:true,subtree:true})})()}` })
  }

  const states = [
    { name: 'off', story: 'default', props: { state: false } },
    { name: 'on', story: 'on', props: { state: true } },
    { name: 'accept-reject', story: 'accept-reject', props: { type: 'AcceptReject' } },
    { name: 'disabled', story: 'disabled', props: { enabled: false } },
    { name: 'read-only', story: 'read-only', props: { editable: false, state: true } },
    { name: 'no-label', story: 'no-label', props: { customTextOn: ' ', customTextOff: ' ' } },
    { name: 'focused', story: 'default', props: { state: false }, interaction: 'focus' },
    { name: 'hovered', story: 'default', props: { state: false }, interaction: 'hover' },
    { name: 'transition', story: 'default', props: { state: false }, interaction: 'transition' },
    { name: 'style-override', story: 'default', props: { state: false } },
    { name: 'tailwind-override', story: 'tailwind-override', props: { state: false } },
    { name: 'toolbar', story: 'toolbar-composition', props: { composition: 'toolbar' } },
    { name: 'overflow-toolbar', story: 'overflow-toolbar-composition', props: { composition: 'overflow-toolbar' } },
  ]
  const requestedStates = process.env.UI5_SWITCH_PIXEL_STATES?.split(',').map(value => value.trim()).filter(Boolean)
  const activeStates = requestedStates?.length ? states.filter(state => requestedStates.includes(state.name)) : states
  for (const density of ['cozy', 'compact']) {
    for (const state of activeStates) {
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(state.props)})`)
      await waitFor(() => evaluate(client, state.props.composition === 'overflow-toolbar'
        ? 'Boolean(document.querySelector("#sap-switch-reference.sapMOTB"))'
        : 'Boolean(document.querySelector("#sap-switch-reference .sapMSwt"))'), 'SAPUI5 Switch')
      if (state.name === 'style-override' || state.name === 'tailwind-override') {
        const overrideCss = state.name === 'style-override'
          ? '.sapMSwtCont.ui5-switch-parity{box-sizing:border-box;width:72px;height:50px;border-radius:12px;background:#fffbeb;box-shadow:inset 0 0 0 2px #d946ef}'
          : '.sapMSwtCont.ui5-switch-parity{box-sizing:border-box;width:72px;height:50px;border-radius:12px;background:#fffbeb}'
        await evaluate(client, `(() => { const style = document.createElement('style'); style.textContent = ${JSON.stringify(overrideCss)}; document.head.append(style); window.control.addStyleClass('ui5-switch-parity') })()`)
      }
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      await movePointerAway()
      await applyInteraction('#sap-switch-reference', state.interaction)
      const reference = await capture('#sap-switch-reference')

      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-switch--${state.story}&viewMode=story`)
      await waitFor(() => evaluate(client, state.props.composition === 'toolbar'
        ? 'Boolean(document.querySelector("#storybook-root section[data-cy=toolbar-cozy] .sapMTB .sapMSwt"))'
        : state.props.composition === 'overflow-toolbar'
          ? 'Boolean(document.querySelector("#storybook-root .sapMOTB"))'
          : 'Boolean(document.querySelector("#storybook-root .sapMSwtCont .sapMSwt"))'), 'Vue Switch story')
      if (state.name === 'style-override') {
        await evaluate(client, `(() => { const style = document.createElement('style'); style.textContent = '.sapMSwtCont.ui5-switch-parity{box-sizing:border-box;width:72px;height:50px;border-radius:12px;background:#fffbeb;box-shadow:inset 0 0 0 2px #d946ef}'; document.head.append(style); document.querySelector('#storybook-root .sapMSwtCont').classList.add('ui5-switch-parity') })()`)
      }
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate(client, `(() => {document.documentElement.lang='de';for(const node of [document.documentElement,document.body])node.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      if (state.props.composition !== 'toolbar')
        await waitFor(() => evaluate(client, `document.querySelector('#storybook-root .sapMSwtCont')?.getAttribute('aria-checked')==='${Boolean(state.props.state)}'`), `Vue Switch ${state.name} state`)
      await movePointerAway()
      const actualSelector = state.props.composition === 'toolbar'
        ? density === 'compact' ? '#storybook-root section[data-cy=toolbar-compact] .sapMTB' : '#storybook-root section[data-cy=toolbar-cozy] .sapMTB'
        : state.props.composition === 'overflow-toolbar' ? '#storybook-root .sapMOTB' : '#storybook-root .sapMSwtCont'
      await applyInteraction(actualSelector, state.interaction)
      const actual = await capture(actualSelector)
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
      const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
      if (diff !== 0 || Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height)) {
        const diagnostics = join(tmpdir(), `ui5-switch-parity-${density}-${state ? 'on' : 'off'}-${Date.now()}`)
        await mkdir(diagnostics, { recursive: true })
        await writeFile(join(diagnostics, 'sap.png'), reference.png)
        await writeFile(join(diagnostics, 'vue.png'), actual.png)
        await writeFile(join(diagnostics, 'vue-viewport.png'), Buffer.from((await client.Page.captureScreenshot({ format: 'png', fromSurface: false })).data, 'base64'))
        if (diffImage)
          await writeFile(join(diagnostics, 'diff.png'), PNG.sync.write(diffImage))
        console.error(`SAP geometry: ${JSON.stringify(reference.parts)}`)
        console.error(`Vue geometry: ${JSON.stringify(actual.parts)}`)
        throw new Error(`${density} ${state.name}: pixels=${diff}; SAP ${reference.width}x${reference.height} vs Vue ${actual.width}x${actual.height}; captures ${diagnostics}`)
      }
      process.stdout.write(`PASS ${direction} ${density} ${state.name}: SAPUI5 and Vue Switch match (${reference.width}x${reference.height})\n`)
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
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn(`Could not remove temporary Edge profile ${tempRoot}: ${error.message}`))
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
  for (let attempt = 0; attempt < 600; attempt++) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  const diagnostic = await evaluate(client, 'JSON.stringify({href:location.href,readyState:document.readyState,title:document.title,body:document.body?.innerText.slice(0,600),root:document.querySelector("#storybook-root")?.innerHTML.slice(0,1600)})').catch(() => '')
  throw new Error(`Timed out waiting for ${label}: ${diagnostic}`)
}

async function movePointerAway() {
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 4, y: viewport.height - 4 })
}

async function capture(selector) {
  const data = await evaluate(client, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const rect=n=>{const r=n.getBoundingClientRect();const s=getComputedStyle(n);return {className:n.className,x:r.x,y:r.y,width:r.width,height:r.height,background:s.backgroundColor,border:s.border,padding:s.padding,left:s.left,color:s.color,fontSize:s.fontSize,lineHeight:s.lineHeight,outline:s.outline,outlineOffset:s.outlineOffset,boxShadow:s.boxShadow,focused:document.activeElement===n,focusVisible:n.matches(':focus-visible'),before:(()=>{const p=getComputedStyle(n,'::before');return{left:p.left,right:p.right,content:p.content,fontSize:p.fontSize,color:p.color}})()}};const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,activeElement:{tag:document.activeElement.tagName,id:document.activeElement.id},parts:[el,...el.querySelectorAll('.sapMSwt,.sapMSwtInner,.sapMSwtText,.sapMSwtLabel,.sapMSwtHandle,.sapMText,.sapMBarChild')].map(rect)}})()`)
  if (!data.width || !data.height)
    throw new Error(`Switch has no rendered size: ${JSON.stringify(data)}`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true })
  const viewport = PNG.sync.read(Buffer.from(shot.data, 'base64'))
  const cropped = new PNG({ width: Math.ceil(data.width), height: Math.ceil(data.height) })
  PNG.bitblt(viewport, cropped, Math.floor(data.x), Math.floor(data.y), cropped.width, cropped.height, 0, 0)
  return { ...data, png: PNG.sync.write(cropped) }
}

async function applyInteraction(selector, interaction) {
  if (interaction === 'focus')
    await evaluate(client, `document.querySelector(${JSON.stringify(selector)})?.focus()`)
  if (interaction === 'transition') {
    await evaluate(client, `document.querySelector(${JSON.stringify(selector)})?.focus()`)
    await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
    await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 })
    await waitFor(() => evaluate(client, `(() => {const root=document.querySelector(${JSON.stringify(selector)});return root?.getAttribute('aria-checked')==='true'||root?.querySelector('.sapMSwtOn')})()`), `Switch ${selector} state transition`)
    const expectedProperty = direction === 'rtl' ? 'right' : 'left'
    const transition = await evaluate(client, `(() => {const root=document.querySelector(${JSON.stringify(selector)});const inner=root?.querySelector('.sapMSwtInner');if(!inner)return null;const style=getComputedStyle(inner);return {property:style.transitionProperty,duration:style.transitionDuration,active:inner.getAnimations().some(animation=>animation.playState==='running'&&animation.transitionProperty===${JSON.stringify(expectedProperty)})}})()`)
    if (!transition || transition.property !== expectedProperty || transition.duration !== '0.125s' || !transition.active)
      throw new Error(`Switch transition did not run as expected: ${JSON.stringify(transition)}`)
    await waitFor(() => evaluate(client, `document.querySelector(${JSON.stringify(selector)})?.querySelector('.sapMSwtOn')`), 'Switch final on state')
    await delay(160)
  }
  if (interaction === 'hover') {
    const point = await evaluate(client, `(() => {const rect=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();return rect?{x:rect.x+rect.width/2,y:rect.y+rect.height/2}:null})()`)
    if (!point)
      throw new Error(`Switch target missing for ${interaction} comparison.`)
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: point.x, y: point.y })
  }
}
