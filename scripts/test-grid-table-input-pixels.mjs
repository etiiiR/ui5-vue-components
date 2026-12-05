import { Buffer } from 'node:buffer'
/* eslint unused-imports/no-unused-vars: off */
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const execFileAsync = promisify(execFile)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const maxPixelRatio = 0
const defaultWaitTimeout = Number(process.env.UI5_PIXEL_WAIT_TIMEOUT) > 0
  ? Number(process.env.UI5_PIXEL_WAIT_TIMEOUT)
  : 30_000

const productRows = JSON.parse(await readFile(join(repoRoot, 'src/data/products.json'), 'utf8'))
const products = productRows.map((product, index) => ({
  ...product,
  DeliveryDate: Date.now() - (index % 10) * 4 * 24 * 60 * 60 * 1000,
  Heavy: product.WeightMeasure > 1000 ? 'true' : 'false',
  Available: product.Status === 'Available',
  AdditionalCategory: '',
}))
const suppliers = [...new Set(products.map(product => product.SupplierName))].map(Name => ({ Name }))
const categories = [...new Set(products.map(product => product.Category))].map(Name => ({ Name }))

function referenceHtml(density, showOverlay = false, direction = 'ltr') {
  const densityClass = ` sapUiSize${density[0].toUpperCase()}${density.slice(1)}`
  const rtlClass = direction === 'rtl' ? ' sapUiRtl' : ''
  const directionAttribute = direction === 'rtl' ? ' dir="rtl"' : ''
  const rtlBootstrapAttribute = direction === 'rtl' ? ' data-sap-ui-rtl="true"' : ''
  return `<!doctype html>
    <html lang="en"${directionAttribute}>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 Basic table input pixel reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table,sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge"${rtlBootstrapAttribute} data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:724px;height:420px}</style>
      </head>
      <body class="sapUiBody${densityClass}${rtlClass}"${directionAttribute}>
        <main id="reference-page"><div id="reference-table"></div></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            sap.ui.require(['sap/m/plugins/ColumnAIAction'], function (ColumnAIAction) {
              const table = new sap.ui.table.Table({
                width: '724px',
                height: '420px',
                visibleRowCount: 10,
                selectionMode: 'MultiToggle',
                enableColumnReordering: false,
                extension: [new sap.m.OverflowToolbar({
                  style: 'Clear',
                  content: [new sap.m.Title({ text: 'Products' })]
                })],
                columns: [
                  new sap.ui.table.Column({ width: '11rem', label: new sap.m.Label({ text: 'Product Name' }), template: new sap.m.Text({ text: '{Name}', wrapping: false }), dependents: [new ColumnAIAction()] }),
                  new sap.ui.table.Column({ width: '11rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Input({ value: '{ProductId}' }) }),
                  new sap.ui.table.Column({ width: '6rem', hAlign: 'End', label: new sap.m.Label({ text: 'Quantity' }), template: new sap.m.Label({ text: '{Quantity}' }) }),
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Status' }), template: new sap.m.ObjectStatus({ text: '{Status}', state: { path: 'Available', formatter: value => value ? 'Success' : 'Error' } }) }),
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Price' }), template: new sap.ui.unified.Currency({ value: '{Price}', currency: '{CurrencyCode}' }) }),
                  new sap.ui.table.Column({ width: '12rem', label: new sap.m.Label({ text: 'Supplier' }), template: new sap.m.ComboBox({ value: '{SupplierName}', items: { path: '/Suppliers', template: new sap.ui.core.Item({ text: '{Name}' }), templateShareable: false } }) }),
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Image' }), template: new sap.m.Link({ text: 'Show Image', href: '{ProductPicUrl}', target: '_blank' }) }),
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Details' }), template: new sap.m.Button({ text: 'Show Details' }) }),
                  new sap.ui.table.Column({ width: '7rem', label: new sap.m.Label({ text: 'Heavy Weight' }), template: new sap.m.CheckBox({ selected: { path: 'Heavy', type: new sap.ui.model.type.String() } }) }),
                  new sap.ui.table.Column({ width: '12rem', label: new sap.m.Label({ text: 'Main Category' }), template: new sap.m.Select({ selectedKey: '{Category}', items: { path: '/Categories', template: new sap.ui.core.Item({ text: '{Name}', key: '{Name}' }), templateShareable: false } }) }),
                  new sap.ui.table.Column({ width: '12rem', label: new sap.m.Label({ text: 'Additional Categories' }), template: new sap.m.MultiInput({ value: '{AdditionalCategory}', showValueHelp: false }) }),
                  new sap.ui.table.Column({ width: '6rem', hAlign: 'Center', label: new sap.m.Label({ text: 'Status' }), template: new sap.ui.core.Icon({ src: { path: 'Available', formatter: value => value ? 'sap-icon://accept' : 'sap-icon://decline' } }) }),
                  new sap.ui.table.Column({ width: '11rem', hAlign: 'Center', label: new sap.m.Label({ text: 'Delivery Date' }), template: new sap.m.DatePicker({ value: { path: 'DeliveryDate', type: new sap.ui.model.type.Date({ source: { pattern: 'timestamp' } }) } }) })
                ]
              });
              table.setModel(new sap.ui.model.json.JSONModel({ ProductCollection: ${JSON.stringify(products)}, Suppliers: ${JSON.stringify(suppliers)}, Categories: ${JSON.stringify(categories)} }));
              table.bindRows('/ProductCollection');
              table.setShowOverlay(${showOverlay});
              table.placeAt('reference-table');
              sap.ui.getCore().applyChanges();
              window.sapGridTableInputPixelReference = table;
              window.sapGridTableInputPixelReferenceReady = true;
            });
          });
        </script>
      </body>
    </html>`
}

function interactiveRowModeReferenceHtml() {
  const rows = Array.from({ length: 40 }, (_, index) => ({
    ProductId: `HT-${1000 + index}`,
    Name: `Product row ${index + 1}`,
    Quantity: index + 10,
    Supplier: ['Very Best Screens', 'Technocom', 'Smartcards'][index % 3],
  }))
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 Interactive row mode pixel reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:724px;height:456px}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="reference-page"><div id="reference-table"></div></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            sap.ui.require(['sap/ui/table/rowmodes/Interactive'], function (InteractiveRowMode) {
              const table = new sap.ui.table.Table({
                width: '724px',
                selectionMode: 'None',
                columns: [
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}', wrapping: false }) }),
                  new sap.ui.table.Column({ width: '14rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}', wrapping: false }) }),
                  new sap.ui.table.Column({ width: '7rem', label: new sap.m.Label({ text: 'Quantity' }), template: new sap.m.Text({ text: '{Quantity}', wrapping: false }) }),
                  new sap.ui.table.Column({ width: '13rem', label: new sap.m.Label({ text: 'Supplier' }), template: new sap.m.Text({ text: '{Supplier}', wrapping: false }) })
                ]
              });
              table.setTitle('Interactive row mode');
              table.setRowMode(new InteractiveRowMode({ rowCount: 10, minRowCount: 5, maxRowCount: 24 }));
              table.setModel(new sap.ui.model.json.JSONModel({ rows: ${JSON.stringify(rows)} }));
              table.bindRows('/rows');
              table.placeAt('reference-table');
              sap.ui.getCore().applyChanges();
              window.sapGridTableInteractivePixelReference = table;
              window.sapGridTableInteractivePixelReferenceReady = true;
            });
          });
        </script>
      </body>
    </html>`
}

function fixedRowModeReferenceHtml() {
  const rows = Array.from({ length: 12 }, (_, index) => ({
    ProductId: `HT-${1000 + index}`,
    Name: `Product row ${index + 1}`,
  }))
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 Fixed row mode pixel reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:724px;height:456px}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="reference-page"><div id="reference-table"></div></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            sap.ui.require(['sap/ui/table/rowmodes/Fixed'], function (FixedRowMode) {
              const table = new sap.ui.table.Table({
                width: '724px',
                selectionMode: 'None',
                columns: [
                  new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}', wrapping: false }) }),
                  new sap.ui.table.Column({ width: '16rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}', wrapping: false }) })
                ]
              });
              table.setRowMode(new FixedRowMode({ rowCount: 5, fixedTopRowCount: 1, fixedBottomRowCount: 1 }));
              table.setModel(new sap.ui.model.json.JSONModel({ rows: ${JSON.stringify(rows)} }));
              table.bindRows('/rows');
              table.placeAt('reference-table');
              sap.ui.getCore().applyChanges();
              window.sapGridTableFixedPixelReference = table;
              window.sapGridTableFixedPixelReferenceReady = true;
            });
          });
        </script>
      </body>
    </html>`
}

function rowHighlightReferenceHtml(selectionMode = 'MultiToggle', includeNavigationIndicator = false) {
  const rows = [
    { ProductId: 'HT-1000', Name: 'Successful product', Highlight: 'Success' },
    { ProductId: 'HT-1001', Name: 'Product with an error', Highlight: 'Error' },
    { ProductId: 'HT-1002', Name: 'Product with a warning', Highlight: 'Warning' },
    { ProductId: 'HT-1003', Name: 'Informational product', Highlight: 'Information' },
  ].map((row, index) => includeNavigationIndicator ? { ...row, Navigated: index === 1 } : row)
  const rowSettings = includeNavigationIndicator
    ? `highlight: '{Highlight}', navigated: '{Navigated}'`
    : `highlight: '{Highlight}'`
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 row highlight pixel reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#reference-page{box-sizing:border-box;width:756px;height:488px;padding:16px;background:#f5f6f7}#reference-table{width:724px;height:420px}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="reference-page"><div id="reference-table"></div></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const table = new sap.ui.table.Table({
              width: '724px',
              height: '420px',
              visibleRowCount: 4,
              selectionMode: '${selectionMode}',
              enableColumnReordering: false,
              rowSettingsTemplate: new sap.ui.table.RowSettings({ ${rowSettings} }),
              columns: [
                new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}', wrapping: false }) }),
                new sap.ui.table.Column({ width: '16rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}', wrapping: false }) })
              ]
            });
            table.setModel(new sap.ui.model.json.JSONModel({ rows: ${JSON.stringify(rows)} }));
            table.bindRows('/rows');
            table.placeAt('reference-table');
            sap.ui.getCore().applyChanges();
            window.sapGridTableRowHighlightPixelReference = table;
            window.sapGridTableRowHighlightPixelReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function delay(milliseconds) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, milliseconds))
}

async function waitFor(check, { timeout = defaultWaitTimeout, description = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  let lastError
  while (Date.now() < deadline) {
    try {
      const result = await check()
      if (result)
        return result
    }
    catch (error) {
      lastError = error
    }
    await delay(200)
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`)
}

function evaluate(client, expression) {
  return client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
    .then((result) => {
      if (result.exceptionDetails)
        throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Browser evaluation failed')
      return result.result.value
    })
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), {
    description: `page load: ${url}`,
  })
}

async function waitForFonts(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
}

async function waitForSapUi5Theme(client, description) {
  await waitFor(() => evaluate(client, `(() => {
    const table = document.querySelector('.sapUiTable')
    return Boolean(table && getComputedStyle(document.body).fontFamily.includes('72') && getComputedStyle(table).position === 'relative')
  })()`), { timeout: 90_000, description: `SAPUI5 Horizon theme: ${description}` })
}

async function waitForPaint(client) {
  await client.Page.bringToFront()
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
}

async function captureElement(client, selector, visibleInViewport = false) {
  const details = await evaluate(client, `(() => {
    const candidates = [...document.querySelectorAll(${JSON.stringify(selector)})];
    const element = ${visibleInViewport
      ? 'candidates.find(candidate => { const rect = candidate.getBoundingClientRect(); return rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth; })'
      : 'candidates[0]'};
    if (!element) throw new Error('Missing visual target: ' + ${JSON.stringify(selector)});
    const rect = element.getBoundingClientRect();
    const ancestors = [];
    for (let node = element; node && ancestors.length < 20; node = node.parentElement) {
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      ancestors.push({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', y: box.y, height: box.height, cssHeight: style.height, overflow: style.overflow, display: style.display, visibility: style.visibility, opacity: style.opacity, contentVisibility: style.contentVisibility, pointerEvents: style.pointerEvents, position: style.position, zIndex: style.zIndex, clipPath: style.clipPath, color: style.color, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, letterSpacing: style.letterSpacing, lineHeight: style.lineHeight, transform: style.transform });
    }
    const hitStack = document.elementsFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2).map(node => ({ tag: node.tagName, id: node.id, className: typeof node.className === 'string' ? node.className : '' }));
    return { bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, viewport: { width: innerWidth, height: innerHeight, documentHeight: document.documentElement.clientHeight, documentScrollHeight: document.documentElement.scrollHeight, bodyWidth: document.body.getBoundingClientRect().width, bodyHeight: document.body.clientHeight, storybookRootWidth: document.querySelector('#storybook-root')?.getBoundingClientRect().width ?? null, bodyScrollHeight: document.body.scrollHeight, scrollY, hitStack }, ancestors };
  })()`)
  const { bounds } = details
  if (!bounds.width || !bounds.height)
    throw new Error(`Visual target has no size: ${selector}`)

  const padding = 2
  const clip = {
    x: Math.max(0, Math.floor(bounds.x - padding)),
    y: Math.max(0, Math.floor(bounds.y - padding)),
    width: Math.ceil(bounds.width + padding * 2),
    height: Math.ceil(bounds.height + padding * 2),
    scale: 1,
  }
  await waitForPaint(client)
  const result = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip,
  })
  const png = Buffer.from(result.data, 'base64')
  const image = PNG.sync.read(png)
  if (image.width !== clip.width || image.height !== clip.height)
    throw new Error(`Visual target screenshot has unexpected size: ${image.width}x${image.height}, expected ${clip.width}x${clip.height}`)
  return { bounds, viewport: details.viewport, ancestors: details.ancestors, png }
}

async function captureTableViewport(client) {
  const bounds = { x: 16, y: 16, width: 724, height: 456, scale: 1 }
  const metrics = await evaluate(client, `(() => {
    const root = document.querySelector('#basic-products-table') || document.querySelector('.sapUiTable');
    const measure = element => { const rect = element.getBoundingClientRect(), inner = element.querySelector('.sapUiTableCellInner'), child = inner?.firstElementChild, childRect = child?.getBoundingClientRect(), innerStyle = inner && getComputedStyle(inner), childStyle = child && getComputedStyle(child), textLeaves = [...element.querySelectorAll('*')].filter(node => [...node.childNodes].some(childNode => childNode.nodeType === Node.TEXT_NODE && childNode.textContent.trim()) && node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0).slice(0, 3).map(node => { const textRect = node.getBoundingClientRect(), style = getComputedStyle(node); return { tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', text: node.childNodes.length === 1 ? node.textContent.trim().slice(0, 24) : '', x: Math.round(textRect.x * 10) / 10, y: Math.round(textRect.y * 10) / 10, width: Math.round(textRect.width * 10) / 10, height: Math.round(textRect.height * 10) / 10, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, lineHeight: style.lineHeight, color: style.color, direction: style.direction, textAlign: style.textAlign, unicodeBidi: style.unicodeBidi, letterSpacing: style.letterSpacing, fontKerning: style.fontKerning, textRendering: style.textRendering }; }); return { text: element.innerText.trim().slice(0, 24), x: Math.round(rect.x * 10) / 10, y: Math.round(rect.y * 10) / 10, width: rect.width, height: rect.height, align: innerStyle?.justifyContent, childX: childRect && Math.round(childRect.x * 10) / 10, childY: childRect && Math.round(childRect.y * 10) / 10, typography: childStyle && { fontFamily: childStyle.fontFamily, fontSize: childStyle.fontSize, fontWeight: childStyle.fontWeight, lineHeight: childStyle.lineHeight, display: childStyle.display, verticalAlign: childStyle.verticalAlign, padding: childStyle.padding, margin: childStyle.margin, direction: childStyle.direction, textAlign: childStyle.textAlign, unicodeBidi: childStyle.unicodeBidi, letterSpacing: childStyle.letterSpacing, fontKerning: childStyle.fontKerning, textRendering: childStyle.textRendering }, textLeaves }; };
    const firstCell = root.querySelector('.sapUiTableDataCell');
    const row = firstCell?.closest('tr');
    const selector = root.querySelector('.sapUiTableRowSelectionCell:not([aria-hidden="true"])');
    const selectorRect = selector?.getBoundingClientRect();
    const selectorStyle = selector && getComputedStyle(selector, '::after');
    const busyIndicator = root.querySelector('.ui5-grid-table-busy, .sapUiLocalBusyIndicator');
    const busyRect = busyIndicator?.getBoundingClientRect();
    const busyStyle = busyIndicator && getComputedStyle(busyIndicator);
    const busyAnimation = busyIndicator?.querySelector('.sapUiLocalBusyIndicatorAnimation');
    const busyAnimationRect = busyAnimation?.getBoundingClientRect();
    const busyAnimationStyle = busyAnimation && getComputedStyle(busyAnimation);
    const busyDots = [...(busyAnimation?.children ?? [])];
    const busyDotStyle = busyDots[0] && getComputedStyle(busyDots[0]);
    const bottomHitStack = document.elementsFromPoint(innerWidth / 2, innerHeight - 28).map(node => ({ tag: node.tagName, id: node.id, className: typeof node.className === 'string' ? node.className : '' }));
    const layout = ['.sapUiTableOuterBefore', '.sapUiTableHiddenSizeDetector', '.sapUiTableBefore', '.sapUiTableHdr', '.sapUiTableCnt', '.sapUiTableCCnt', '.sapUiTableVSb', '.sapUiTableVSbContainer', '.sapUiTableCtrlScr', '.sapUiTableCtrlCnt', '.ui5-grid-table-scroll', '.ui5-grid-table-row-header', '.ui5-grid-table-layout', '.sapUiTableCtrl', '.sapUiTableColHdrTr', '.sapUiTableFtr', '.sapUiTableHeightResizer', '.sapUiTableOuterAfter'].map(selector => {
      const element = root.querySelector(selector);
      if (!element) return { selector, missing: true };
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const parentRect = element.parentElement?.getBoundingClientRect();
      return { selector, x: rect.x, y: rect.y, width: rect.width, height: rect.height, parentX: parentRect?.x, parentWidth: parentRect?.width, clientWidth: element.clientWidth, clientHeight: element.clientHeight, scrollWidth: element.scrollWidth, scrollHeight: element.scrollHeight, display: style.display, position: style.position, left: style.left, right: style.right, boxSizing: style.boxSizing, overflowX: style.overflowX, overflowY: style.overflowY, marginLeft: style.marginLeft, marginRight: style.marginRight, borderTopWidth: style.borderTopWidth, borderTopStyle: style.borderTopStyle, borderTopColor: style.borderTopColor, borderBottomWidth: style.borderBottomWidth, borderBottomStyle: style.borderBottomStyle, borderBottomColor: style.borderBottomColor, borderRightWidth: style.borderRightWidth, borderRightStyle: style.borderRightStyle, borderRightColor: style.borderRightColor };
    });
    const pageLayout = ['html', 'body', '#storybook-root', '.ui5-table-basic-page', '#basic-products-table'].map(selector => {
      const element = document.querySelector(selector);
      if (!element) return { selector, missing: true };
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { selector, className: typeof element.className === 'string' ? element.className : '', dir: element.getAttribute('dir'), x: rect.x, y: rect.y, width: rect.width, height: rect.height, paddingLeft: style.paddingLeft, paddingRight: style.paddingRight, marginLeft: style.marginLeft, marginRight: style.marginRight, direction: style.direction, boxSizing: style.boxSizing };
    });
    const busy = busyRect ? { x: busyRect.x, y: busyRect.y, width: busyRect.width, height: busyRect.height, backgroundColor: busyStyle.backgroundColor, opacity: busyStyle.opacity, position: busyStyle.position, zIndex: busyStyle.zIndex, inset: busyStyle.inset, display: busyStyle.display, visibility: busyStyle.visibility, pointerEvents: busyStyle.pointerEvents, classes: busyIndicator.className } : null;
    const busyAnimationMetrics = busyAnimationRect ? { x: busyAnimationRect.x, y: busyAnimationRect.y, width: busyAnimationRect.width, height: busyAnimationRect.height, position: busyAnimationStyle.position, dotCount: busyDots.length, dotWidth: busyDotStyle?.width, dotHeight: busyDotStyle?.height, dotBorderRadius: busyDotStyle?.borderRadius } : null;
    const horizontalScroll = root.querySelector('.sapUiTableHSb');
    const horizontalScrollStyle = horizontalScroll && getComputedStyle(horizontalScroll);
    const horizontalScrollbarStyle = horizontalScroll && getComputedStyle(horizontalScroll, '::-webkit-scrollbar');
    const horizontalThumbStyle = horizontalScroll && getComputedStyle(horizontalScroll, '::-webkit-scrollbar-thumb');
    const horizontalScrollAfterStyle = horizontalScroll && getComputedStyle(horizontalScroll, '::after');
    const horizontalScrollRect = horizontalScroll?.getBoundingClientRect();
    const horizontalScrollMetrics = horizontalScrollRect ? { x: horizontalScrollRect.x, y: horizontalScrollRect.y, width: horizontalScrollRect.width, height: horizontalScrollRect.height, clientWidth: horizontalScroll.clientWidth, clientHeight: horizontalScroll.clientHeight, scrollWidth: horizontalScroll.scrollWidth, scrollHeight: horizontalScroll.scrollHeight, scrollLeft: horizontalScroll.scrollLeft, direction: horizontalScrollStyle.direction, overflowX: horizontalScrollStyle.overflowX, scrollbarHeight: horizontalScrollbarStyle.height, scrollbarWidth: horizontalScrollbarStyle.width, scrollbarTrackColor: horizontalScrollbarStyle.backgroundColor, thumbColor: horizontalThumbStyle.backgroundColor, thumbBorder: horizontalThumbStyle.border, thumbBorderRadius: horizontalThumbStyle.borderRadius, afterContent: horizontalScrollAfterStyle.content, afterPosition: horizontalScrollAfterStyle.position, afterBottom: horizontalScrollAfterStyle.bottom, afterHeight: horizontalScrollAfterStyle.height, afterBackground: horizontalScrollAfterStyle.backgroundColor, afterZIndex: horizontalScrollAfterStyle.zIndex } : null;
    const verticalScroll = root.querySelector('.sapUiTableVSb');
    const verticalScrollbarMetrics = verticalScroll ? Object.fromEntries(['', '::-webkit-scrollbar', '::-webkit-scrollbar-button:vertical:start', '::-webkit-scrollbar-button:vertical:end', '::-webkit-scrollbar-track:vertical', '::-webkit-scrollbar-thumb:vertical'].map(pseudo => {
      const style = getComputedStyle(verticalScroll, pseudo || null);
      return [pseudo || 'element', { width: style.width, height: style.height, display: style.display, background: style.backgroundColor, border: style.border, borderLeft: style.borderLeft, borderRight: style.borderRight, margin: style.margin, padding: style.padding, appearance: style.webkitAppearance }];
    })) : null;
    const table = root.querySelector('.sapUiTableCtrl');
    const tableColumns = [...(table?.querySelectorAll('colgroup > col') ?? [])].map(column => {
      const rect = column.getBoundingClientRect();
      return { x: rect.x, width: rect.width, cssWidth: getComputedStyle(column).width };
    });
    const tableStyle = table && getComputedStyle(table);
    layout.push({ selector: '.sapUiTableCtrl columns', tableWidth: table?.getBoundingClientRect().width, tableScrollWidth: table?.scrollWidth, borderLeft: tableStyle?.borderLeft, borderRight: tableStyle?.borderRight, paddingLeft: tableStyle?.paddingLeft, paddingRight: tableStyle?.paddingRight, borderSpacing: tableStyle?.borderSpacing, columns: tableColumns });
    const scrollBefore = horizontalScroll && getComputedStyle(horizontalScroll, '::before');
    layout.push({ selector: '.sapUiTableHSb::before', content: scrollBefore?.content, position: scrollBefore?.position, top: scrollBefore?.top, insetInlineStart: scrollBefore?.insetInlineStart, insetInlineEnd: scrollBefore?.insetInlineEnd, height: scrollBefore?.height, backgroundColor: scrollBefore?.backgroundColor, zIndex: scrollBefore?.zIndex });
    const selectorCellStyle = selector && getComputedStyle(selector);
    const selectorHitStack = selectorRect ? document.elementsFromPoint(selectorRect.x + selectorRect.width / 2, selectorRect.y + selectorRect.height / 2).map(node => ({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', id: node.id })) : [];
    const titleArea = [...document.querySelectorAll('.sapUiTableHdr')].map(element => { const rect = element.getBoundingClientRect(), style = getComputedStyle(element), title = element.querySelector('.sapMTitle'), titleRect = title?.getBoundingClientRect(), titleStyle = title && getComputedStyle(title); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, cssHeight: style.height, minHeight: style.minHeight, padding: style.padding, display: style.display, title: title ? { x: titleRect.x, y: titleRect.y, width: titleRect.width, height: titleRect.height, margin: titleStyle.margin, padding: titleStyle.padding, display: titleStyle.display, lineHeight: titleStyle.lineHeight } : null }; });
    const titleNodes = [...document.querySelectorAll('*')].filter(element => element.children.length === 0 && element.textContent.trim() === 'Products').map(element => { const rect = element.getBoundingClientRect(), style = getComputedStyle(element), ancestors = []; for (let node = element; node && ancestors.length < 5; node = node.parentElement) { const box = node.getBoundingClientRect(), nodeStyle = getComputedStyle(node); ancestors.push({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', x: box.x, y: box.y, width: box.width, height: box.height, minHeight: nodeStyle.minHeight, margin: nodeStyle.margin, padding: nodeStyle.padding, display: nodeStyle.display }); } return { tag: element.tagName, className: typeof element.className === 'string' ? element.className : '', x: rect.x, y: rect.y, width: rect.width, height: rect.height, display: style.display, visibility: style.visibility, opacity: style.opacity, position: style.position, ancestors }; });
    const tableRoots = [...document.querySelectorAll('.sapUiTable')].map(element => { const rect = element.getBoundingClientRect(); return { id: element.id, x: rect.x, y: rect.y, width: rect.width, height: rect.height, scrollTop: element.scrollTop, text: element.innerText.slice(0, 60) }; });
    const viewportState = { innerWidth, innerHeight, clientWidth: document.documentElement.clientWidth, clientHeight: document.documentElement.clientHeight, scrollY, documentHeight: document.documentElement.scrollHeight, bodyHeight: document.body.scrollHeight };
    return { pageLayout, layout, horizontalScroll: horizontalScrollMetrics, verticalScrollbar: verticalScrollbarMetrics, busy, busyAnimation: busyAnimationMetrics, headers: [...root.querySelectorAll('.sapUiTableHeaderDataCell')].slice(0, 5).map(measure), firstRow: row ? [...row.querySelectorAll('.sapUiTableDataCell')].slice(0, 5).map(measure) : [], professionalCells: [...root.querySelectorAll('.sapUiTableDataCell')].filter(cell => cell.innerText.includes('Professional')).map(measure), titleArea, titleNodes, tableRoots, viewportState, selector: selectorRect ? { classes: selector.className, rowClasses: selector.closest('tr')?.className, selectorParentClasses: selector.parentElement?.className, rootClasses: root.className, x: selectorRect.x, y: selectorRect.y, width: selectorRect.width, height: selectorRect.height, cellBorderLeft: selectorCellStyle.borderLeft, cellBorderRight: selectorCellStyle.borderRight, cellBoxSizing: selectorCellStyle.boxSizing, cellPosition: selectorCellStyle.position, pseudoContent: selectorStyle.content, pseudoWidth: selectorStyle.width, pseudoHeight: selectorStyle.height, pseudoBorder: selectorStyle.borderWidth, pseudoBorderStyle: selectorStyle.borderStyle, pseudoBorderColor: selectorStyle.borderColor, pseudoBackground: selectorStyle.backgroundColor, pseudoColor: selectorStyle.color, pseudoRadius: selectorStyle.borderRadius, pseudoMargin: selectorStyle.margin, pseudoPadding: selectorStyle.padding, pseudoBoxSizing: selectorStyle.boxSizing, pseudoPosition: selectorStyle.position, pseudoLeft: selectorStyle.left, pseudoRight: selectorStyle.right, pseudoDisplay: selectorStyle.display, pseudoOpacity: selectorStyle.opacity, pseudoTransform: selectorStyle.transform, pseudoOutline: selectorStyle.outline, pseudoOutlineOffset: selectorStyle.outlineOffset, pseudoBoxShadow: selectorStyle.boxShadow, pseudoZIndex: selectorStyle.zIndex } : null, selectorHitStack, bottomHitStack };
  })()`)
  const { root } = await client.DOM.getDocument({ depth: 1 })
  const currencyValue = await client.DOM.querySelector({ nodeId: root.nodeId, selector: '.sapUiUfdCurrencyValue' })
  metrics.currencyPlatformFonts = currencyValue.nodeId
    ? (await client.CSS.getPlatformFontsForNode({ nodeId: currencyValue.nodeId })).fonts
    : []
  metrics.cellDetails = await evaluate(client, `(() => [...(document.querySelector('#basic-products-table') || document.querySelector('.sapUiTable')).querySelectorAll('.sapUiTableDataCell')].slice(0, 5).map(cell => { const rect = cell.getBoundingClientRect(), cellStyle = getComputedStyle(cell), inner = cell.querySelector('.sapUiTableCellInner'), innerRect = inner?.getBoundingClientRect(), innerStyle = inner && getComputedStyle(inner); return { x: rect.x, width: rect.width, borderLeft: cellStyle.borderLeftWidth, borderRight: cellStyle.borderRightWidth, innerX: innerRect?.x, innerWidth: innerRect?.width, paddingLeft: innerStyle?.paddingLeft, paddingRight: innerStyle?.paddingRight, boxSizing: innerStyle?.boxSizing, direction: innerStyle?.direction }; }))()`)
  metrics.dummyCells = await evaluate(client, `(() => [...(document.querySelector('#basic-products-table') || document.querySelector('.sapUiTable')).querySelectorAll('.sapUiTableCellDummy')].map(cell => { const r=cell.getBoundingClientRect(),s=getComputedStyle(cell),a=getComputedStyle(cell,'::after'); return { tag:cell.tagName,className:cell.className,rowClassName:cell.parentElement?.className,x:r.x,y:r.y,width:r.width,height:r.height,borderLeft:s.borderLeft,borderRight:s.borderRight,borderBottom:s.borderBottom,position:s.position,afterContent:a.content,afterPosition:a.position,afterInsetInlineStart:a.insetInlineStart,afterBottom:a.bottom,afterWidth:a.width,afterHeight:a.height,afterBackground:a.backgroundColor }; }))()`)
  metrics.dummyEdgeHitStack = await evaluate(client, `(() => { const table=document.querySelector('#basic-products-table')||document.querySelector('.sapUiTable'),cell=table?.querySelector('tbody tr.sapUiTableLastRow > .sapUiTableCellDummy'); if(!cell)return null;const r=cell.getBoundingClientRect(),x=r.x+.5,y=r.bottom-1;return {point:{x,y},stack:document.elementsFromPoint(x,y).map(node=>{const s=getComputedStyle(node),box=node.getBoundingClientRect();return {tag:node.tagName,className:typeof node.className==='string'?node.className:'',id:node.id,x:box.x,y:box.y,width:box.width,height:box.height,background:s.backgroundColor,borderLeft:s.borderLeft,position:s.position,zIndex:s.zIndex}})};})()`)
  metrics.currencyStyles = await evaluate(client, `(() => [...(document.querySelector('#basic-products-table') || document.querySelector('.sapUiTable')).querySelectorAll('.sapUiUfdCurrencyValue')].slice(0, 1).map(node => { const s=getComputedStyle(node),r=node.getBoundingClientRect(),parents=[]; for(let p=node.parentElement;p&&parents.length<3;p=p.parentElement){const ps=getComputedStyle(p),pr=p.getBoundingClientRect();parents.push({tag:p.tagName,className:p.className,x:pr.x,y:pr.y,width:pr.width,height:pr.height,display:ps.display,lineHeight:ps.lineHeight,verticalAlign:ps.verticalAlign,transform:ps.transform,fontFamily:ps.fontFamily,fontSize:ps.fontSize,webkitLocale:ps.getPropertyValue('-webkit-locale')})} return { text:node.textContent,className:node.className,x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,verticalAlign:s.verticalAlign,transform:s.transform,fontSmoothing:s.getPropertyValue('-webkit-font-smoothing'),forcedColorAdjust:s.getPropertyValue('forced-color-adjust'),lang:node.lang,inheritedLang:node.closest('[lang]')?.lang,webkitLocale:s.getPropertyValue('-webkit-locale'),navigatorLanguage:navigator.language,fonts:[...document.fonts].filter(f=>f.status==='loaded'&&/72/i.test(f.family)).map(f=>({family:f.family,weight:f.weight,status:f.status})),parents }; }))()`)
  await waitForPaint(client)
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false, clip: bounds })
  const png = Buffer.from(result.data, 'base64')
  const image = PNG.sync.read(png)
  if (image.width !== bounds.width || image.height !== bounds.height)
    throw new Error(`Table screenshot has unexpected size: ${image.width}x${image.height}, expected ${bounds.width}x${bounds.height}`)
  return { bounds, ancestors: [], metrics, png }
}

function comparePixels(reference, candidate, ignoreRegions = []) {
  const refPng = PNG.sync.read(reference.png)
  const candidatePng = PNG.sync.read(candidate.png)
  if (refPng.width !== candidatePng.width || refPng.height !== candidatePng.height) {
    return {
      errors: [`capture sizes differ: SAP ${refPng.width}x${refPng.height}, Vue ${candidatePng.width}x${candidatePng.height}`],
      diff: null,
      diffPixels: null,
      pixelRatio: null,
    }
  }

  const diff = new PNG({ width: refPng.width, height: refPng.height })
  const candidateData = Buffer.from(candidatePng.data)
  for (const region of ignoreRegions) {
    for (let y = Math.max(0, Math.floor(region.y)); y < Math.min(refPng.height, Math.ceil(region.y + region.height)); y++) {
      for (let x = Math.max(0, Math.floor(region.x)); x < Math.min(refPng.width, Math.ceil(region.x + region.width)); x++) {
        const index = (y * refPng.width + x) * 4
        candidateData.set(refPng.data.subarray(index, index + 4), index)
      }
    }
  }
  const diffPixels = pixelmatch(refPng.data, candidateData, diff.data, refPng.width, refPng.height, { threshold: 0.1 })
  const pixelRatio = diffPixels / (refPng.width * refPng.height)
  const errors = pixelRatio > maxPixelRatio
    ? [`pixel difference ${(pixelRatio * 100).toFixed(2)}% exceeds ${(maxPixelRatio * 100).toFixed(2)}% (${diffPixels} pixels)`]
    : []
  return { errors, diff: PNG.sync.write(diff), diffPixels, pixelRatio }
}

const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-grid-table-input-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort
const runtimeErrors = []
const browserDiagnostics = []
const pendingRequests = new Map()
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
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })

  const activePortFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const content = await readFile(activePortFile, 'utf8')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, { description: 'Edge remote debugging port' })

  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), {
    description: 'Edge page target',
  })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.Network.enable(), client.DOM.enable(), client.CSS.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => {
    runtimeErrors.push(exceptionDetails.exception?.description ?? exceptionDetails.text)
  })
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error' || type === 'warning') {
      browserDiagnostics.push({ type, message: args.map(argument => argument.value ?? argument.description ?? '').join(' ') })
    }
  })
  client.Network.loadingFailed(({ requestId, errorText, blockedReason }) => {
    const request = pendingRequests.get(requestId)
    pendingRequests.delete(requestId)
    browserDiagnostics.push({ type: 'network-failure', url: request?.url, errorText, blockedReason })
  })
  client.Network.requestWillBeSent(({ requestId, request, type }) => {
    pendingRequests.set(requestId, { url: request.url, type, startedAt: Date.now() })
  })
  client.Network.loadingFinished(({ requestId }) => {
    pendingRequests.delete(requestId)
  })
  client.Network.responseReceived(({ response, type }) => {
    if (response.status >= 400) {
      browserDiagnostics.push({ type: 'http-error', resourceType: type, status: response.status, url: response.url })
    }
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  const candidateSelector = '#basic-products-table .sapUiTableContentRow:not(.sapUiTableEmptyRow) td[data-ui5-column-index="1"] .sapMInputBaseContentWrapper'
  const storyIds = {
    cozy: 'sap-ui-table-table--basic-cozy',
    compact: 'sap-ui-table-table--basic',
    condensed: 'sap-ui-table-table--basic-condensed',
  }
  const requestedDensity = process.env.UI5_PIXEL_DENSITY
  if (requestedDensity && !['cozy', 'compact', 'condensed'].includes(requestedDensity))
    throw new Error(`Unsupported UI5_PIXEL_DENSITY: ${requestedDensity}`)
  for (const density of requestedDensity ? [requestedDensity] : ['cozy', 'compact', 'condensed']) {
    if (process.env.UI5_PIXEL_ONLY_ROW_MODES || process.env.UI5_PIXEL_ONLY_RTL || process.env.UI5_PIXEL_ONLY_ROW_SETTINGS)
      break
    await navigate(client, `${storybookUrl}/iframe.html?id=${storyIds[density]}&viewMode=story`)
    const densityReady = density === 'cozy'
      ? '!document.body.classList.contains("sapUiSizeCompact") && !document.body.classList.contains("sapUiSizeCondensed")'
      : `document.body.classList.contains("sapUiSize${density[0].toUpperCase()}${density.slice(1)}")`
    let candidateState
    await waitFor(async () => {
      return await evaluate(client, `(() => { const bodyWidth = document.body.getBoundingClientRect().width; const storybookRootWidth = document.querySelector('#storybook-root')?.getBoundingClientRect().width ?? 0; return (${densityReady}) && document.body.classList.contains('sb-show-main') && Math.abs(bodyWidth - innerWidth) < 1 && Math.abs(storybookRootWidth - innerWidth) < 1 && document.querySelectorAll(${JSON.stringify(candidateSelector)}).length === 10; })()`)
    }, {
      timeout: 120_000,
      description: `Vue Basic ${density} table and density`,
    }).catch(async (error) => {
      candidateState = await evaluate(client, `(() => { const bodyWidth = document.body.getBoundingClientRect().width; const storybookRootWidth = document.querySelector('#storybook-root')?.getBoundingClientRect().width ?? 0; return { href: location.href, title: document.title, bodyClass: document.body.className, htmlClass: document.documentElement.className, bodyWidth, storybookRootWidth, bodyText: document.body.innerText.slice(0, 1200), readyState: document.readyState, htmlLength: document.documentElement.outerHTML.length, scripts: [...document.scripts].map(script => script.src), tableCount: document.querySelectorAll('#basic-products-table').length, inputCount: document.querySelectorAll(${JSON.stringify(candidateSelector)}).length }; })()`)
      const pending = [...pendingRequests.values()].map(request => ({
        ...request,
        elapsedMs: Date.now() - request.startedAt,
      }))
      throw new Error(`${error.message}; last candidate state: ${JSON.stringify(candidateState)}; runtime errors: ${JSON.stringify(runtimeErrors)}; browser diagnostics: ${JSON.stringify(browserDiagnostics)}; pending requests: ${JSON.stringify(pending)}`)
    })
    await evaluate(client, `document.documentElement.lang = 'de'; document.body.lang = 'de'`)
    await waitForFonts(client)
    await evaluate(client, `document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none')`)
    const candidateInput = await captureElement(client, candidateSelector, true)
    const candidateTable = await captureTableViewport(client)
    await evaluate(client, `window.__ui5GridTablePixelApi.setShowOverlay(true)`)
    await waitFor(() => evaluate(client, `document.querySelector('#basic-products-table')?.classList.contains('sapUiTableOverlay')`), {
      description: `Vue Basic ${density} overlay`,
    })
    await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    const candidateOverlay = await captureTableViewport(client)
    await evaluate(client, `(() => { const table = window.__ui5GridTablePixelApi; table.setBusyIndicatorDelay(0); table.setBusy(true); })()`)
    await waitFor(() => evaluate(client, `Boolean(document.querySelector('#basic-products-table .ui5-grid-table-busy'))`), {
      description: `Vue Basic ${density} busy indicator`,
    })
    const candidateBusy = await captureTableViewport(client)

    await evaluate(client, `document.open(); document.write(${JSON.stringify(referenceHtml(density))}); document.close()`)
    await waitFor(() => evaluate(client, 'window.sapGridTableInputPixelReferenceReady === true'), {
      timeout: 90_000,
      description: `SAPUI5 Basic ${density} table reference`,
    })
    await waitFor(() => evaluate(client, `(() => {
      const fontFamily = getComputedStyle(document.body).fontFamily
      const fontLoaded = [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded')
      return fontFamily.includes('72') && fontLoaded
    })()`), {
      timeout: 90_000,
      description: 'SAPUI5 Horizon font and theme stylesheet',
    })
    await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
    const referenceInput = await captureElement(client, '.sapUiTable .sapUiTableContentRow:not(.sapUiTableEmptyRow) .sapMInputBaseContentWrapper', true)
    const referenceTable = await captureTableViewport(client)
    await evaluate(client, 'window.sapGridTableInputPixelReference.setShowOverlay(true); sap.ui.getCore().applyChanges()')
    const referenceOverlay = await captureTableViewport(client)
    await evaluate(client, 'window.sapGridTableInputPixelReference.setBusyIndicatorDelay(0); window.sapGridTableInputPixelReference.setBusy(true); sap.ui.getCore().applyChanges()')
    await waitFor(() => evaluate(client, `Boolean(document.querySelector('.sapUiTable .sapUiLocalBusyIndicator'))`), {
      description: `SAPUI5 Basic ${density} busy indicator`,
    })
    const referenceBusy = await captureTableViewport(client)
    const inputComparison = comparePixels(referenceInput, candidateInput)
    const tableComparison = comparePixels(referenceTable, candidateTable)
    const overlayComparison = comparePixels(referenceOverlay, candidateOverlay)
    const busyAnimationMetricsMatch = JSON.stringify(referenceBusy.metrics.busyAnimation) === JSON.stringify(candidateBusy.metrics.busyAnimation)
    const busyAnimationRegion = referenceBusy.metrics.busyAnimation
    // Busy is applied to sapUiTableCnt, so the extension toolbar above it is covered by the normal table comparison instead.
    const busyIgnoreRegions = [{ x: 0, y: 0, width: 724, height: 44 }]
    if (busyAnimationRegion) {
      busyIgnoreRegions.push({
        x: busyAnimationRegion.x - referenceBusy.bounds.x - 8,
        y: busyAnimationRegion.y - referenceBusy.bounds.y - 8,
        width: busyAnimationRegion.width + 16,
        height: busyAnimationRegion.height + 16,
      })
    }
    const busyComparison = comparePixels(referenceBusy, candidateBusy, busyIgnoreRegions)
    const errors = [
      ...inputComparison.errors.map(error => `Product Id input: ${error}`),
      ...tableComparison.errors.map(error => `full table: ${error}`),
      ...overlayComparison.errors.map(error => `overlay: ${error}`),
      ...busyComparison.errors.map(error => `busy state: ${error}`),
    ]
    if (!busyAnimationMetricsMatch)
      errors.push(`busy animation geometry: SAP ${JSON.stringify(referenceBusy.metrics.busyAnimation)}, Vue ${JSON.stringify(candidateBusy.metrics.busyAnimation)}`)
    if (referenceTable.metrics.selector?.pseudoWidth !== candidateTable.metrics.selector?.pseudoWidth
      || referenceTable.metrics.selector?.pseudoHeight !== candidateTable.metrics.selector?.pseudoHeight) {
      const referenceSelector = referenceTable.metrics.selector
      const candidateSelector = candidateTable.metrics.selector
      errors.push(`row selector size: SAP ${referenceSelector?.pseudoWidth}x${referenceSelector?.pseudoHeight}, Vue ${candidateSelector?.pseudoWidth}x${candidateSelector?.pseudoHeight}`)
    }
    const referenceScrollbar = referenceTable.metrics.layout.find(element => element.selector === '.sapUiTableVSb')
    const candidateScrollbar = candidateTable.metrics.layout.find(element => element.selector === '.sapUiTableVSb')
    if (referenceScrollbar?.x !== candidateScrollbar?.x
      || referenceScrollbar?.y !== candidateScrollbar?.y
      || referenceScrollbar?.width !== candidateScrollbar?.width
      || referenceScrollbar?.y + referenceScrollbar?.height !== candidateScrollbar?.y + candidateScrollbar?.height
      || referenceScrollbar?.borderTopWidth !== candidateScrollbar?.borderTopWidth
      || referenceScrollbar?.borderTopColor !== candidateScrollbar?.borderTopColor
      || referenceScrollbar?.borderBottomWidth !== candidateScrollbar?.borderBottomWidth
      || referenceScrollbar?.borderBottomColor !== candidateScrollbar?.borderBottomColor) {
      errors.push(`vertical scrollbar/header edge: SAP ${JSON.stringify(referenceScrollbar)}, Vue ${JSON.stringify(candidateScrollbar)}`)
    }

    if (errors.length) {
      const briefLayout = metrics => metrics.layout.map(({ selector, x, y, width, height, display, position }) => ({ selector, x, y, width, height, display, position }))
      console.error(`busy indicator geometry: SAP ${JSON.stringify(referenceBusy.metrics.busy)}, Vue ${JSON.stringify(candidateBusy.metrics.busy)}`)
      console.error(`table title geometry: SAP ${JSON.stringify(referenceTable.metrics.titleArea)}, Vue ${JSON.stringify(candidateTable.metrics.titleArea)}`)
      console.error(`table title node: SAP ${JSON.stringify(referenceTable.metrics.titleNodes)}, Vue ${JSON.stringify(candidateTable.metrics.titleNodes)}`)
      console.error(`busy animation metrics: SAP ${JSON.stringify(referenceBusy.metrics.busyAnimation)}, Vue ${JSON.stringify(candidateBusy.metrics.busyAnimation)}, ignored pixels ${JSON.stringify(busyIgnoreRegions)}`)
      console.error(`overlay section boxes: SAP ${JSON.stringify(briefLayout(referenceOverlay.metrics))}, Vue ${JSON.stringify(briefLayout(candidateOverlay.metrics))}`)
      console.error(`${density} capture geometry: SAP ${JSON.stringify({ input: referenceInput.bounds, viewport: referenceInput.viewport, table: referenceTable.metrics })}, Vue ${JSON.stringify({ input: candidateInput.bounds, viewport: candidateInput.viewport, table: candidateTable.metrics, root: candidateInput.ancestors.slice(-2) })}`)
      const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-${density}-pixel-diff-${Date.now()}`)
      await mkdir(diagnosticsRoot, { recursive: true })
      await Promise.all([
        writeFile(join(diagnosticsRoot, 'sap-input-reference.png'), referenceInput.png),
        writeFile(join(diagnosticsRoot, 'vue-input-candidate.png'), candidateInput.png),
        inputComparison.diff && writeFile(join(diagnosticsRoot, 'input-diff.png'), inputComparison.diff),
        writeFile(join(diagnosticsRoot, 'sap-table-reference.png'), referenceTable.png),
        writeFile(join(diagnosticsRoot, 'vue-table-candidate.png'), candidateTable.png),
        tableComparison.diff && writeFile(join(diagnosticsRoot, 'table-diff.png'), tableComparison.diff),
        writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceTable.metrics, candidate: candidateTable.metrics, referenceOverlay: referenceOverlay.metrics, candidateOverlay: candidateOverlay.metrics, referenceBusy: referenceBusy.metrics, candidateBusy: candidateBusy.metrics }, null, 2)),
        writeFile(join(diagnosticsRoot, 'sap-overlay-reference.png'), referenceOverlay.png),
        writeFile(join(diagnosticsRoot, 'vue-overlay-candidate.png'), candidateOverlay.png),
        overlayComparison.diff && writeFile(join(diagnosticsRoot, 'overlay-diff.png'), overlayComparison.diff),
        writeFile(join(diagnosticsRoot, 'sap-busy-reference.png'), referenceBusy.png),
        writeFile(join(diagnosticsRoot, 'vue-busy-candidate.png'), candidateBusy.png),
        busyComparison.diff && writeFile(join(diagnosticsRoot, 'busy-diff.png'), busyComparison.diff),
      ].filter(Boolean))
      throw new Error(`${density}: ${errors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
    }

    if (process.env.UI5_PIXEL_DIAGNOSTICS_DIR) {
      const diagnosticsRoot = join(process.env.UI5_PIXEL_DIAGNOSTICS_DIR, density)
      await mkdir(diagnosticsRoot, { recursive: true })
      await Promise.all([
        writeFile(join(diagnosticsRoot, 'sap-input-reference.png'), referenceInput.png),
        writeFile(join(diagnosticsRoot, 'vue-input-candidate.png'), candidateInput.png),
        writeFile(join(diagnosticsRoot, 'input-diff.png'), inputComparison.diff),
        writeFile(join(diagnosticsRoot, 'sap-table-reference.png'), referenceTable.png),
        writeFile(join(diagnosticsRoot, 'vue-table-candidate.png'), candidateTable.png),
        writeFile(join(diagnosticsRoot, 'table-diff.png'), tableComparison.diff),
        writeFile(join(diagnosticsRoot, 'sap-overlay-reference.png'), referenceOverlay.png),
        writeFile(join(diagnosticsRoot, 'vue-overlay-candidate.png'), candidateOverlay.png),
        writeFile(join(diagnosticsRoot, 'overlay-diff.png'), overlayComparison.diff),
        writeFile(join(diagnosticsRoot, 'sap-busy-reference.png'), referenceBusy.png),
        writeFile(join(diagnosticsRoot, 'vue-busy-candidate.png'), candidateBusy.png),
        writeFile(join(diagnosticsRoot, 'busy-diff.png'), busyComparison.diff),
        writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceTable.metrics, candidate: candidateTable.metrics, referenceOverlay: referenceOverlay.metrics, candidateOverlay: candidateOverlay.metrics, referenceBusy: referenceBusy.metrics, candidateBusy: candidateBusy.metrics }, null, 2)),
      ])
    }

    console.log(`PASS SAPUI5 1.153.0 Basic ${density} Product Id input pixels: ${PNG.sync.read(referenceInput.png).width}x${PNG.sync.read(referenceInput.png).height}, ${inputComparison.diffPixels} differing pixels (${(inputComparison.pixelRatio * 100).toFixed(3)}%).`)
    console.log(`PASS SAPUI5 1.153.0 full Basic ${density} table pixels: ${PNG.sync.read(referenceTable.png).width}x${PNG.sync.read(referenceTable.png).height}, ${tableComparison.diffPixels} differing pixels (${(tableComparison.pixelRatio * 100).toFixed(3)}%).`)
    console.log(`PASS SAPUI5 1.153.0 Basic ${density} overlay pixels: ${PNG.sync.read(referenceOverlay.png).width}x${PNG.sync.read(referenceOverlay.png).height}, ${overlayComparison.diffPixels} differing pixels (${(overlayComparison.pixelRatio * 100).toFixed(3)}%).`)
    console.log(`PASS SAPUI5 1.153.0 Basic ${density} busy pixels: ${PNG.sync.read(referenceBusy.png).width}x${PNG.sync.read(referenceBusy.png).height}, ${busyComparison.diffPixels} differing pixels (${(busyComparison.pixelRatio * 100).toFixed(3)}%).`)
  }

  if (!process.env.UI5_PIXEL_ONLY_ROW_MODES && !process.env.UI5_PIXEL_ONLY_ROW_SETTINGS) {
    await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--basic&viewMode=story`)
    await waitFor(() => evaluate(client, `Boolean(document.querySelector('#basic-products-table .sapUiTableContentRow:not(.sapUiTableEmptyRow)'))`), {
      description: 'Vue Basic RTL table',
    }).catch(async (error) => {
      const state = await evaluate(client, `(() => ({ href: location.href, title: document.title, readyState: document.readyState, htmlLength: document.documentElement.outerHTML.length, bodyText: document.body.innerText.slice(0, 1000), bodyHtml: document.body.innerHTML.slice(0, 1800), scripts: [...document.scripts].map(script => script.src), tableCount: document.querySelectorAll('#basic-products-table').length, gridCount: document.querySelectorAll('.sapUiTable').length }))()`)
      const pending = [...pendingRequests.values()].map(request => ({ ...request, elapsedMs: Date.now() - request.startedAt }))
      throw new Error(`${error.message}; last candidate state: ${JSON.stringify(state)}; runtime errors: ${JSON.stringify(runtimeErrors)}; browser diagnostics: ${JSON.stringify(browserDiagnostics)}; pending requests: ${JSON.stringify(pending)}`)
    })
    await evaluate(client, `(() => {
      document.documentElement.dir = 'rtl';
      document.documentElement.classList.add('sapUiRtl');
      document.body.dir = 'rtl';
      document.body.classList.add('sapUiRtl');
      Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
      Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '0', background: '#f5f6f7' });
      document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
    })()`)
    await waitForFonts(client)
    const candidateRtl = await captureTableViewport(client)

    await evaluate(client, `document.open(); document.write(${JSON.stringify(referenceHtml('compact', false, 'rtl'))}); document.close()`)
    await waitFor(() => evaluate(client, 'window.sapGridTableInputPixelReferenceReady === true'), {
      timeout: 90_000,
      description: 'SAPUI5 Basic RTL table reference',
    })
    await waitFor(() => evaluate(client, `(() => {
      const fontFamily = getComputedStyle(document.body).fontFamily
      const fontLoaded = [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded')
      return fontFamily.includes('72') && fontLoaded
    })()`), { timeout: 90_000, description: 'SAPUI5 RTL Horizon font and theme stylesheet' })
    await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
    const referenceRtl = await captureTableViewport(client)
    const rtlComparison = comparePixels(referenceRtl, candidateRtl)
    if (rtlComparison.pixelRatio > maxPixelRatio) {
      const rtlDiagnosticsRoot = await mkdtemp(join(tmpdir(), 'ui5-grid-table-rtl-pixel-diff-'))
      await Promise.all([
        writeFile(join(rtlDiagnosticsRoot, 'sap-rtl-reference.png'), referenceRtl.png),
        writeFile(join(rtlDiagnosticsRoot, 'vue-rtl-candidate.png'), candidateRtl.png),
        writeFile(join(rtlDiagnosticsRoot, 'rtl-diff.png'), rtlComparison.diff),
        writeFile(join(rtlDiagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceRtl.metrics, candidate: candidateRtl.metrics, diffPixels: rtlComparison.diffPixels, pixelRatio: rtlComparison.pixelRatio }, null, 2)),
      ])
      throw new Error(`SAPUI5 1.153.0 Basic RTL table pixels differ: ${rtlComparison.diffPixels} (${(rtlComparison.pixelRatio * 100).toFixed(3)}%). Diagnostics: ${rtlDiagnosticsRoot}`)
    }
    console.log(`PASS SAPUI5 1.153.0 Basic RTL table pixels: ${PNG.sync.read(referenceRtl.png).width}x${PNG.sync.read(referenceRtl.png).height}, ${rtlComparison.diffPixels} differing pixels (${(rtlComparison.pixelRatio * 100).toFixed(3)}%).`)
  }

  if (!process.env.UI5_PIXEL_ONLY_ROW_SETTINGS) {
    await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)
    const candidateReady = await waitFor(async () => evaluate(client, `(() => {
    const root = document.querySelector('#storybook-root');
    const table = document.querySelector('.sapUiTable');
    return Boolean(root && table && table.querySelectorAll('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').length >= 5);
  })()`), { description: 'Vue Interactive row mode story' })
    if (!candidateReady)
      throw new Error('Vue Interactive row mode story did not render')
    await evaluate(client, `(() => {
    document.documentElement.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.documentElement.classList.add('sapUiSizeCompact');
    document.body.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.body.classList.add('sapUiSizeCompact');
    Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
    Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '16px', background: '#f5f6f7' });
    document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
  })()`)
    await waitForFonts(client)
    const candidateInteractive = await captureTableViewport(client)

    await evaluate(client, `document.open(); document.write(${JSON.stringify(interactiveRowModeReferenceHtml())}); document.close()`)
    await waitFor(() => evaluate(client, 'window.sapGridTableInteractivePixelReferenceReady === true'), {
      timeout: 90_000,
      description: 'SAPUI5 1.153.0 Interactive row mode reference',
    })
    await waitForSapUi5Theme(client, 'Interactive row mode')
    await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    const resizer = root?.querySelector('.sapUiTableHeightResizer');
    return Boolean(root && resizer && root.querySelectorAll('.sapUiTableTr').length >= 5);
  })()`), { description: 'SAPUI5 Interactive row mode resizer and rows' })
    await waitForFonts(client)
    const referenceInteractive = await captureTableViewport(client)
    const interactiveComparison = comparePixels(referenceInteractive, candidateInteractive)
    const interactiveErrors = [...interactiveComparison.errors]
    const referenceResizer = referenceInteractive.metrics.layout.find(element => element.selector === '.sapUiTableHeightResizer')
    const candidateResizer = candidateInteractive.metrics.layout.find(element => element.selector === '.sapUiTableHeightResizer')
    if (!referenceResizer || !candidateResizer)
      interactiveErrors.push(`height resizer presence: SAP ${Boolean(referenceResizer)}, Vue ${Boolean(candidateResizer)}`)
    if (interactiveErrors.length) {
      const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-interactive-pixel-diff-${Date.now()}`)
      await mkdir(diagnosticsRoot, { recursive: true })
      await Promise.all([
        writeFile(join(diagnosticsRoot, 'sap-interactive-reference.png'), referenceInteractive.png),
        writeFile(join(diagnosticsRoot, 'vue-interactive-candidate.png'), candidateInteractive.png),
        interactiveComparison.diff && writeFile(join(diagnosticsRoot, 'interactive-diff.png'), interactiveComparison.diff),
        writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceInteractive.metrics, candidate: candidateInteractive.metrics }, null, 2)),
      ].filter(Boolean))
      throw new Error(`Interactive row mode: ${interactiveErrors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
    }
    console.log(`PASS SAPUI5 1.153.0 Interactive row mode and resizer pixels: ${PNG.sync.read(referenceInteractive.png).width}x${PNG.sync.read(referenceInteractive.png).height}, ${interactiveComparison.diffPixels} differing pixels (${(interactiveComparison.pixelRatio * 100).toFixed(3)}%).`)

    await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-rows&viewMode=story`)
    await waitFor(() => evaluate(client, `(() => {
    const rows = [...document.querySelectorAll('.sapUiTableCtrl .sapUiTableContentRow:not(.sapUiTableEmptyRow)')];
    return rows.length === 5 && rows[0].classList.contains('sapUiTableRowLastFixedTop') && rows[4].classList.contains('sapUiTableRowFirstFixedBottom');
  })()`), { description: 'Vue Fixed row mode with pinned top and bottom rows' })
    await evaluate(client, `(() => {
    document.documentElement.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.documentElement.classList.add('sapUiSizeCompact');
    document.body.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.body.classList.add('sapUiSizeCompact');
    Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
    Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '16px', background: '#f5f6f7' });
    document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
  })()`)
    await waitForFonts(client)
    const candidateFixed = await captureTableViewport(client)

    await evaluate(client, `document.open(); document.write(${JSON.stringify(fixedRowModeReferenceHtml())}); document.close()`)
    await waitFor(() => evaluate(client, 'window.sapGridTableFixedPixelReferenceReady === true'), {
      timeout: 90_000,
      description: 'SAPUI5 1.153.0 Fixed row mode reference',
    })
    await waitForSapUi5Theme(client, 'Fixed row mode')
    await waitFor(() => evaluate(client, `(() => {
    const rows = [...document.querySelectorAll('.sapUiTableCtrl .sapUiTableContentRow:not(.sapUiTableEmptyRow)')];
    return rows.length === 5 && rows[0].classList.contains('sapUiTableRowLastFixedTop') && rows[4].classList.contains('sapUiTableRowFirstFixedBottom');
  })()`), { description: 'SAPUI5 Fixed row mode pinned top and bottom rows' })
    await waitForFonts(client)
    const referenceFixed = await captureTableViewport(client)
    const fixedComparison = comparePixels(referenceFixed, candidateFixed)
    if (fixedComparison.errors.length) {
      const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-fixed-pixel-diff-${Date.now()}`)
      await mkdir(diagnosticsRoot, { recursive: true })
      await Promise.all([
        writeFile(join(diagnosticsRoot, 'sap-fixed-reference.png'), referenceFixed.png),
        writeFile(join(diagnosticsRoot, 'vue-fixed-candidate.png'), candidateFixed.png),
        fixedComparison.diff && writeFile(join(diagnosticsRoot, 'fixed-diff.png'), fixedComparison.diff),
        writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceFixed.metrics, candidate: candidateFixed.metrics }, null, 2)),
      ].filter(Boolean))
      throw new Error(`Fixed row mode: ${fixedComparison.errors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
    }
    console.log(`PASS SAPUI5 1.153.0 Fixed row mode with pinned rows pixels: ${PNG.sync.read(referenceFixed.png).width}x${PNG.sync.read(referenceFixed.png).height}, ${fixedComparison.diffPixels} differing pixels (${(fixedComparison.pixelRatio * 100).toFixed(3)}%).`)
  }

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--row-highlights&viewMode=story`)
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowHighlights') && root.querySelector('.sapUiTableRowHighlightSuccess'));
  })()`), { timeout: 90_000, description: 'Vue RowSettings highlight story' }).catch(async (error) => {
    const state = await evaluate(client, `({href:location.href,title:document.title,bodyText:document.body.innerText.slice(0,1000),root:document.querySelector('#storybook-root')?.innerHTML.slice(0,1000),errors:${JSON.stringify(runtimeErrors)}})`)
    throw new Error(`${error.message}; row settings state ${JSON.stringify(state)}; browser diagnostics ${JSON.stringify(browserDiagnostics)}`)
  })
  await evaluate(client, `(() => {
    document.documentElement.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.documentElement.classList.add('sapUiSizeCompact');
    document.body.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.body.classList.add('sapUiSizeCompact');
    Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
    Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '16px', background: '#f5f6f7' });
    document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
  })()`)
  await waitForFonts(client)
  const candidateRowHighlights = await captureTableViewport(client)

  await evaluate(client, `document.open(); document.write(${JSON.stringify(rowHighlightReferenceHtml())}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapGridTableRowHighlightPixelReferenceReady === true'), {
    timeout: 90_000,
    description: 'SAPUI5 1.153.0 RowSettings highlight reference',
  })
  await waitForSapUi5Theme(client, 'RowSettings highlight')
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowHighlights') && root.querySelector('.sapUiTableRowHighlightSuccess'));
  })()`), { description: 'SAPUI5 RowSettings highlight indicator' })
  await waitForFonts(client)
  const referenceRowHighlights = await captureTableViewport(client)
  const rowHighlightComparison = comparePixels(referenceRowHighlights, candidateRowHighlights)
  if (rowHighlightComparison.errors.length) {
    const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-row-highlight-pixel-diff-${Date.now()}`)
    await mkdir(diagnosticsRoot, { recursive: true })
    await Promise.all([
      writeFile(join(diagnosticsRoot, 'sap-row-highlight-reference.png'), referenceRowHighlights.png),
      writeFile(join(diagnosticsRoot, 'vue-row-highlight-candidate.png'), candidateRowHighlights.png),
      rowHighlightComparison.diff && writeFile(join(diagnosticsRoot, 'row-highlight-diff.png'), rowHighlightComparison.diff),
      writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceRowHighlights.metrics, candidate: candidateRowHighlights.metrics }, null, 2)),
    ].filter(Boolean))
    throw new Error(`RowSettings highlight: ${rowHighlightComparison.errors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
  }
  console.log(`PASS SAPUI5 1.153.0 RowSettings highlight pixels: ${PNG.sync.read(referenceRowHighlights.png).width}x${PNG.sync.read(referenceRowHighlights.png).height}, ${rowHighlightComparison.diffPixels} differing pixels (${(rowHighlightComparison.pixelRatio * 100).toFixed(3)}%).`)

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--row-highlights-without-selection&viewMode=story`)
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowHighlights') && root.querySelector('.sapUiTableRowHighlightSuccess'));
  })()`), { description: 'Vue RowSettings highlight story without row selection' })
  await evaluate(client, `(() => {
    document.documentElement.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.documentElement.classList.add('sapUiSizeCompact');
    document.body.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.body.classList.add('sapUiSizeCompact');
    Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
    Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '16px', background: '#f5f6f7' });
    document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
  })()`)
  await waitForFonts(client)
  const candidateHighlightsWithoutSelection = await captureTableViewport(client)

  await evaluate(client, `document.open(); document.write(${JSON.stringify(rowHighlightReferenceHtml('None'))}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapGridTableRowHighlightPixelReferenceReady === true'), {
    timeout: 90_000,
    description: 'SAPUI5 1.153.0 RowSettings highlight reference without row selection',
  })
  await waitForSapUi5Theme(client, 'RowSettings highlight without selection')
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowHighlights') && root.querySelector('.sapUiTableRowHighlightSuccess'));
  })()`), { description: 'SAPUI5 RowSettings indicator without row selection' })
  await waitForFonts(client)
  const referenceHighlightsWithoutSelection = await captureTableViewport(client)
  const noSelectionHighlightComparison = comparePixels(referenceHighlightsWithoutSelection, candidateHighlightsWithoutSelection)
  if (noSelectionHighlightComparison.errors.length) {
    const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-row-highlight-no-selection-pixel-diff-${Date.now()}`)
    await mkdir(diagnosticsRoot, { recursive: true })
    await Promise.all([
      writeFile(join(diagnosticsRoot, 'sap-row-highlight-reference.png'), referenceHighlightsWithoutSelection.png),
      writeFile(join(diagnosticsRoot, 'vue-row-highlight-candidate.png'), candidateHighlightsWithoutSelection.png),
      noSelectionHighlightComparison.diff && writeFile(join(diagnosticsRoot, 'row-highlight-diff.png'), noSelectionHighlightComparison.diff),
      writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceHighlightsWithoutSelection.metrics, candidate: candidateHighlightsWithoutSelection.metrics }, null, 2)),
    ].filter(Boolean))
    throw new Error(`RowSettings highlight without selection: ${noSelectionHighlightComparison.errors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
  }
  console.log(`PASS SAPUI5 1.153.0 RowSettings highlight without selection pixels: ${PNG.sync.read(referenceHighlightsWithoutSelection.png).width}x${PNG.sync.read(referenceHighlightsWithoutSelection.png).height}, ${noSelectionHighlightComparison.diffPixels} differing pixels (${(noSelectionHighlightComparison.pixelRatio * 100).toFixed(3)}%).`)

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-ui-table-table--row-highlights-navigated&viewMode=story`)
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowNavIndicator') && root.querySelector('.sapUiTableRowNavigated'));
  })()`), { description: 'Vue RowSettings navigation indicator story' })
  await evaluate(client, `(() => {
    document.documentElement.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.documentElement.classList.add('sapUiSizeCompact');
    document.body.classList.remove('sapUiSizeCozy', 'sapUiSizeCondensed');
    document.body.classList.add('sapUiSizeCompact');
    Object.assign(document.body.style, { margin: '0', background: '#f5f6f7' });
    Object.assign(document.querySelector('#storybook-root').style, { boxSizing: 'border-box', width: '756px', height: '488px', padding: '16px', background: '#f5f6f7' });
    document.querySelectorAll('.vue-devtools__panel, .vue-devtools__anchor-btn').forEach(element => element.style.display = 'none');
  })()`)
  await waitForFonts(client)
  const candidateHighlightsNavigated = await captureTableViewport(client)

  await evaluate(client, `document.open(); document.write(${JSON.stringify(rowHighlightReferenceHtml('MultiToggle', true))}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapGridTableRowHighlightPixelReferenceReady === true'), {
    timeout: 90_000,
    description: 'SAPUI5 1.153.0 RowSettings navigation indicator reference',
  })
  await waitForSapUi5Theme(client, 'RowSettings navigation indicator')
  await waitFor(() => evaluate(client, `(() => {
    const root = document.querySelector('.sapUiTable');
    return Boolean(root?.classList.contains('sapUiTableRowNavIndicator') && root.querySelector('.sapUiTableRowNavigated'));
  })()`), { description: 'SAPUI5 RowSettings navigation indicator' })
  await waitForFonts(client)
  const referenceHighlightsNavigated = await captureTableViewport(client)
  const navigationIndicatorComparison = comparePixels(referenceHighlightsNavigated, candidateHighlightsNavigated)
  if (navigationIndicatorComparison.errors.length) {
    const diagnosticsRoot = join(tmpdir(), `ui5-grid-table-row-navigation-pixel-diff-${Date.now()}`)
    await mkdir(diagnosticsRoot, { recursive: true })
    await Promise.all([
      writeFile(join(diagnosticsRoot, 'sap-row-navigation-reference.png'), referenceHighlightsNavigated.png),
      writeFile(join(diagnosticsRoot, 'vue-row-navigation-candidate.png'), candidateHighlightsNavigated.png),
      navigationIndicatorComparison.diff && writeFile(join(diagnosticsRoot, 'row-navigation-diff.png'), navigationIndicatorComparison.diff),
      writeFile(join(diagnosticsRoot, 'metrics.json'), JSON.stringify({ reference: referenceHighlightsNavigated.metrics, candidate: candidateHighlightsNavigated.metrics }, null, 2)),
    ].filter(Boolean))
    throw new Error(`RowSettings navigation indicator: ${navigationIndicatorComparison.errors.join('; ')}. Comparison images: ${diagnosticsRoot}`)
  }
  console.log(`PASS SAPUI5 1.153.0 RowSettings navigation pixels: ${PNG.sync.read(referenceHighlightsNavigated.png).width}x${PNG.sync.read(referenceHighlightsNavigated.png).height}, ${navigationIndicatorComparison.diffPixels} differing pixels (${(navigationIndicatorComparison.pixelRatio * 100).toFixed(3)}%).`)
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})

  if (process.platform === 'win32') {
    const profileMarker = profileDir.replaceAll('\'', '\'\'')
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${profileMarker}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch((error) => {
      console.warn(`Could not close Edge processes for this temporary profile: ${error.message}`)
    })
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }

  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolveClose => edge.once('close', resolveClose)), delay(3000)])

  await rm(tempRoot, { recursive: true, force: true }).catch((error) => {
    console.warn(`Could not remove temporary Edge profile ${tempRoot}: ${error.message}`)
  })
}
