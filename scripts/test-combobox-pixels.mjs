import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
/* eslint import/newline-after-import: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const density = process.argv[2] === 'compact' ? 'compact' : 'cozy'
const secondaryValues = process.argv[3] === 'secondary'
const maxPickerHeight = process.argv[3] === 'max-height'
const clearIcon = process.argv[3] === 'clear'
const focusedControl = process.argv[3] === 'focused'
const hoveredControl = process.argv[3] === 'hovered'
const filteredPopup = process.argv[3] === 'filtered'
const rtl = process.argv[3] === 'rtl'
const phoneDialog = process.argv[3] === 'phone'
const densityClass = `sapUiSize${density[0].toUpperCase()}${density.slice(1)}`
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6006'
const viewport = { width: phoneDialog ? 390 : 756, height: phoneDialog ? 844 : 488, deviceScaleFactor: 1, mobile: phoneDialog }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SAPUI5 ComboBox ${density} popup pixel reference</title>
  <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false" data-sap-ui-rtl="${rtl}"></script>
  <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:${viewport.width}px;height:${viewport.height}px;padding:16px;background:#fff}#reference-control{width:18rem}</style></head>
  <body class="sapUiBody ${densityClass}"><main id="reference-page"><div id="reference-control"></div></main><script>
    sap.ui.getCore().attachInit(function(){
      if (${phoneDialog}) { sap.ui.Device.system.phone = true; }
      const combo = new sap.m.ComboBox({id:'sap-combobox-reference',width:'18rem',selectedKey:${JSON.stringify(filteredPopup ? '' : 'HT-3000')},showSecondaryValues:${secondaryValues},showClearIcon:${clearIcon},maxPickerHeight:${maxPickerHeight ? '\'120px\'' : 'undefined'},items:[
        new sap.ui.core.ListItem({key:'HT-1000',text:'Notebook Basic 15',additionalText:'SKU-1000'}),
        new sap.ui.core.ListItem({key:'HT-1001',text:'Notebook Basic 17',additionalText:'SKU-1001'}),
        new sap.ui.core.ListItem({key:'HT-2000',text:'Smartphone 5',additionalText:'SKU-1002'}),
        new sap.ui.core.ListItem({key:'HT-3000',text:'Very Best Screens',additionalText:'SKU-1003'})
      ]});
      combo.placeAt('reference-control');
      sap.ui.getCore().applyChanges();
      window.sapComboBox = combo;
      window.sapComboBoxPixelReferenceReady = true;
      requestAnimationFrame(() => requestAnimationFrame(() => ${clearIcon || focusedControl || filteredPopup ? 'combo.getFocusDomRef().focus()' : hoveredControl ? 'void 0' : 'combo.showItems()'}));
    });
  </script></body></html>`

async function waitFor(callback, description, timeout = 90_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page load ${url}`)
}

async function waitForPaint(client) {
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))))')
}

async function typeText(client, text) {
  const key = text[0]?.toUpperCase()
  if (key)
    await client.Input.dispatchKeyEvent({ type: 'keyDown', key, code: `Key${key}` })
  await client.Input.insertText({ text })
  if (key)
    await client.Input.dispatchKeyEvent({ type: 'keyUp', key, code: `Key${key}` })
}

async function capturePopup(client, selector) {
  const timeout = phoneDialog ? 15_000 : 90_000
  await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), `${selector} popup`, timeout)
  await waitFor(() => evaluate(client, `(() => { const popup=document.querySelector(${JSON.stringify(selector)}); const row=popup?.querySelector('[role="option"]'); return Boolean(row && getComputedStyle(popup).visibility === 'visible' && getComputedStyle(popup).opacity === '1'); })()`), `${selector} visible list row`, timeout)
  await evaluate(client, 'new Promise(resolve => setTimeout(resolve, 500))')
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const popup=document.querySelector(${JSON.stringify(selector)});
    const list=popup.querySelector('[role="listbox"]');
    const rows=[...popup.querySelectorAll('[role="option"]')];
    const describe=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,padding:s.padding,color:s.color,background:s.backgroundColor,border:s.border,borderRadius:s.borderRadius,boxShadow:s.boxShadow}};
    const texts=rows.map(row=>{const info=row.querySelector('.sapMSLIInfo');const infoText=info?.querySelector('.sapMObjStatusText')?.textContent.trim()||'';const title=row.querySelector('.sapMSLITitle,.sapMSLITitleOnly');return {title:title?.textContent.replace(info?.textContent||'','').replace('Objektstatus','').trim()||'',info:infoText||info?.textContent.trim()||''};});
    return {popup:describe(popup),list:describe(list),rows:rows.map(row=>({...describe(row),className:row.className})),texts,selected:rows.map(row=>row.getAttribute('aria-selected')),className:popup.className,selectedKey:window.sapComboBox?.getSelectedKey(),selectedItem:window.sapComboBox?.getSelectedItem()?.getText()||null};
  })()`)
  if (!metrics.popup.width || !metrics.popup.height)
    throw new Error(`ComboBox popup has no size: ${JSON.stringify(metrics)}`)
  const clip = { x: Math.max(0, Math.floor(metrics.popup.x)), y: Math.max(0, Math.floor(metrics.popup.y)), width: Math.ceil(metrics.popup.width), height: Math.ceil(metrics.popup.height), scale: 1 }
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(screenshot.data, 'base64') }
}

async function captureClearIcon(client, selector) {
  await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), `${selector} ComboBox`)
  await waitFor(() => evaluate(client, `(() => { const icon=document.querySelector(${JSON.stringify(selector)}+' .sapMComboBoxBaseClearIcon'); return Boolean(icon && getComputedStyle(icon).display !== 'none' && getComputedStyle(icon).visibility === 'visible'); })()`), `${selector} clear icon`)
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const root=document.querySelector(${JSON.stringify(selector)});
    const input=root.querySelector('input[role="combobox"]');
    const icon=root.querySelector('.sapMComboBoxBaseClearIcon');
    const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    return {root:rect(root),input:rect(input),icon:rect(icon),iconClass:icon.className,value:input.value};
  })()`)
  const clip = { x: Math.max(0, Math.floor(metrics.root.x)), y: Math.max(0, Math.floor(metrics.root.y)), width: Math.ceil(metrics.root.width), height: Math.ceil(metrics.root.height), scale: 1 }
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(screenshot.data, 'base64') }
}

async function captureFocusedControl(client, selector) {
  await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), `${selector} ComboBox`)
  await evaluate(client, `(() => { const input=document.querySelector(${JSON.stringify(selector)}+' input[role="combobox"]'); input.focus(); input.style.caretColor='transparent'; })()`)
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const root=document.querySelector(${JSON.stringify(selector)});
    const input=root.querySelector('input[role="combobox"]');
    const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    return {root:rect(root),input:rect(input),focused:document.activeElement===input,rootClass:root.className,inputClass:input.className};
  })()`)
  const clip = { x: Math.max(0, Math.floor(metrics.root.x)), y: Math.max(0, Math.floor(metrics.root.y)), width: Math.ceil(metrics.root.width), height: Math.ceil(metrics.root.height), scale: 1 }
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(screenshot.data, 'base64') }
}

async function captureHoveredControl(client, selector) {
  await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), `${selector} ComboBox`)
  await evaluate(client, `document.querySelector(${JSON.stringify(selector)}+' input[role="combobox"]')?.blur()`)
  const { root } = await client.DOM.getDocument({ depth: 1, pierce: true })
  const hoverSelector = `${selector} .sapMInputBaseContentWrapper`
  const { nodeId } = await client.DOM.querySelector({ nodeId: root.nodeId, selector: hoverSelector })
  if (!nodeId)
    throw new Error(`Could not locate hover target: ${hoverSelector}`)
  await client.CSS.forcePseudoState({ nodeId, forcedPseudoClasses: ['hover'] })
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const root=document.querySelector(${JSON.stringify(selector)});
    const input=root.querySelector('input[role="combobox"]');
    const wrapper=root.querySelector('.sapMInputBaseContentWrapper');
    const rect=element=>{const r=element.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    return {root:rect(root),input:rect(input),wrapper:rect(wrapper),focused:document.activeElement===input};
  })()`)
  const clip = { x: Math.max(0, Math.floor(metrics.root.x)), y: Math.max(0, Math.floor(metrics.root.y)), width: Math.ceil(metrics.root.width), height: Math.ceil(metrics.root.height), scale: 1 }
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: false, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(screenshot.data, 'base64') }
}

function compare(reference, candidate) {
  const sourceExpected = PNG.sync.read(reference.png)
  const sourceActual = PNG.sync.read(candidate.png)
  const width = Math.max(sourceExpected.width, sourceActual.width)
  const height = Math.max(sourceExpected.height, sourceActual.height)
  const pad = (source) => {
    const result = new PNG({ width, height })
    result.data.fill(255)
    for (let y = 0; y < source.height; y++) {
      const start = y * source.width * 4
      source.data.copy(result.data, y * width * 4, start, start + source.width * 4)
    }
    return result
  }
  const expected = pad(sourceExpected)
  const actual = pad(sourceActual)
  const diff = new PNG({ width: expected.width, height: expected.height })
  const pixels = pixelmatch(expected.data, actual.data, diff.data, expected.width, expected.height, { threshold: 0.3 })
  return { ratio: pixels / (expected.width * expected.height), pixels, expected, actual, diff: PNG.sync.write(diff) }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-combobox-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
let preserveTempRoot = false
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge debugging port')
  target = await waitFor(async () => {
    const pages = (await CDP.List({ port: debuggingPort })).filter(item => item.type === 'page')
    return pages.find(item => item.url === 'about:blank') ?? pages.find(item => !item.url.startsWith('edge://'))
  }, 'Edge page target')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.DOM.enable(), client.CSS.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  if (phoneDialog)
    await client.Emulation.setUserAgentOverride({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })

  const storyId = secondaryValues ? 'sap-m-combobox--secondary-values' : maxPickerHeight ? 'sap-m-combobox--max-picker-height' : clearIcon ? 'sap-m-combobox--clear-icon' : focusedControl ? 'sap-m-combobox--focused' : filteredPopup ? 'sap-m-combobox--filtered' : 'sap-m-combobox--default'
  await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
  try {
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMComboBox input[role=combobox]"))'), 'Vue ComboBox story')
  }
  catch (error) {
    const pageState = await evaluate(client, 'JSON.stringify({url:location.href,title:document.title,readyState:document.readyState,body:document.body?.innerText?.slice(0,1000),root:document.querySelector("#storybook-root")?.innerHTML?.slice(0,1500)})')
    throw new Error(`${error.message}; browser state: ${pageState}`)
  }
  await evaluate(client, `(() => {
    for (const node of document.querySelectorAll('.sapUiSizeCozy,.sapUiSizeCompact,.sapUiSizeCondensed')) node.classList.remove('sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed');
    for (const node of [document.documentElement,document.body]) { node.classList.add(${JSON.stringify(densityClass)}); node.style.backgroundColor='#fff'; }
    if (${rtl}) { document.documentElement.dir='rtl'; document.body.dir='rtl'; document.body.classList.add('sapUiRtl'); }
    const root=document.querySelector('#storybook-root');root.style.boxSizing='border-box';root.style.width='${viewport.width}px';root.style.height='${viewport.height}px';root.style.padding='16px';root.style.background='#fff';
    const input=document.querySelector('.sapMComboBox input[role=combobox]');
    if (${clearIcon || focusedControl || filteredPopup}) { input.focus(); input.style.caretColor='transparent'; }
    else if (${hoveredControl}) { input.blur(); }
    if (!${clearIcon || focusedControl || hoveredControl || filteredPopup}) { input.dispatchEvent(new KeyboardEvent('keydown',{key:'F4',bubbles:true,cancelable:true})); }
  })()`)
  if (phoneDialog)
    console.log(`Phone viewport: ${await evaluate(client, 'JSON.stringify({innerWidth,visualViewport:visualViewport?.width,expanded:document.querySelector("input[role=combobox]")?.getAttribute("aria-expanded"),popup:document.querySelector("[id$=popup]")?.outerHTML.slice(0,600),dialogs:[...document.querySelectorAll(".sapMDialog")].map(node=>node.id)})')}`)
  if (filteredPopup)
    await typeText(client, 'Note')
  let candidate
  if (clearIcon)
    candidate = await captureClearIcon(client, '.sapMComboBox')
  else if (focusedControl)
    candidate = await captureFocusedControl(client, '.sapMComboBox')
  else if (hoveredControl)
    candidate = await captureHoveredControl(client, '.sapMComboBox')
  else
    candidate = await capturePopup(client, phoneDialog ? '.sapMDialog' : '.ui5-combobox-picker')

  const referenceServer = (await import('node:http')).createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(referenceHtml)
  })
  referenceServer.listen(0, '127.0.0.1')
  await new Promise(resolve => referenceServer.once('listening', resolve))
  try {
    await navigate(client, `http://127.0.0.1:${referenceServer.address().port}/`)
    await waitFor(() => evaluate(client, 'window.sapComboBoxPixelReferenceReady === true'), 'SAPUI5 1.153 ComboBox bootstrap')
    if (phoneDialog)
      console.log(`SAP phone state: ${await evaluate(client, 'JSON.stringify({userAgent:navigator.userAgent,phone:sap.ui.Device.system.phone,pickerType:window.sapComboBox.getPickerType(),dialogs:[...document.querySelectorAll(".sapMDialog")].map(node=>node.id)})')}`)
    await waitFor(() => evaluate(client, 'document.fonts ? Promise.resolve([...document.fonts].some(face=>face.family.replace(/["\']/g,"")==="72"&&face.status==="loaded")) : true'), 'SAP Horizon 72 font load')
    if (filteredPopup)
      await typeText(client, 'Note')
    if (clearIcon)
      await evaluate(client, 'window.sapComboBox.getFocusDomRef().focus()')
    let reference
    if (clearIcon)
      reference = await captureClearIcon(client, '.sapMComboBox')
    else if (focusedControl)
      reference = await captureFocusedControl(client, '.sapMComboBox')
    else if (hoveredControl)
      reference = await captureHoveredControl(client, '.sapMComboBox')
    else
      reference = await capturePopup(client, phoneDialog ? '.sapMDialog' : '.sapMComboBoxBasePicker')
    const comparison = compare(reference, candidate)
    const errors = []
    if (comparison.ratio > 0.0002)
      errors.push(`${comparison.pixels} differing pixels (${(comparison.ratio * 100).toFixed(3)}%), max 0.020%`)
    if (clearIcon) {
      for (const key of ['x', 'y', 'width', 'height']) {
        if (Math.abs(reference.root[key] - candidate.root[key]) > 1)
          errors.push(`control ${key} differs: SAP ${reference.root[key]}, Vue ${candidate.root[key]}`)
        if (Math.abs(reference.icon[key] - candidate.icon[key]) > 1)
          errors.push(`clear icon ${key} differs: SAP ${reference.icon[key]}, Vue ${candidate.icon[key]}`)
      }
      if (reference.value !== candidate.value)
        errors.push(`selected value differs: SAP ${reference.value}, Vue ${candidate.value}`)
    }
    else if (focusedControl || hoveredControl) {
      for (const key of ['x', 'y', 'width', 'height']) {
        if (Math.abs(reference.root[key] - candidate.root[key]) > 1)
          errors.push(`control ${key} differs: SAP ${reference.root[key]}, Vue ${candidate.root[key]}`)
      }
      if (focusedControl && (!reference.focused || !candidate.focused))
        errors.push(`focused state differs: SAP ${reference.focused}, Vue ${candidate.focused}`)
      if (hoveredControl && (reference.focused || candidate.focused))
        errors.push(`hovered state unexpectedly focused: SAP ${reference.focused}, Vue ${candidate.focused}`)
    }
    else {
      for (const key of ['x', 'y', 'width', 'height']) {
        if (Math.abs(reference.popup[key] - candidate.popup[key]) > 1)
          errors.push(`popup ${key} differs: SAP ${reference.popup[key]}, Vue ${candidate.popup[key]}`)
      }
      if (JSON.stringify(reference.texts) !== JSON.stringify(candidate.texts))
        errors.push(`item texts differ: SAP ${JSON.stringify(reference.texts)}, Vue ${JSON.stringify(candidate.texts)}`)
      if (JSON.stringify(reference.selected) !== JSON.stringify(candidate.selected))
        errors.push(`selected state differs: SAP ${JSON.stringify(reference.selected)}, Vue ${JSON.stringify(candidate.selected)}`)
    }

    if (errors.length) {
      const { mkdir, writeFile } = await import('node:fs/promises')
      const diagnostics = join(tempRoot, 'comparison')
      await mkdir(diagnostics, { recursive: true })
      await writeFile(join(diagnostics, 'sap-combobox-popup.png'), reference.png)
      await writeFile(join(diagnostics, 'vue-combobox-popup.png'), candidate.png)
      if (comparison.diff)
        await writeFile(join(diagnostics, 'diff.png'), comparison.diff)
      preserveTempRoot = true
      console.error(`SAP surface: ${JSON.stringify(clearIcon ? reference : reference.popup)}; Vue surface: ${JSON.stringify(clearIcon ? candidate : candidate.popup)}`)
      console.error(`SAP rows: ${JSON.stringify(reference.rows)}; Vue rows: ${JSON.stringify(candidate.rows)}; SAP selection: ${JSON.stringify({ key: reference.selectedKey, item: reference.selectedItem })}`)
      throw new Error(`${errors.join('; ')}. Diagnostic screenshots: ${diagnostics}`)
    }
    if (clearIcon)
      console.log(`PASS SAPUI5 1.153.0 ComboBox ${density} clear icon: ${comparison.pixels} differing pixels.`)
    else if (focusedControl)
      console.log(`PASS SAPUI5 1.153.0 ComboBox ${density} focused control: ${comparison.pixels} differing pixels.`)
    else if (hoveredControl)
      console.log(`PASS SAPUI5 1.153.0 ComboBox ${density} hover control: ${comparison.pixels} differing pixels.`)
    else
      console.log(`PASS SAPUI5 1.153.0 ComboBox ${density} popup: ${reference.popup.width}x${reference.popup.height}, ${comparison.pixels} differing pixels.`)
  }
  finally {
    referenceServer.closeAllConnections?.()
    await Promise.race([new Promise(resolve => referenceServer.close(resolve)), new Promise(resolve => setTimeout(resolve, 2000))])
  }
}
finally {
  if (client)
    await Promise.race([client.close().catch(() => {}), new Promise(resolve => setTimeout(resolve, 2000))])
  if (target && debuggingPort)
    await Promise.race([CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {}), new Promise(resolve => setTimeout(resolve, 2000))])
  if (edge && edge.exitCode === null) {
    edge.kill()
  }
  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolve => edge.once('close', resolve)), new Promise(resolve => setTimeout(resolve, 3000))])
  if (!preserveTempRoot)
    await Promise.race([rm(tempRoot, { recursive: true, force: true }).catch(() => {}), new Promise(resolve => setTimeout(resolve, 2000))])
}
