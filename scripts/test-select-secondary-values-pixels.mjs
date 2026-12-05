import { Buffer } from 'node:buffer'
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
/* eslint import/newline-after-import: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')

const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule

const { PNG } = require('pngjs')
const execFileAsync = promisify(execFile)

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const mode = ['wrapped', 'readonly-secondary', 'auto-width', 'icon-only', 'grouped', 'busy', 'disabled', 'selected-hover', 'style-override'].includes(process.argv[2]) ? process.argv[2] : 'secondary'
const density = process.argv[3] === 'compact' ? 'compact' : 'cozy'
const densityClass = `sapUiSize${density[0].toUpperCase()}${density.slice(1)}`
const isWrapped = mode === 'wrapped'
const isReadonlySecondary = mode === 'readonly-secondary'
const isAutoWidth = mode === 'auto-width'
const isIconOnly = mode === 'icon-only'
const isGrouped = mode === 'grouped'
const isBusy = mode === 'busy'
const isDisabled = mode === 'disabled'
const isSelectedHover = mode === 'selected-hover'
const isStyleOverride = mode === 'style-override'
const isField = isReadonlySecondary || isAutoWidth || isIconOnly || isBusy || isDisabled || isStyleOverride
const styleOverrideClass = 'rounded-xl bg-amber-50 text-emerald-700 ring-2 ring-fuchsia-500 ui5-select-parity-override'
const styleOverrideCss = `.sapMSlt.rounded-xl{border-radius:.75rem!important}.sapMSlt.bg-amber-50{background-color:#fffbeb!important}.sapMSlt.text-emerald-700 .sapMSltLabel{color:#047857!important}.sapMSlt.ring-2{box-shadow:inset 0 0 0 2px #d946ef!important}`
const isRTL = process.env.UI5_SELECT_RTL === '1'
const longItemText = 'Market Hall Bern offers a broad range of regional products, fresh food, household essentials, and seasonal promotions.'
const referenceItems = isGrouped
  ? `new sap.ui.core.SeparatorItem({id:'group-popular',text:'Popular Countries'}), new sap.ui.core.Item({id:'country-ar',key:'AR',text:'Argentina'}), new sap.ui.core.Item({id:'country-al',key:'AL',text:'Albania'}), new sap.ui.core.Item({id:'country-au',key:'AU',text:'Australia'}), new sap.ui.core.SeparatorItem({id:'group-other',text:'Other Countries'}), new sap.ui.core.Item({id:'country-at',key:'AT',text:'Austria'}), new sap.ui.core.Item({id:'country-be',key:'BE',text:'Belgium'})`
  : `new sap.ui.core.ListItem({key:'${isWrapped ? 'long' : isAutoWidth ? 'auto' : '1000'}',text:${JSON.stringify(isWrapped || isAutoWidth ? longItemText : 'Market Hall Bern')},additionalText:'1000'}), new sap.ui.core.ListItem({key:'${isWrapped ? 'other' : '1001'}',text:${JSON.stringify(isWrapped ? 'Short item' : 'Market Hall Zürich')},additionalText:'1001'}), new sap.ui.core.ListItem({key:'${isWrapped ? 'third' : '1002'}',text:${JSON.stringify(isWrapped ? 'Another short item' : 'Cedar Express Basel')},additionalText:'1002'})`
const viewport = { width: Number(process.env.UI5_SELECT_VIEWPORT_WIDTH) || 756, height: 488, deviceScaleFactor: 1, mobile: false }
const controlWidth = Math.max(0, viewport.width - 32)
const strictPixelComparison = process.env.UI5_PIXEL_STRICT === '1'
const maxPixelRatio = strictPixelComparison ? 0 : 0.0002
const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

const referenceHtml = `<!doctype html><html lang="en" dir="${isRTL ? 'rtl' : 'ltr'}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SAPUI5 Select ${mode} ${density} pixel reference</title>
  <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
  <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:${viewport.width}px;height:${viewport.height}px;padding:16px;background:#fff}#reference-control{width:${controlWidth}px}${isStyleOverride ? styleOverrideCss : ''}</style></head>
  <body class="sapUiBody ${densityClass}"><main id="reference-page"><div id="reference-control"></div></main><script>
    sap.ui.getCore().attachInit(function(){
      sap.ui.getCore().getConfiguration().setRTL(${isRTL});
      const select = new sap.m.Select({id:'sap-select-secondary',type:'${isIconOnly ? 'IconOnly' : 'Default'}',icon:'${isIconOnly ? 'sap-icon://search' : ''}',tooltip:'Search suppliers',width:'${isWrapped ? '14rem' : isAutoWidth ? '80%' : isIconOnly ? '12rem' : '100%'}',maxWidth:'${isAutoWidth ? '200px' : isIconOnly ? '3rem' : '100%'}',selectedKey:'${isGrouped ? 'AR' : isWrapped ? 'long' : isAutoWidth ? 'auto' : '1000'}',busy:${isBusy},busyIndicatorDelay:${isBusy ? 0 : 1000},enabled:${!isDisabled},showSecondaryValues:${!isWrapped && !isAutoWidth && !isIconOnly && !isGrouped},editable:${!isReadonlySecondary},autoAdjustWidth:${isAutoWidth},twoColumnSeparator:'Dash',wrapItemsText:${isWrapped},columnRatio:'3:2',items:[${referenceItems}]});
      if (${isStyleOverride}) select.addStyleClass(${JSON.stringify(styleOverrideClass)});
      select.placeAt('reference-control');
      sap.ui.getCore().applyChanges();
      window.sapSelectSecondaryReady = true;
      if (${!isField}) select.open();
    });
  </script></body></html>`

async function waitFor(callback, { timeout = 30_000, description = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolveDelay => setTimeout(resolveDelay, 100))
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function hoverSelectedRow(client, pickerSelector) {
  await evaluate(client, `(() => { const style = document.createElement('style'); style.dataset.selectPixelMotion = 'disabled'; style.textContent = '.sapMSelectListItemBase, .sapMSelectListItemBase * { transition: none !important; animation: none !important; }'; document.head.append(style); })()`)
  const point = await waitFor(() => evaluate(client, `(() => {
    const picker = document.querySelector(${JSON.stringify(pickerSelector)});
    const row = picker?.querySelector('.sapMSelectListItemBaseSelected') || picker?.querySelector('.sapMSelectListItemBase');
    if (!row) return null;
    const rect = row.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || rect.bottom <= 0 || rect.top >= innerHeight) return null;
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, row: row.className, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
  })()`), { description: `${pickerSelector} visible selected row` })
  if (!point)
    throw new Error('Cannot hover selected Select item; the picker row is missing.')
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: point.x, y: point.y })
  await client.DOM.enable()
  const { root } = await client.DOM.getDocument()
  const { nodeId: pickerNodeId } = await client.DOM.querySelector({ nodeId: root.nodeId, selector: pickerSelector })
  const { nodeId: rowNodeId } = await client.DOM.querySelector({ nodeId: pickerNodeId, selector: '.sapMSelectListItemBaseSelected' })
  if (!rowNodeId)
    throw new Error(`Cannot force selected row hover in ${pickerSelector}.`)
  await client.CSS.enable()
  await client.CSS.forcePseudoState({ nodeId: rowNodeId, forcedPseudoClasses: ['hover'] })
  await new Promise(resolveDelay => setTimeout(resolveDelay, 150))
  const hoverState = await evaluate(client, `(() => {
    const row = document.querySelector(${JSON.stringify(pickerSelector)})?.querySelector('.sapMSelectListItemBaseSelected');
    return { hover: row?.matches(':hover'), element: document.elementFromPoint(${point.x}, ${point.y})?.className, rowClass: row?.className };
  })()`)
  process.stdout.write(`Select hover diagnostics: ${JSON.stringify({ point, ...hoverState })}\n`)
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), { description: `page load ${url}` })
}

async function waitForPaint(client) {
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))')
}

async function capturePicker(client, selector) {
  await waitFor(() => evaluate(client, `!!document.querySelector(${JSON.stringify(selector)})`), { description: `${selector} popup` })
  await evaluate(client, 'new Promise(resolve => setTimeout(resolve, 300))')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const picker = document.querySelector(${JSON.stringify(selector)});
    const list = picker.querySelector('.sapMSelectList');
    const content = picker.querySelector('.sapMPopoverCont');
    const row = list.querySelector('.sapMSelectListRow') || list.querySelector('.sapMSelectListItemBase');
    const first = row.querySelector('.sapMSelectListFirstCell') || row;
    const second = row.querySelector('.sapMSelectListLastCell');
    const rect = element => { const box = element.getBoundingClientRect(); const style = getComputedStyle(element); return { x: box.x, y: box.y, width: box.width, height: box.height, direction: style.direction, maxWidth: style.maxWidth, fontFamily: style.fontFamily, fontSize: style.fontSize, lineHeight: style.lineHeight, padding: style.padding, margin: style.margin, position: style.position, left: style.left, color: style.color, background: style.backgroundColor, border: style.border, borderRadius: style.borderRadius, boxShadow: style.boxShadow, outline: style.outline, backgroundClip: style.backgroundClip }; };
    return { picker: rect(picker), pickerClass: picker.className, pickerParentClass: picker.parentElement?.className || '', popoverRadiusToken: getComputedStyle(picker).getPropertyValue('--_sap_m_Popover_BorderCornerRadius').trim(), content: content && rect(content), list: rect(list), row: rect(row), first: rect(first), second: second && rect(second), firstText: first.textContent.trim(), secondText: second?.textContent.trim() || '', listClass: list.className, rowClass: row.className, rowHeights: [...list.querySelectorAll('.sapMSelectListItemBase')].map(item => item.getBoundingClientRect().height) };
  })()`)
  const clip = { x: Math.max(0, Math.floor(metrics.picker.x)), y: Math.max(0, Math.floor(metrics.picker.y)), width: Math.ceil(metrics.picker.width), height: Math.ceil(metrics.picker.height), scale: 1 }
  const image = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(image.data, 'base64') }
}

async function captureField(client, selector) {
  await evaluate(client, 'new Promise(resolve => setTimeout(resolve, 500))')
  await waitForPaint(client)
  const metrics = await evaluate(client, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    const label = element.querySelector('.sapMSltLabel');
    const rect = node => { const box = node.getBoundingClientRect(); const style = getComputedStyle(node); return { x: box.x, y: box.y, width: box.width, height: box.height, fontFamily: style.fontFamily, fontSize: style.fontSize, lineHeight: style.lineHeight, padding: style.padding, color: style.color, background: style.backgroundColor, border: style.border, borderRadius: style.borderRadius, boxShadow: style.boxShadow, outline: style.outline, backgroundClip: style.backgroundClip }; };
    return { control: rect(element), label: rect(label), text: label.textContent.trim(), className: element.className, active: document.activeElement === element };
  })()`)
  const clip = { x: Math.max(0, Math.floor(metrics.control.x)), y: Math.max(0, Math.floor(metrics.control.y)), width: Math.ceil(metrics.control.width), height: Math.ceil(metrics.control.height), scale: 1 }
  const image = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { ...metrics, clip, png: Buffer.from(image.data, 'base64') }
}

async function freezeBusyIndicatorFrame(client) {
  await waitFor(() => evaluate(client, 'document.querySelector(".sapUiLocalBusyIndicator")?.getAnimations({ subtree: true }).length > 0'), { description: 'Select busy indicator animations' })
  await evaluate(client, `(() => {
    const indicator = document.querySelector('.sapUiLocalBusyIndicator')
    for (const animation of indicator.getAnimations({ subtree: true })) {
      animation.pause()
      animation.currentTime = 500
    }
  })()`)
}

function comparePixels(reference, candidate) {
  const ref = PNG.sync.read(reference.png)
  const actual = PNG.sync.read(candidate.png)
  if (ref.width !== actual.width || ref.height !== actual.height)
    return { ratio: 1, diff: null, errors: [`capture size differs: SAP ${ref.width}x${ref.height}; Vue ${actual.width}x${actual.height}`] }
  const diff = new PNG({ width: ref.width, height: ref.height })
  const pixels = pixelmatch(ref.data, actual.data, diff.data, ref.width, ref.height, { threshold: 0.3 })
  const ratio = pixels / (ref.width * ref.height)
  return { ratio, diff: PNG.sync.write(diff), errors: ratio > maxPixelRatio ? [`${pixels} differing pixels (${(ratio * 100).toFixed(3)}%), limit ${(maxPixelRatio * 100).toFixed(2)}%`] : [] }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-select-secondary-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const lines = (await readFile(portFile, 'utf8')).split(/\r?\n/)
    const port = Number(lines[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, { description: 'Edge remote debugging port' })
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), { description: 'Edge page target' })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  const story = isGrouped ? 'grouped-items' : isWrapped ? 'wrapping-items' : isReadonlySecondary ? 'read-only-secondary-values' : isAutoWidth ? 'auto-adjust-width' : isIconOnly ? 'icon-only' : isBusy ? 'busy' : isDisabled ? 'disabled' : 'secondary-values'
  await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-select--${story}&viewMode=story`)
  await waitFor(() => evaluate(client, `!!document.querySelector('.sapMSlt') && !!document.querySelector('#storybook-root')`), { description: 'Vue Select Secondary Values story' })
  if (isBusy)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapUiLocalBusyIndicator")'), { description: 'Vue Select busy indicator' })
  await evaluate(client, `(() => {
    document.documentElement.dir = ${JSON.stringify(isRTL ? 'rtl' : 'ltr')};
    document.body.dir = ${JSON.stringify(isRTL ? 'rtl' : 'ltr')};
    document.body.style.direction = ${JSON.stringify(isRTL ? 'rtl' : 'ltr')};
    document.documentElement.classList.toggle('sapUiRtl', ${isRTL});
    document.body.classList.toggle('sapUiRtl', ${isRTL});
    for (const node of document.querySelectorAll('.sapUiSizeCozy, .sapUiSizeCompact, .sapUiSizeCondensed')) {
      node.classList.remove('sapUiSizeCozy', 'sapUiSizeCompact', 'sapUiSizeCondensed');
    }
    for (const node of [document.documentElement, document.body]) {
      node.classList.add(${JSON.stringify(densityClass)});
      node.style.backgroundColor = '#fff';
    }
    const root = document.querySelector('#storybook-root');
    root.style.boxSizing = 'border-box';
    root.style.width = ${JSON.stringify(`${viewport.width}px`)};
    root.style.padding = '16px';
    const select = document.querySelector('.sapMSlt');
    if (${isStyleOverride}) {
      const style = document.createElement('style');
      style.textContent = ${JSON.stringify(styleOverrideCss)};
      document.head.append(style);
      select.classList.add(...${JSON.stringify(styleOverrideClass)}.split(' '));
    }
    if (!${isField}) select.style.width = ${JSON.stringify(isWrapped ? '224px' : `${controlWidth}px`)};
    if (!${isField}) select.click();
  })()`)
  if (isSelectedHover)
    await hoverSelectedRow(client, '.ui5-vue-select-picker')
  if (isBusy)
    await freezeBusyIndicatorFrame(client)
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  const candidate = isField
    ? await captureField(client, '.sapMSlt')
    : await capturePicker(client, '.ui5-vue-select-picker')

  await evaluate(client, `document.open(); document.write(${JSON.stringify(referenceHtml)}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapSelectSecondaryReady === true'), { timeout: 90_000, description: 'SAPUI5 1.153 Select reference' })
  if (isSelectedHover)
    await hoverSelectedRow(client, '.sapMSltPicker-CTX')
  if (isBusy)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapUiLocalBusyIndicator")'), { description: 'SAPUI5 Select busy indicator' })
  if (isBusy)
    await freezeBusyIndicatorFrame(client)
  await waitFor(() => evaluate(client, `(() => { const family = getComputedStyle(document.body).fontFamily; return family.includes('72') && [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'); })()`), { timeout: 90_000, description: 'SAP Horizon fonts' })
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  const reference = isField
    ? await captureField(client, '.sapMSlt')
    : await capturePicker(client, '.sapMSltPicker-CTX')

  const comparison = comparePixels(reference, candidate)
  const errors = [...comparison.errors]
  const outerKey = isField ? 'control' : 'picker'
  const innerKey = isField ? 'label' : 'row'
  for (const key of ['x', 'y', 'width', 'height']) {
    if (Math.abs(reference[outerKey][key] - candidate[outerKey][key]) > 1)
      errors.push(`${outerKey} ${key} differs: SAP ${reference[outerKey][key]}, Vue ${candidate[outerKey][key]}`)
  }
  for (const key of ['x', 'y', 'width', 'height']) {
    if (Math.abs(reference[innerKey][key] - candidate[innerKey][key]) > 1)
      errors.push(`${innerKey} ${key} differs: SAP ${reference[innerKey][key]}, Vue ${candidate[innerKey][key]}`)
  }
  if (!isRTL && !isField && reference.content && candidate.content) {
    for (const key of ['x', 'y', 'width', 'height']) {
      if (Math.abs(reference.content[key] - candidate.content[key]) > 1)
        errors.push(`popover content ${key} differs: SAP ${reference.content[key]}, Vue ${candidate.content[key]}`)
    }
  }
  if (isField && reference.text !== candidate.text)
    errors.push(`selected text differs: SAP "${reference.text}"; Vue "${candidate.text}"`)
  if (!isWrapped && !isField && !isGrouped) {
    for (const key of ['x', 'y', 'width', 'height']) {
      if (Math.abs(reference.first[key] - candidate.first[key]) > 1 || Math.abs(reference.second[key] - candidate.second[key]) > 1)
        errors.push(`secondary-cell ${key} differs: SAP ${reference.first[key]}/${reference.second[key]}, Vue ${candidate.first[key]}/${candidate.second[key]}`)
    }
  }
  if (!isField && (reference.firstText !== candidate.firstText || reference.secondText !== candidate.secondText))
    errors.push(`item text differs: SAP "${reference.firstText}" / "${reference.secondText}"; Vue "${candidate.firstText}" / "${candidate.secondText}"`)
  for (const key of ['fontFamily', 'fontSize', 'lineHeight', 'padding', 'color', 'background']) {
    if (reference[innerKey][key] !== candidate[innerKey][key])
      errors.push(`${innerKey} ${key} differs: SAP ${reference[innerKey][key]}, Vue ${candidate[innerKey][key]}`)
    if (!isWrapped && !isField && !isGrouped && (reference.first[key] !== candidate.first[key] || reference.second[key] !== candidate.second[key]))
      errors.push(`secondary-cell ${key} differs: SAP ${reference.first[key]}/${reference.second[key]}, Vue ${candidate.first[key]}/${candidate.second[key]}`)
  }
  for (const key of ['borderRadius', 'boxShadow']) {
    if (!isField && reference.picker[key] !== candidate.picker[key])
      errors.push(`picker ${key} differs: SAP ${reference.picker[key]}, Vue ${candidate.picker[key]}`)
  }
  if (isWrapped && reference.rowHeights[0] <= reference.rowHeights[1])
    errors.push(`SAP wrapped item did not grow above the short row: ${reference.rowHeights.join(', ')}`)
  if (isWrapped && candidate.rowHeights[0] <= candidate.rowHeights[1])
    errors.push(`Vue wrapped item did not grow above the short row: ${candidate.rowHeights.join(', ')}`)

  if (errors.length) {
    const diagnostics = join(tmpdir(), `ui5-select-secondary-diff-${Date.now()}`)
    await mkdir(diagnostics, { recursive: true })
    await writeFile(join(diagnostics, 'sap-select-secondary.png'), reference.png)
    await writeFile(join(diagnostics, 'vue-select-secondary.png'), candidate.png)
    if (comparison.diff)
      await writeFile(join(diagnostics, 'diff.png'), comparison.diff)
    const { png: _sapPng, ...sapMetrics } = reference
    const { png: _vuePng, ...vueMetrics } = candidate
    console.error(`SAP metrics: ${JSON.stringify(sapMetrics)}`)
    console.error(`Vue metrics: ${JSON.stringify(vueMetrics)}`)
    throw new Error(`${errors.join('; ')}. Pixel comparison images: ${diagnostics}`)
  }

  const dimensions = reference[outerKey]
  console.log(`PASS SAPUI5 1.153.0 Select ${mode} ${density}: ${dimensions.width}x${dimensions.height}, pixel delta ${(comparison.ratio * 100).toFixed(3)}%.`)
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (process.platform === 'win32') {
    const profileMarker = profileDir.replaceAll('\'', '\'\'')
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${profileMarker}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch(error => console.warn(`Could not close temporary Edge: ${error.message}`))
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }
  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolveClose => edge.once('close', resolveClose)), new Promise(resolveDelay => setTimeout(resolveDelay, 3000))])
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn(`Could not remove temporary Edge profile ${profileDir}: ${error.message}`))
}
