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

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off, style/quotes: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')
const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const [viewportWidth, viewportHeight] = process.env.UI5_DIALOG_VIEWPORT?.split('x').map(Number) ?? [1000, 720]
const viewport = { width: viewportWidth, height: viewportHeight, screenWidth: viewportWidth, screenHeight: viewportHeight, deviceScaleFactor: 1, mobile: false }
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6007'
const densities = process.env.UI5_DIALOG_DENSITIES?.split(',') ?? ['cozy', 'compact']
const showFullScreenButton = process.env.UI5_DIALOG_FULLSCREEN === '1'
const busyDialog = process.env.UI5_DIALOG_BUSY === '1'
const focusedDialog = process.env.UI5_DIALOG_FOCUS === '1'
const dragResizeDialog = process.env.UI5_DIALOG_DRAG_RESIZE === '1'
const dialogGesture = process.env.UI5_DIALOG_GESTURE
const rtlDialog = process.env.UI5_DIALOG_RTL === '1' || process.argv.includes('--rtl')
const messageDialog = process.argv.includes('--message')
const messageState = process.env.UI5_DIALOG_STATE || 'Warning'
const longContent = process.env.UI5_DIALOG_LONG_CONTENT === '1'
const customChromeDialog = process.env.UI5_DIALOG_CUSTOM_CHROME === '1'
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const reference = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><script>sap.ui.getCore().attachInit(function(){window.render=function(density){sap.ui.getCore().getConfiguration().setRTL(${rtlDialog});document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');var message=${messageDialog};var longContent=${longContent};var dialog=new sap.m.Dialog({id:'sap-dialog-reference',title:message?'Delete item?':'Dialog title',type:message?'Message':'Standard',state:message?${JSON.stringify(messageState)}:'None',contentWidth:message?'26rem':'30rem',contentHeight:longContent?'12rem':undefined,showFullScreenButton:${showFullScreenButton},draggable:${dragResizeDialog},resizable:${dragResizeDialog},beginButton:message?undefined:new sap.m.Button({text:'Cancel'}),endButton:new sap.m.Button({text:message?'Delete':'Save',type:'Emphasized'}),content:[new sap.m.Text({text:message?'This action cannot be undone.':longContent?Array.from({length:6},(_,i)=>'Dialog content row '+(i+1)+' with supporting details.').join(' '):'This content is rendered in the dialog body.'})]});dialog.open();sap.ui.getCore().applyChanges();window.dialog=dialog;setTimeout(function(){dialog._onResize();sap.ui.getCore().applyChanges()},100)}})</script></body></html>`
const dialogComponent = await fetch(new URL('/packages/ui5-vue/src/Ui5Dialog.vue', storybook)).then(response => response.text())
const vueRuntimeImport = dialogComponent.match(/from "([^"]+\/vue\.js(?:\?[^"]*)?)"/)?.[1]
if (!vueRuntimeImport)
  throw new Error('Could not resolve Vue runtime from the active Storybook Vite transform.')
const vuePage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><div id="target"></div><script type="module">import {createApp,h} from ${JSON.stringify(vueRuntimeImport)};import Ui5Button from '/packages/ui5-vue/src/Ui5Button.vue';import Ui5Dialog from '/packages/ui5-vue/src/Ui5Dialog.vue';import Ui5Text from '/packages/ui5-vue/src/Ui5Text.vue';import '/packages/ui5-vue/src/style.css';const density=new URLSearchParams(location.search).get('density')||'cozy';document.documentElement.dir=${JSON.stringify(rtlDialog ? 'rtl' : 'ltr')};document.body.dir=${JSON.stringify(rtlDialog ? 'rtl' : 'ltr')};document.documentElement.classList.toggle('sapUiRtl',${rtlDialog});document.body.classList.toggle('sapUiRtl',${rtlDialog});document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');const message=${messageDialog};const longContent=${longContent};const bodyText=message?'This action cannot be undone.':longContent?Array.from({length:6},(_,i)=>'Dialog content row '+(i+1)+' with supporting details.').join(' '):'This content is rendered in the dialog body.';createApp({render:()=>h(Ui5Dialog,{ref:instance=>{window.dialog=instance;instance?.open()},id:'vue-dialog-reference',visible:true,title:message?'Delete item?':'Dialog title',type:message?'Message':'Standard',state:message?${JSON.stringify(messageState)}:'None',contentWidth:message?'26rem':'30rem',contentHeight:longContent?'12rem':undefined,showFullScreenButton:${showFullScreenButton},draggable:${dragResizeDialog},resizable:${dragResizeDialog}},{default:()=>h(Ui5Text,{text:bodyText}),beginButton:message?undefined:()=>h(Ui5Button,{text:'Cancel'}),endButton:()=>h(Ui5Button,{text:message?'Delete':'Save',type:'Emphasized'})})}).mount('#target');</script></body></html>`
const busyReference = busyDialog
  ? reference.replace('document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');var message=', 'document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');document.documentElement.setAttribute(\'data-sap-ui-animation-mode\',\'none\');var message=').replace(`showFullScreenButton:${showFullScreenButton},draggable:`, `showFullScreenButton:${showFullScreenButton},busy:true,busyIndicatorDelay:0,draggable:`)
  : reference
const busyVuePage = busyDialog
  ? vuePage.replace('document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');const message=', 'document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');document.documentElement.setAttribute(\'data-sap-ui-animation-mode\',\'none\');const message=').replace(`showFullScreenButton:${showFullScreenButton},draggable:`, `showFullScreenButton:${showFullScreenButton},busy:true,busyIndicatorDelay:0,draggable:`)
  : vuePage
const customChromeReference = customChromeDialog
  ? busyReference
      .replace("var dialog=new sap.m.Dialog({id:'sap-dialog-reference',title:", "var customHeader=new sap.m.Bar({contentLeft:[new sap.m.Button({text:'Back',type:'Transparent'})],contentMiddle:[new sap.m.Title({text:'Custom header',level:'H1',titleStyle:'Auto'})],contentRight:[new sap.m.Button({text:'Action',type:'Transparent'})]});var subHeader=new sap.m.Bar({design:'SubHeader',contentLeft:[new sap.m.Text({text:'Subheader content'})]});var customFooter=new sap.m.Toolbar({content:[new sap.m.ToolbarSpacer(),new sap.m.Button({text:'Help'}),new sap.m.Button({text:'Cancel'})]});var dialog=new sap.m.Dialog({id:'sap-dialog-reference',title:")
      .replace("contentHeight:longContent?'12rem':undefined,showFullScreenButton:", "contentHeight:longContent?'12rem':undefined,customHeader:customHeader,subHeader:subHeader,footer:customFooter,showFullScreenButton:")
      .replace("beginButton:message?undefined:new sap.m.Button({text:'Cancel'}),endButton:new sap.m.Button({text:message?'Delete':'Save',type:'Emphasized'}),", "beginButton:undefined,endButton:undefined,")
  : busyReference
const customChromeVuePage = customChromeDialog
  ? busyVuePage
      .replace("import Ui5Dialog from '/packages/ui5-vue/src/Ui5Dialog.vue';", "import Ui5Dialog from '/packages/ui5-vue/src/Ui5Dialog.vue';import Ui5Bar from '/packages/ui5-vue/src/Ui5Bar.vue';import Ui5Toolbar from '/packages/ui5-vue/src/Ui5Toolbar.vue';import Ui5Title from '/packages/ui5-vue/src/Ui5Title.vue';")
      .replace(`const message=${messageDialog};`, `const customHeader=h(Ui5Bar,{design:'Header',contentLeft:[h(Ui5Button,{text:'Back',type:'Transparent'})],contentMiddle:[h(Ui5Title,{text:'Custom header',level:'H1',titleStyle:'Auto'})],contentRight:[h(Ui5Button,{text:'Action',type:'Transparent'})]});const subHeader=h(Ui5Bar,{design:'SubHeader',contentLeft:[h(Ui5Text,{text:'Subheader content'})]});const customFooter=h(Ui5Toolbar,{height:'100%',class:'sapMOTB sapMIBar sapMIBar-CTX sapMFooter-CTX sapMTBNoBorders'},{default:()=>[h('span',{class:'sapMTBSpacer sapMTBSpacerFlex sapMBarChild'}),h(Ui5Button,{class:'sapMBarChild',text:'Help'}),h(Ui5Button,{class:'sapMBarChild',text:'Cancel'})]});const message=${messageDialog};`)
      .replace("contentHeight:longContent?'12rem':undefined,showFullScreenButton:", "contentHeight:longContent?'12rem':undefined,customHeader,subHeader,footer:customFooter,showFullScreenButton:")
      .replace("beginButton:message?undefined:()=>h(Ui5Button,{text:'Cancel'}),endButton:()=>h(Ui5Button,{text:message?'Delete':'Save',type:'Emphasized'})", "beginButton:undefined,endButton:undefined")
  : busyVuePage
const server = (await import('node:http')).createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname
  if (pathname === '/' || pathname === '/reference.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(customChromeReference)
    return
  }
  if (pathname === '/vue.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(customChromeVuePage)
    return
  }
  try {
    const upstream = await fetch(new URL(request.url || '/', storybook))
    const headers = new Headers(upstream.headers)
    headers.delete('content-encoding')
    headers.delete('content-length')
    response.writeHead(upstream.status, Object.fromEntries(headers))
    response.end(Buffer.from(await upstream.arrayBuffer()))
  }
  catch (error) {
    response.writeHead(502, { 'content-type': 'text/plain' })
    response.end(String(error))
  }
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-dialog-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    try {
      return Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    }
    catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'EBUSY')
        return false
      throw error
    }
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER ERROR ${exceptionDetails.exception?.description || exceptionDetails.text}\n`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      process.stderr.write(`BROWSER CONSOLE ${args.map(arg => arg.value || arg.description || '').join(' ')}\n`)
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of densities) {
    await navigate(`http://127.0.0.1:${server.address().port}/`)
    await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(`render(${JSON.stringify(density)})`)
    await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'SAPUI5 Dialog')
    if (busyDialog)
      await waitFor(() => evaluate('Boolean(document.querySelector("#sap-dialog-reference-busyIndicator"))'), 'SAPUI5 Dialog busy indicator')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'SAPUI5 fonts')
    await evaluate('Promise.all([document.fonts.load("16px \'SAP-icons\'"), document.fonts.load("14px \'72\'")])')
    await waitFor(() => evaluate('(()=>{const root=document.querySelector(".sapMDialogOpen"),bar=root?.querySelector(".sapMDialogTitleGroup .sapMBar");return Boolean(bar && parseFloat(root.style.paddingTop)>=bar.getBoundingClientRect().height)})()'), 'SAPUI5 header sizing')
    if (focusedDialog && !await evaluate('(()=>{const target=document.querySelector("#sap-dialog-reference .sapMDialogFooter .sapMBtn");target?.focus();return Boolean(target&&(target===document.activeElement||target.contains(document.activeElement)))})()'))
      throw new Error('Could not focus the SAPUI5 Dialog footer button for the focus comparison.')
    const sapGesture = dialogGesture ? await performDialogGesture(dialogGesture) : undefined
    await delay(500)
    const sap = await capture()
    await navigate(`http://127.0.0.1:${server.address().port}/vue.html?density=${density}`)
    await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'Vue Dialog')
    if (busyDialog)
      await waitFor(() => evaluate('Boolean(document.querySelector("#vue-dialog-reference-busyIndicator"))'), 'Vue Dialog busy indicator')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'Vue fonts')
    await evaluate('Promise.all([document.fonts.load("16px \'SAP-icons\'"), document.fonts.load("14px \'72\'")])')
    if (focusedDialog && !await evaluate('(()=>{const target=document.querySelector("#vue-dialog-reference .sapMDialogFooter .sapMBtn");target?.focus();return Boolean(target&&(target===document.activeElement||target.contains(document.activeElement)))})()'))
      throw new Error('Could not focus the Vue Dialog footer button for the focus comparison.')
    const vueGesture = dialogGesture ? await performDialogGesture(dialogGesture) : undefined
    await delay(500)
    const vue = await capture()
    const sapImage = PNG.sync.read(sap.png)
    const vueImage = PNG.sync.read(vue.png)
    const width = Math.max(sapImage.width, vueImage.width)
    const height = Math.max(sapImage.height, vueImage.height)
    const diffImage = new PNG({ width, height })
    const sapCanvas = new PNG({ width, height })
    const vueCanvas = new PNG({ width, height })
    PNG.bitblt(sapImage, sapCanvas, 0, 0, sapImage.width, sapImage.height, 0, 0)
    PNG.bitblt(vueImage, vueCanvas, 0, 0, vueImage.width, vueImage.height, 0, 0)
    const differentPixels = pixelmatch(sapCanvas.data, vueCanvas.data, diffImage.data, width, height, { threshold: 0.1 })
    const gestureGeometryMatches = !dialogGesture || ['x', 'y', 'width', 'height'].every(key => Math.abs(sapGesture[key] - vueGesture[key]) < 0.01)
    const details = await evaluate('(()=>{const root=document.querySelector(".sapMDialogOpen"),rootStyle=getComputedStyle(root),button=root.querySelector(".sapMDialogFooter .sapMBtn"),icon=root.querySelector(".sapMDialogIcon"),fullIcon=root.querySelector(".sapMBarRight .sapMBtnIcon"),component=root.__vueParentComponent,rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}};return{compact:document.body.classList.contains("sapUiSizeCompact"),rootId:root.id,vueComponentType:component?.type?.__name ?? null,vueComponentPropKeys:Object.keys(component?.props ?? {}),fullScreenProp:component?.props?.showFullScreenButton ?? null,phoneMedia:window.matchMedia("(max-width: 600px)").matches,rootClass:root.className,rootStyle:{height:rootStyle.height,boxSizing:rootStyle.boxSizing,top:rootStyle.top,transform:rootStyle.transform,translate:rootStyle.translate,paddingTop:rootStyle.paddingTop,paddingBottom:rootStyle.paddingBottom,inlineHeight:root.style.height},buttonTransform:getComputedStyle(button).transform,buttonBox:rect(button),icon:icon&&{box:rect(icon),content:icon.getAttribute("data-sap-ui-icon-content"),font:getComputedStyle(icon).fontFamily,color:getComputedStyle(icon).color,before:getComputedStyle(icon,"::before").content},titleIcon:fullIcon&&{className:fullIcon.className,content:fullIcon.getAttribute("data-sap-ui-icon-content"),color:getComputedStyle(fullIcon).color,font:getComputedStyle(fullIcon).fontFamily,before:getComputedStyle(fullIcon,"::before").content},titleBar:rect(root.querySelector(".sapMDialogTitleGroup .sapMBar")),title:rect(root.querySelector(".sapMDialogTitle")),section:rect(root.querySelector(".sapMDialogSection")),scroll:rect(root.querySelector(".sapMDialogScroll")),content:rect(root.querySelector(".sapMDialogScrollCont")),footer:rect(root.querySelector(".sapMDialogFooter")),footerBar:rect(root.querySelector(".sapMDialogFooter .sapMBar"))}})()')
    if (process.env.UI5_DIALOG_CAPTURE_DIR) {
      const { mkdir, writeFile } = await import('node:fs/promises')
      const directory = process.env.UI5_DIALOG_CAPTURE_DIR
      await mkdir(directory, { recursive: true })
      await writeFile(join(directory, `dialog-${density}-sap.png`), sap.png)
      await writeFile(join(directory, `dialog-${density}-vue.png`), vue.png)
      await writeFile(join(directory, `dialog-${density}-diff.png`), PNG.sync.write(diffImage))
    }
    if (differentPixels === 0 && gestureGeometryMatches)
      process.stdout.write(`PASS ${density}${dialogGesture ? ` ${dialogGesture} gesture` : ''}: exact SAPUI5 pixels and dimensions (${vue.width}x${vue.height})${dialogGesture ? `; geometry ${JSON.stringify(vueGesture)}` : ''}\n`)
    else
      process.stdout.write(`DIFF ${JSON.stringify({ density, dialogGesture, differentPixels, gestureGeometryMatches, sapGesture, vueGesture, sap: sap.parts, vue: vue.parts, vueStyle: details })}\n`)
    if (differentPixels !== 0 || !gestureGeometryMatches)
      process.exitCode = 1

    if (showFullScreenButton && !messageDialog) {
      await evaluate('window.dialog?.setStretch(true)')
      await waitFor(() => evaluate('document.querySelector("#vue-dialog-reference")?.classList.contains("sapMDialogStretched")'), 'Vue stretched Dialog')
      await waitFor(() => evaluate('document.getAnimations().every(animation => animation.playState === "finished" || animation.playState === "idle")'), 'Vue fullscreen transition')
      await delay(500)
      const stretchedVue = await captureStable(`Vue ${density} fullscreen Dialog`)
      const stretchedVueLayout = await measureStretchedDialog()
      await navigate(`http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 fullscreen reference')
      await evaluate(`render(${JSON.stringify(density)})`)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'SAPUI5 Dialog before stretch')
      await evaluate('window.dialog?.setStretch(true);sap.ui.getCore().applyChanges()')
      await waitFor(() => evaluate('document.querySelector(".sapMDialogOpen")?.classList.contains("sapMDialogStretched")'), 'SAP stretched Dialog')
      await waitFor(() => evaluate('document.getAnimations().every(animation => animation.playState === "finished" || animation.playState === "idle")'), 'SAP fullscreen transition')
      await delay(500)
      const stretchedSap = await captureStable(`SAPUI5 ${density} fullscreen Dialog`)
      const stretchedSapLayout = await measureStretchedDialog()
      const sapImage = PNG.sync.read(stretchedSap.png)
      const vueImage = PNG.sync.read(stretchedVue.png)
      const width = Math.max(sapImage.width, vueImage.width)
      const height = Math.max(sapImage.height, vueImage.height)
      const diffImage = new PNG({ width, height })
      const sapCanvas = new PNG({ width, height })
      const vueCanvas = new PNG({ width, height })
      PNG.bitblt(sapImage, sapCanvas, 0, 0, sapImage.width, sapImage.height, 0, 0)
      PNG.bitblt(vueImage, vueCanvas, 0, 0, vueImage.width, vueImage.height, 0, 0)
      const stretchedDifferentPixels = pixelmatch(sapCanvas.data, vueCanvas.data, diffImage.data, width, height, { threshold: 0.1 })
      const state = { density, state: 'stretched', sap: { x: stretchedSap.x, y: stretchedSap.y, width: stretchedSap.width, height: stretchedSap.height, parts: stretchedSap.parts, layout: stretchedSapLayout }, vue: { x: stretchedVue.x, y: stretchedVue.y, width: stretchedVue.width, height: stretchedVue.height, parts: stretchedVue.parts, layout: stretchedVueLayout }, differentPixels: stretchedDifferentPixels, rawPixelDataEqual: sapImage.data.equals(vueImage.data), viewport: await evaluate('({innerWidth,innerHeight,devicePixelRatio,screenWidth:screen.width,screenHeight:screen.height})') }
      if (process.env.UI5_DIALOG_CAPTURE_DIR) {
        const { mkdir, writeFile } = await import('node:fs/promises')
        const directory = process.env.UI5_DIALOG_CAPTURE_DIR
        await mkdir(directory, { recursive: true })
        await writeFile(join(directory, `dialog-${density}-stretched-sap.png`), stretchedSap.png)
        await writeFile(join(directory, `dialog-${density}-stretched-vue.png`), stretchedVue.png)
        await writeFile(join(directory, `dialog-${density}-stretched-diff.png`), PNG.sync.write(diffImage))
      }
      if (stretchedDifferentPixels === 0) {
        process.stdout.write(`PASS ${density} stretched: exact SAPUI5 pixels and dimensions (${stretchedVue.width}x${stretchedVue.height})\n`)
      }
      else {
        process.stdout.write(`DIFF ${JSON.stringify(state)}\n`)
        process.exitCode = 1
      }
    }
  }
}
finally {
  if (client)
    await client.close()
  if (edge && !edge.killed) {
    edge.kill()
    await Promise.race([once(edge, 'exit'), delay(3000)])
  }
  server.close()
  await rm(temp, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function navigate(url) {
  await client.Page.navigate({ url })
  const expected = new URL(url)
  await waitFor(() => evaluate(`location.origin === ${JSON.stringify(expected.origin)} && location.pathname === ${JSON.stringify(expected.pathname)}`), `navigation to ${url}`, 1200)
  await waitFor(() => evaluate('document.readyState === "complete"'), `page ${url}`, 1200)
}

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser evaluation failed')
  return result.result.value
}

async function waitFor(callback, label, attempts = 180) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const result = await callback()
    if (result)
      return result
    await delay(100)
  }
  const body = await evaluate('(()=>{const component=document.querySelector("#vue-dialog-reference-placeholder")?.__vueParentComponent;return JSON.stringify({text:document.body.innerText.slice(0,800),html:document.body.innerHTML.slice(0,2400),dialogs:document.querySelectorAll(".sapMDialogOpen").length,props:component?.props,exposed:component?.exposed&&Object.keys(component.exposed),openState:component?.setupState?.openState,visible:component?.setupState?.effectiveProps?.value?.visible,errors:window.__ui5DialogErrors})})()').catch(() => '')
  throw new Error(`Timed out waiting for ${label}: ${body}`)
}

async function capture() {
  const data = await evaluate('(()=>{const el=document.querySelector(".sapMDialogOpen"),r=el.getBoundingClientRect(),rect=e=>{const x=e?.getBoundingClientRect();return x&&{x:x.x,y:x.y,width:x.width,height:x.height}},title=el.querySelector(".sapMDialogTitle"),titleBar=el.querySelector(".sapMDialogTitleGroup .sapMBar"),ph=el.querySelector(".sapMDialogTitleGroup .sapMBarPH"),section=el.querySelector(".sapMDialogSection"),scroll=el.querySelector(".sapMDialogScroll"),content=el.querySelector(".sapMDialogScrollCont"),footer=el.querySelector(".sapMDialogFooter"),bar=el.querySelector(".sapMDialogFooter .sapMTB"),text=content?.firstElementChild,headerIcon=el.querySelector(".sapMDialogIcon"),buttons=[...el.querySelectorAll(".sapMBtn")].map(b=>{const icon=b.querySelector(".sapMBtnIcon"),s=getComputedStyle(b);return{box:rect(b),classes:b.className,marginLeft:s.marginLeft,marginRight:s.marginRight,inner:rect(b.querySelector(".sapMBtnInner")),innerClasses:b.querySelector(".sapMBtnInner")?.className,icon:icon&&{className:icon.className,content:icon.getAttribute("data-sap-ui-icon-content"),font:getComputedStyle(icon).fontFamily,color:getComputedStyle(icon).color,before:getComputedStyle(icon,"::before").content}}});const bs=bar&&getComputedStyle(bar);const scrollMetrics=e=>e&&{box:rect(e),clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,overflowX:getComputedStyle(e).overflowX,overflowY:getComputedStyle(e).overflowY,inlineStyle:e.style.cssText};return{x:r.x,y:r.y,width:r.width,height:r.height,contentText:content?.textContent,textStyle:text&&{className:text.className,box:rect(text),color:getComputedStyle(text).color,fontSize:getComputedStyle(text).fontSize,visibility:getComputedStyle(text).visibility,opacity:getComputedStyle(text).opacity},parts:{header:rect(el.querySelector(".sapMDialogHeader")),titleGroup:rect(el.querySelector(".sapMDialogTitleGroup")),titleBar:rect(titleBar),title:rect(title),headerIcon:rect(headerIcon),headerIconContent:headerIcon?.getAttribute("data-sap-ui-icon-content"),barPH:rect(ph),section:scrollMetrics(section),scroll:scrollMetrics(scroll),content:scrollMetrics(content),footer:rect(footer),footerBar:rect(bar),buttons},style:{root:el.className,bar:titleBar?.className,justify:ph&&getComputedStyle(ph).justifyContent,titleTextAlign:title&&getComputedStyle(title).textAlign,sectionPadding:getComputedStyle(section).padding,contentDisplay:getComputedStyle(content).display,footerDisplay:getComputedStyle(footer).display,footerBar:bs&&{display:bs.display,paddingLeft:bs.paddingLeft,paddingRight:bs.paddingRight,direction:bs.direction,justifyContent:bs.justifyContent}}}})()')
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false })
  const source = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const captureViewport = process.env.UI5_DIALOG_CAPTURE_VIEWPORT === '1'
  const width = captureViewport ? source.width : Math.ceil(data.width)
  const height = captureViewport ? source.height : Math.ceil(data.height)
  const cropped = new PNG({ width, height })
  const sourceX = captureViewport ? 0 : Math.max(0, Math.round(data.x))
  const sourceY = captureViewport ? 0 : Math.max(0, Math.round(data.y))
  const targetX = captureViewport ? 0 : Math.max(0, -Math.round(data.x))
  const targetY = captureViewport ? 0 : Math.max(0, -Math.round(data.y))
  const copyWidth = Math.min(width - targetX, source.width - sourceX)
  const copyHeight = Math.min(height - targetY, source.height - sourceY)
  if (copyWidth > 0 && copyHeight > 0)
    PNG.bitblt(source, cropped, sourceX, sourceY, copyWidth, copyHeight, targetX, targetY)
  return { ...data, png: PNG.sync.write(cropped) }
}

async function captureStable(description) {
  await waitForStableDialogLayout(description)
  let previous = await capture()
  for (let attempt = 0; attempt < 12; attempt++) {
    await delay(150)
    await waitForStableDialogLayout(description)
    const current = await capture()
    if (current.png.equals(previous.png))
      return current
    previous = current
  }
  throw new Error(`${description} did not reach a stable screenshot after 12 frames`)
}

async function performDialogGesture(gesture) {
  if (!['move', 'resize'].includes(gesture))
    throw new Error(`Unsupported dialog gesture "${gesture}"; use "move" or "resize".`)
  const point = await evaluate(`(()=>{const root=document.querySelector(".sapMDialogOpen"),target=root?.querySelector(${JSON.stringify(gesture === 'move' ? '.sapMDialogTitleGroup' : '.sapMDialogResizeHandle')}),rect=target?.getBoundingClientRect();return rect&&{x:${gesture === 'move' ? 'rect.x+2' : 'rect.x+rect.width/2'},y:rect.y+rect.height/2,targetClass:target.className,targetRect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height}}})()`)
  if (!point)
    throw new Error(`Could not find the Dialog ${gesture} target.`)
  const deltaX = gesture === 'resize' && rtlDialog ? -20 : 20
  const moved = { x: point.x + deltaX, y: point.y + 20 }
  await client.Input.dispatchMouseEvent({ type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1 })
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: moved.x, y: moved.y, button: 'left', buttons: 1 })
  await delay(100)
  await client.Input.dispatchMouseEvent({ type: 'mouseReleased', x: moved.x, y: moved.y, button: 'left', buttons: 0 })
  await evaluate('(()=>{const root=document.querySelector(".sapMDialogOpen"),target=root?.querySelector(".sapMDialogBeginButton button,.sapMDialogBeginButton [tabindex],button.sapMDialogBeginButton,.sapMDialogBeginButton[tabindex]");(target??root)?.focus({preventScroll:true});return document.activeElement?.id ?? document.activeElement?.tagName})()')
  await delay(150)
  const geometry = await evaluate('(()=>{const el=document.querySelector(".sapMDialogOpen"),r=el.getBoundingClientRect(),style=getComputedStyle(el),active=document.activeElement;return{x:r.x,y:r.y,width:r.width,height:r.height,inlineLeft:el.style.left,borderLeft:style.borderLeftWidth,borderRight:style.borderRightWidth,active:{id:active?.id,className:active?.className,tagName:active?.tagName}}})()')
  return { ...geometry, start: point, moved }
}

async function waitForStableDialogLayout(description) {
  let previous = ''
  let stableReadings = 0
  for (let attempt = 0; attempt < 32; attempt++) {
    const layout = await evaluate('(()=>{const e=document.querySelector(".sapMDialogOpen"),rect=x=>{const r=x?.getBoundingClientRect();return r&&[r.x,r.y,r.width,r.height]};return JSON.stringify([rect(e),rect(e?.querySelector(".sapMDialogTitleGroup")),rect(e?.querySelector(".sapMDialogSection")),rect(e?.querySelector(".sapMDialogFooter"))])})()')
    if (layout === previous)
      stableReadings++
    else
      stableReadings = 0
    if (stableReadings >= 4)
      return
    previous = layout
    await delay(125)
  }
  throw new Error(`${description} layout did not stabilize after 32 readings`)
}

async function measureStretchedDialog() {
  return evaluate('(()=>{const e=document.querySelector(".sapMDialogOpen"),r=e.getBoundingClientRect(),s=getComputedStyle(e),layer=document.querySelector(".sapMDialogBlockLayer"),ls=layer&&getComputedStyle(layer),button=e.querySelector(".sapMBarRight .sapMBtn"),icon=button?.querySelector(".sapMBtnIcon"),t=e.querySelector(".sapMDialogTitle"),content=e.querySelector(".sapMDialogScrollCont"),text=content?.firstElementChild,b=e.querySelector(".sapMDialogTitleGroup .sapMBar"),buttons=[...e.querySelectorAll(".sapMDialogFooter .sapMBtn")].map(x=>({text:x.innerText,className:x.className,disabled:x.disabled,color:getComputedStyle(x).color,background:getComputedStyle(x.querySelector(".sapMBtnInner")).backgroundColor,opacity:getComputedStyle(x).opacity}));const style=x=>x&&({color:getComputedStyle(x).color,opacity:getComputedStyle(x).opacity,filter:getComputedStyle(x).filter,visibility:getComputedStyle(x).visibility,background:getComputedStyle(x).backgroundColor,fontFamily:getComputedStyle(x).fontFamily,fontSize:getComputedStyle(x).fontSize,fontWeight:getComputedStyle(x).fontWeight,lineHeight:getComputedStyle(x).lineHeight,letterSpacing:getComputedStyle(x).letterSpacing,textShadow:getComputedStyle(x).textShadow,transform:getComputedStyle(x).transform});const titleRect=t?.getBoundingClientRect();const stack=titleRect?document.elementsFromPoint(titleRect.x+3,titleRect.y+titleRect.height/2).slice(0,5).map(x=>({tag:x.tagName,className:x.className,opacity:getComputedStyle(x).opacity,filter:getComputedStyle(x).filter,background:getComputedStyle(x).backgroundColor,zIndex:getComputedStyle(x).zIndex})):[];return{rect:{x:r.x,y:r.y,width:r.width,height:r.height},inline:e.style.cssText,style:{left:s.left,right:s.right,top:s.top,bottom:s.bottom,width:s.width,height:s.height,maxWidth:s.maxWidth,transform:s.transform,translate:s.translate,opacity:s.opacity,zIndex:s.zIndex},layer:layer&&{rect:(()=>{const x=layer.getBoundingClientRect();return{x:x.x,y:x.y,width:x.width,height:x.height}})(),opacity:ls.opacity,zIndex:ls.zIndex,display:ls.display},hitTargets:{center:document.elementFromPoint(r.x+r.width/2,r.y+10)?.className,headerButton:button&&document.elementFromPoint(button.getBoundingClientRect().x+5,button.getBoundingClientRect().y+5)?.className,activeElement:document.activeElement?.className,stack},title:{text:t?.innerText,rect:titleRect&&{x:titleRect.x,y:titleRect.y,width:titleRect.width,height:titleRect.height},style:style(t)},content:{text:text?.innerText,rect:(()=>{const x=text?.getBoundingClientRect();return x&&{x:x.x,y:x.y,width:x.width,height:x.height}})(),style:style(text)},fullscreen:{className:button?.className,style:style(button),icon:style(icon),iconContent:icon?.getAttribute("data-sap-ui-icon-content"),iconBefore:getComputedStyle(icon,"::before").content,tooltip:button?.getAttribute("aria-label")},bar:b&&(()=>{const x=b.getBoundingClientRect();return{x:x.x,y:x.y,width:x.width,height:x.height}})(),buttons}})()')
}
