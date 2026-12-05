import { Buffer } from 'node:buffer'
/* eslint unused-imports/no-unused-vars: off */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const keepDebugOutput = process.env.UI5_KEEP_COLUMN_MENU_PIXEL_OUTPUT === '1'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:672px}</style></head>
<body class="sapUiBody sapUiSizeCompact"><main id="reference-page"><div id="reference-table"></div></main>
<script>sap.ui.getCore().attachInit(function(){
const table=new sap.ui.table.Table({width:'672px',visibleRowCount:3,selectionMode:'None',showColumnVisibilityMenu:true,enableColumnReordering:false,columns:[
new sap.ui.table.Column({width:'9rem',label:new sap.m.Label({text:'Product Id'}),template:new sap.m.Text({text:'{ProductId}'})}),
new sap.ui.table.Column({width:'16rem',label:new sap.m.Label({text:'Product'}),template:new sap.m.Text({text:'{Name}'})}),
new sap.ui.table.Column({width:'10rem',label:new sap.m.Label({text:'Category'}),template:new sap.m.Text({text:'{Category}'})})
]});
window.referenceTable=table;
table.setModel(new sap.ui.model.json.JSONModel({rows:[{ProductId:'HT-1000',Name:'Notebook Basic 15',Category:'Notebook'},{ProductId:'HT-1001',Name:'Notebook Basic 17',Category:'Notebook'},{ProductId:'HT-1002',Name:'ITelO Vault',Category:'Storage'}]}));
table.bindRows('/rows');table.placeAt('reference-table');sap.ui.getCore().applyChanges();window.sapColumnMenuPixelReferenceReady=true;
});</script></body></html>`

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-column-menu-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let debuggingPort
let target
const browserErrors = []
const comparisonBackdrop = '#f5f6f7'

function wait(milliseconds) {
  return new Promise(resolveWait => setTimeout(resolveWait, milliseconds))
}

async function waitFor(check, description, timeout = 90_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await check()
    if (result)
      return result
    await wait(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description || exceptionDetails.text)
  return result.value
}

async function navigate(url) {
  await client.Page.navigate({ url })
  await waitFor(async () => evaluate(`location.href === ${JSON.stringify(url)} && document.readyState !== "loading"`), `page load ${url}`)
}

async function setComparisonBackdrop() {
  await evaluate(`(() => {
    for (const element of [document.documentElement, document.body, document.querySelector('#storybook-root, #reference-page')]) {
      if (element) element.style.setProperty('background-color', ${JSON.stringify(comparisonBackdrop)}, 'important');
    }
    // The native reference table is hosted in #reference-page with 16px padding.
    // Give the Storybook story the same viewport inset so the popup shadow is
    // captured away from the browser's left-edge clip.
    const storyRoot = document.querySelector('#storybook-root');
    if (storyRoot) {
      storyRoot.style.boxSizing = 'border-box';
      storyRoot.style.padding = '16px';
    }
  })()`)
}

async function capture(selector, label, requiredText, openerSelector) {
  if (label === 'Vue main menu' && process.env.UI5_COLUMN_MENU_TEST_Z_INDEX)
    await evaluate(`(() => { const menu = document.querySelector('.ui5-grid-table-column-menu'); if (menu) menu.style.zIndex = ${JSON.stringify(process.env.UI5_COLUMN_MENU_TEST_Z_INDEX)}; })()`)
  if (label === 'Vue main menu' && process.env.UI5_COLUMN_MENU_TEST_OVERFLOW)
    await evaluate(`(() => { const menu = document.querySelector('.ui5-grid-table-column-menu'); if (menu) menu.style.overflow = ${JSON.stringify(process.env.UI5_COLUMN_MENU_TEST_OVERFLOW)}; })()`)
  await evaluate('document.fonts ? document.fonts.ready : Promise.resolve()')
  const rect = await evaluate(`(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})].find(candidate => {
      const rect = candidate.getBoundingClientRect(); const style = getComputedStyle(candidate);
      return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden'
        && (!${JSON.stringify(requiredText ?? '')} || candidate.innerText.includes(${JSON.stringify(requiredText ?? '')}));
    });
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const openerElement = ${JSON.stringify(openerSelector ?? '')} ? document.querySelector(${JSON.stringify(openerSelector ?? '')}) : null;
    const openerRect = openerElement?.getBoundingClientRect();
    const openerStyle = openerElement ? getComputedStyle(openerElement) : null;
    const openerRowRect = openerElement?.closest('tr')?.getBoundingClientRect();
    const firstDataRowRect = openerElement?.closest('table')?.querySelector('tbody tr.sapUiTableTr')?.getBoundingClientRect();
    const tableRoot = openerElement?.closest('.sapUiTable');
    const tableGeometry = ['.sapUiTableCnt', '.ui5-grid-table-main', '.ui5-grid-table-row-header', '.ui5-grid-table-scroll', '.ui5-grid-table-layout', '.sapUiTableCtrl', '.sapUiTableCtrlScr', '.sapUiTableCtrlScroll', '.sapUiTableColHdrScr', '.sapUiTableColHdrCnt']
      .map(selector => {
        const node = tableRoot?.querySelector(selector);
        if (!node) return null;
        const nodeRect = node.getBoundingClientRect();
        const nodeStyle = getComputedStyle(node);
        return { selector, x: nodeRect.x, y: nodeRect.y, width: nodeRect.width, height: nodeRect.height, clientWidth: node.clientWidth, scrollWidth: node.scrollWidth,
          boxSizing: nodeStyle.boxSizing, cssWidth: nodeStyle.width, overflowX: nodeStyle.overflowX, overflowY: nodeStyle.overflowY,
          borderLeft: nodeStyle.borderLeftWidth, borderRight: nodeStyle.borderRightWidth, paddingLeft: nodeStyle.paddingLeft, paddingRight: nodeStyle.paddingRight,
          marginInlineEnd: nodeStyle.marginInlineEnd, marginRight: nodeStyle.marginRight };
      }).filter(Boolean);
    const style = getComputedStyle(element);
    const firstItem = element.querySelector('.sapUiMnuItm, [role="menuitem"]');
    const itemStyle = firstItem ? getComputedStyle(firstItem) : null;
    const itemRect = firstItem?.getBoundingClientRect();
    const itemText = firstItem?.querySelector('.sapUiMnuItmTxt, .sapUiMnuItmText');
    const textStyle = itemText ? getComputedStyle(itemText) : null;
    const textRect = itemText?.getBoundingClientRect();
    const itemIcon = firstItem?.querySelector('.sapUiMnuItmVisibilityIcon, .sapUiMnuItmIco .sapUiIcon, .sapUiMnuItmSubmenuArrow');
    const iconStyle = itemIcon ? getComputedStyle(itemIcon) : null;
    const iconRect = itemIcon?.getBoundingClientRect();
    const ancestors = [];
    for (let parent = element.parentElement; parent && ancestors.length < 5; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent);
      const parentRect = parent.getBoundingClientRect();
      ancestors.push({ tag: parent.tagName, id: parent.id, className: typeof parent.className === 'string' ? parent.className : '',
        x: parentRect.x, y: parentRect.y, width: parentRect.width, height: parentRect.height,
        overflow: parentStyle.overflow, position: parentStyle.position, transform: parentStyle.transform,
        shadow: parentStyle.boxShadow, radius: parentStyle.borderRadius });
    }
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, text: element.innerText,
      opener: openerRect ? { x: openerRect.x, y: openerRect.y, width: openerRect.width, height: openerRect.height, bottom: openerRect.bottom,
        style: { height: openerStyle.height, minHeight: openerStyle.minHeight, padding: openerStyle.padding, borderBottomWidth: openerStyle.borderBottomWidth,
          boxSizing: openerStyle.boxSizing, lineHeight: openerStyle.lineHeight, verticalAlign: openerStyle.verticalAlign },
        row: openerRowRect ? { x: openerRowRect.x, y: openerRowRect.y, width: openerRowRect.width, height: openerRowRect.height } : undefined,
        firstDataRow: firstDataRowRect ? { x: firstDataRowRect.x, y: firstDataRowRect.y, width: firstDataRowRect.width, height: firstDataRowRect.height } : undefined,
        tableBorderSpacing: openerElement.closest('table') ? getComputedStyle(openerElement.closest('table')).borderSpacing : undefined,
        tableClass: tableRoot?.className, tableGeometry } : undefined,
      openerOffset: openerRect ? { left: rect.left - openerRect.left, top: rect.top - openerRect.bottom } : undefined,
      ancestors: ${JSON.stringify(keepDebugOutput)} ? ancestors : undefined,
      backgrounds: { menuParent: getComputedStyle(element.parentElement).backgroundColor, body: getComputedStyle(document.body).backgroundColor, html: getComputedStyle(document.documentElement).backgroundColor },
      box: { width: rect.width, height: rect.height, color: style.color, background: style.backgroundColor, border: style.border, radius: style.borderRadius, shadow: style.boxShadow },
      rootState: { tagName: element.tagName, className: typeof element.className === 'string' ? element.className : '', overflow: style.overflow, position: style.position, opacity: style.opacity, filter: style.filter, clipPath: style.clipPath, isolation: style.isolation, zIndex: style.zIndex },
      structure: { listTag: element.querySelector('.sapUiMnuLst')?.tagName, listRole: element.querySelector('.sapUiMnuLst')?.getAttribute('role'), firstItemTag: element.querySelector('.sapUiMnuItm')?.tagName },
      markup: ${JSON.stringify(keepDebugOutput)} ? element.outerHTML.slice(0, 6000) : undefined,
      item: itemRect ? { tagName: firstItem.tagName, width: itemRect.width, height: itemRect.height, font: itemStyle.font, color: itemStyle.color, className: firstItem.className,
        background: itemStyle.backgroundColor,
        borderRadius: itemStyle.borderRadius, backgroundClip: itemStyle.backgroundClip, boxShadow: itemStyle.boxShadow,
        textColor: textStyle?.color, textFont: textStyle?.font, textX: textRect.x - itemRect.x, textY: textRect.y - itemRect.y,
        textWidth: textRect.width, textHeight: textRect.height } : null,
      icon: iconRect ? { x: iconRect.x - itemRect.x, y: iconRect.y - itemRect.y, width: iconRect.width, height: iconRect.height,
        font: iconStyle.font, fontFamily: iconStyle.fontFamily, fontSize: iconStyle.fontSize, lineHeight: iconStyle.lineHeight,
        color: iconStyle.color, content: iconStyle.content } : null };
  })()`)
  if (!rect)
    throw new Error(`Could not find visible ${label} (${selector}).`)
  const clip = {
    x: Math.max(0, Math.floor(rect.x)),
    y: Math.max(0, Math.floor(rect.y)),
    width: Math.ceil(rect.width),
    height: Math.ceil(rect.height),
    scale: 1,
  }
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { png: Buffer.from(screenshot.data, 'base64'), rect, text: rect.text }
}

async function compare(reference, candidate, label) {
  const sap = PNG.sync.read(reference.png)
  const vue = PNG.sync.read(candidate.png)
  const comparableStyles = rect => ({
    box: rect.box,
    zIndex: process.env.UI5_COLUMN_MENU_TEST_Z_INDEX ? undefined : rect.rootState?.zIndex,
    item: rect.item && {
      width: rect.item.width,
      height: rect.item.height,
      font: rect.item.font,
      color: rect.item.color,
      background: rect.item.background,
      textColor: rect.item.textColor,
      textFont: rect.item.textFont,
      textX: rect.item.textX,
      textY: rect.item.textY,
      textWidth: rect.item.textWidth,
      textHeight: rect.item.textHeight,
    },
    icon: label === 'Column visibility submenu' ? rect.icon : undefined,
  })
  if (JSON.stringify(comparableStyles(reference.rect)) !== JSON.stringify(comparableStyles(candidate.rect))) {
    throw new Error(`${label} computed styles differ: SAP ${JSON.stringify(comparableStyles(reference.rect))}; Vue ${JSON.stringify(comparableStyles(candidate.rect))}`)
  }
  if (reference.rect.opener && candidate.rect.opener)
    console.log(`${label} opener metrics: SAP ${JSON.stringify(reference.rect.opener)}; Vue ${JSON.stringify(candidate.rect.opener)}`)
  if (keepDebugOutput)
    console.log(`${label} markup: SAP ${reference.rect.markup}; Vue ${candidate.rect.markup}`)
  if (keepDebugOutput && label === 'Column menu main')
    console.log(`${label} render diagnostics: SAP ${JSON.stringify({ position: { x: reference.rect.x, y: reference.rect.y }, box: reference.rect.box, root: reference.rect.rootState, backgrounds: reference.rect.backgrounds, ancestors: reference.rect.ancestors })}; Vue ${JSON.stringify({ position: { x: candidate.rect.x, y: candidate.rect.y }, box: candidate.rect.box, root: candidate.rect.rootState, backgrounds: candidate.rect.backgrounds, ancestors: candidate.rect.ancestors })}`)
  for (const dimension of ['x', 'y', 'width', 'height']) {
    if (Math.abs(reference.rect[dimension] - candidate.rect[dimension]) > 0.5)
      throw new Error(`${label} ${dimension} differs: SAP ${reference.rect[dimension]}; Vue ${candidate.rect[dimension]}`)
  }
  if (reference.rect.opener && candidate.rect.opener) {
    for (const dimension of ['x', 'y', 'width', 'height', 'bottom']) {
      if (Math.abs(reference.rect.opener[dimension] - candidate.rect.opener[dimension]) > 0.5)
        throw new Error(`${label} opener ${dimension} differs: SAP ${reference.rect.opener[dimension]}; Vue ${candidate.rect.opener[dimension]}`)
    }
    for (const [geometry, referenceRow, candidateRow] of [
      ['opener row', reference.rect.opener.row, candidate.rect.opener.row],
      ['first data row', reference.rect.opener.firstDataRow, candidate.rect.opener.firstDataRow],
    ]) {
      if (!referenceRow || !candidateRow)
        continue
      for (const dimension of ['x', 'y', 'width', 'height']) {
        if (Math.abs(referenceRow[dimension] - candidateRow[dimension]) > 0.5)
          throw new Error(`${label} ${geometry} ${dimension} differs: SAP ${referenceRow[dimension]}; Vue ${candidateRow[dimension]}`)
      }
    }
  }
  if (label === 'Column menu main' || label === 'Column visibility submenu') {
    if (JSON.stringify(reference.rect.structure) !== JSON.stringify(candidate.rect.structure))
      throw new Error(`${label} DOM structure differs: SAP ${JSON.stringify(reference.rect.structure)}; Vue ${JSON.stringify(candidate.rect.structure)}`)
  }
  if (keepDebugOutput) {
    await writeFile(join(tempRoot, `${label}-sap.png`), reference.png)
    await writeFile(join(tempRoot, `${label}-vue.png`), candidate.png)
  }
  console.log(`${label} captures: SAP ${sap.width}x${sap.height} ${JSON.stringify(reference.rect)}; Vue ${vue.width}x${vue.height} ${JSON.stringify(candidate.rect)}`)
  if (sap.width !== vue.width || sap.height !== vue.height)
    throw new Error(`${label} size differs: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}`)
  const diff = new PNG({ width: sap.width, height: sap.height })
  const pixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.25 })
  const difference = pixels / (sap.width * sap.height)
  const differingPixels = []
  for (let index = 0; index < diff.data.length && differingPixels.length < 20; index += 4) {
    if (diff.data[index] === 255 && diff.data[index + 1] === 0 && diff.data[index + 2] === 0) {
      const pixelIndex = index / 4
      differingPixels.push({ x: pixelIndex % sap.width, y: Math.floor(pixelIndex / sap.width), sap: [...sap.data.subarray(index, index + 4)], vue: [...vue.data.subarray(index, index + 4)] })
    }
  }
  console.log(`${label}: SAP ${sap.width}x${sap.height}, ${pixels} differing pixels (${(difference * 100).toFixed(2)}%); SAP text ${JSON.stringify(reference.text)}; Vue text ${JSON.stringify(candidate.text)}; pixels ${JSON.stringify(differingPixels)}`)
  if (keepDebugOutput && pixels)
    await writeFile(join(tempRoot, `${label.replaceAll(/[^a-z0-9]+/gi, '-')}-diff.png`), PNG.sync.write(diff))
  if (difference > 0.0025) {
    const diagnostics = join(tempRoot, `${label.replaceAll(/[^a-z0-9]+/gi, '-')}-diff.png`)
    await writeFile(diagnostics, PNG.sync.write(diff))
    throw new Error(`${label} exceeds 0.25% differing pixels. Diff: ${diagnostics}`)
  }
  return pixels
}

async function removeTempRoot() {
  const tempBase = resolve(tmpdir())
  const resolvedTempRoot = resolve(tempRoot)
  if (!resolvedTempRoot.startsWith(`${tempBase}${sep}`))
    throw new Error(`Refusing to remove pixel-test output outside the OS temporary directory: ${resolvedTempRoot}`)

  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      await rm(resolvedTempRoot, { recursive: true, force: true })
      return
    }
    catch (error) {
      if (attempt === 11 || !['EBUSY', 'EPERM', 'EACCES'].includes(error?.code))
        throw error
      await wait(250)
    }
  }
}

try {
  edge = spawn(edgePath, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDir}`,
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${viewport.width},${viewport.height}`,
    '--force-device-scale-factor=1',
    '--disable-crash-reporter',
    '--disable-breakpad',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })
  debuggingPort = await waitFor(async () => {
    const content = await readFile(join(profileDir, 'DevToolsActivePort'), 'utf8').catch(() => '')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge remote debugging port')
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(page => page.type === 'page'), 'Edge page target')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => browserErrors.push(exceptionDetails.exception?.description || exceptionDetails.text))
  await client.Page.setDeviceMetricsOverride(viewport)

  console.log('Capturing Vue column menu…')
  await navigate(`${storybookUrl}/iframe.html?id=sap-ui-table-table--column-visibility-menu&viewMode=story`)
  await waitFor(async () => evaluate('Boolean(document.querySelector(".sapUiTableHeaderDataCell"))'), 'Vue column visibility table').catch(async (error) => {
    const state = await evaluate(`JSON.stringify({ url: location.href, readyState: document.readyState, title: document.title,
      bodyText: document.body?.innerText?.slice(0, 1000), root: document.querySelector('#storybook-root')?.innerHTML?.slice(0, 2000) })`)
    throw new Error(`${error.message}; browser state ${state}; browser errors ${JSON.stringify(browserErrors)}`)
  })
  await setComparisonBackdrop()
  const vueHeaderCell = await capture('.sapUiTableHeaderDataCell', 'Vue header cell', 'Product Id')
  await evaluate(`(() => {
    const header = document.querySelector('.sapUiTableHeaderDataCell');
    const rect = header.getBoundingClientRect();
    header.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: rect.left, clientY: rect.bottom }));
  })()`)
  await waitFor(async () => evaluate('Boolean(document.querySelector(".ui5-grid-table-column-menu"))'), 'Vue column menu')
  await waitFor(async () => evaluate(`(() => {
    const item = document.querySelector('.ui5-grid-table-column-menu [role="menuitem"]');
    return Boolean(item && document.activeElement === item && item.classList.contains('sapUiMnuItmHov'));
  })()`), 'Vue column menu initial focus')
  await new Promise(resolve => setTimeout(resolve, 250))
  const vueMain = await capture('.ui5-grid-table-column-menu', 'Vue main menu', undefined, '.sapUiTableHeaderDataCell')
  await evaluate(`(() => { const item = [...document.querySelectorAll('.ui5-grid-table-column-menu [role="menuitem"]')].find(node => node.textContent.includes('Columns')); item?.click(); })()`)
  await waitFor(async () => evaluate(`Boolean(document.querySelector('.ui5-grid-table-column-submenu .sapUiMnuLst[aria-label="Columns"]'))`), 'Vue visibility submenu')
  const vueSubmenu = await capture('.ui5-grid-table-column-submenu', 'Vue visibility submenu')

  console.log('Loading SAPUI5 1.153 column menu reference…')
  await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml)});document.close()`)
  await waitFor(async () => evaluate('window.sapColumnMenuPixelReferenceReady === true'), 'SAPUI5 1.153 table', 30_000).catch(async (error) => {
    const state = await evaluate(`({ ready: window.sapColumnMenuPixelReferenceReady, sap: Boolean(window.sap), state: document.readyState, title: document.title, bodyText: document.body?.innerText?.slice(0, 500), scripts: [...document.scripts].map(script => script.src), htmlLength: document.documentElement.outerHTML.length })`)
    throw new Error(`${error.message}; browser state ${JSON.stringify(state)}; browser errors ${JSON.stringify(browserErrors)}`)
  })
  await setComparisonBackdrop()
  await waitFor(async () => evaluate(`(() => {
    const family = getComputedStyle(document.body).fontFamily;
    return family.includes('72') && [...document.fonts].some(font => font.family.replace(/["']/g, '') === '72' && font.status === 'loaded');
  })()`), 'SAPUI5 Horizon font')
  const sapHeaderCell = await capture('.sapUiTableHeaderDataCell', 'SAP header cell', 'Product Id')
  await evaluate(`(() => {
    const header = document.querySelector('.sapUiTableHeaderDataCell');
    header.focus();
    window.referenceTable.getColumns()[0]._openHeaderMenu(header);
  })()`)
  await waitFor(async () => evaluate(`(() => {
    const menu = document.querySelector('.sapUiTableColumnMenu')
    if (!menu) return false
    const rect = menu.getBoundingClientRect()
    const style = getComputedStyle(menu)
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
  })()`), 'SAP ColumnMenu visibility', 20_000).catch(async (error) => {
    const state = await evaluate(`({menus:[...document.querySelectorAll('[role="menu"],.sapUiMnu,.sapUiTableColumnMenu')].map(menu=>({className:menu.className,visible:menu.getBoundingClientRect().width>0,text:menu.innerText?.slice(0,300)})),header:document.querySelector('.sapUiTableHeaderDataCell')?.outerHTML,bodyText:document.body.innerText.slice(-500),errors:${JSON.stringify(browserErrors)}})`)
    throw new Error(`${error.message}; menu state ${JSON.stringify(state)}`)
  })
  await new Promise(resolve => setTimeout(resolve, 250))
  const sapMain = await capture('.sapUiTableColumnMenu', 'SAP main menu', undefined, '.sapUiTableHeaderDataCell')

  await evaluate(`(() => {
    const menuElement = document.querySelector('.sapUiTableColumnMenu');
    const menu = menuElement && sap.ui.getCore().byId(menuElement.id);
    const items = menu?.getItems() ?? [];
    const item = items.find(candidate => candidate.getText() === 'Columns' || candidate.getId().includes('-column-visibilty'));
    if (!item) throw new Error('SAP ColumnMenu has no visibility item: ' + JSON.stringify(items.map(candidate => ({ id: candidate.getId(), text: candidate.getText() }))));
    menu.openSubmenu(item, true);
    return Boolean(item?.getSubmenu()?.isOpen());
  })()`)
  await waitFor(async () => evaluate(`Boolean([...document.querySelectorAll('.sapUiMnu')].find(menu => menu.innerText.includes('Product Id') && menu.innerText.includes('Category')))`).catch(() => false), 'SAP visibility submenu', 20_000).catch(async (error) => {
    const state = await evaluate(`({menus:[...document.querySelectorAll('[role="menu"],.sapUiMnu,.sapUiTableColumnMenu')].map(menu=>({id:menu.id,className:menu.className,visible:menu.getBoundingClientRect().width>0,text:menu.innerText?.slice(0,300)})),items:[...document.querySelectorAll('.sapUiTableColumnMenu .sapUiMnuItm')].map(item=>({text:item.innerText,focused:item===document.activeElement,submenu:!!window.sap?.ui?.getCore()?.byId(item.id)?.getSubmenu()})),bodyText:document.body.innerText.slice(-500),errors:${JSON.stringify(browserErrors)}})`)
    throw new Error(`${error.message}; menu state ${JSON.stringify(state)}`)
  })
  const sapSubmenu = await capture('.sapUiMnu', 'SAP visibility submenu', 'Product Id')

  await compare(sapHeaderCell, vueHeaderCell, 'Table header cell')
  await compare(sapMain, vueMain, 'Column menu main')
  await compare(sapSubmenu, vueSubmenu, 'Column visibility submenu')
  console.log('Column menu geometry, styling, and icons match SAPUI5 within anti-aliasing tolerance.')
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (edge && edge.exitCode == null) {
    edge.kill()
    await new Promise(resolveExit => edge.once('exit', resolveExit))
  }
  if (!keepDebugOutput) {
    await removeTempRoot().catch((error) => {
      console.error('Unable to clean the temporary pixel-test output:', error)
      process.exitCode = 1
    })
  }
}
