import { Buffer } from 'node:buffer'
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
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
const storybookUrl = process.env.STORYBOOK_URL ?? 'http://127.0.0.1:6006'
const viewport = { width: 1200, height: 1000, deviceScaleFactor: 1, mobile: false }
const inputMode = process.argv.includes('--input')
const artifactName = inputMode ? 'input' : 'inputbase'
const inputStates = [
  { id: 'default', label: 'Default', props: { value: 'Product ID' } },
  { id: 'disabled', label: 'Disabled', props: { value: 'Product ID', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { value: 'Product ID', editable: false } },
  { id: 'error', label: 'Error', props: { value: '12', valueState: 'Error', valueStateText: 'Enter a valid product ID.' } },
  { id: 'warning', label: 'Warning', props: { value: '12', valueState: 'Warning', valueStateText: 'This product is nearly out of stock.' } },
  { id: 'success', label: 'Success', props: { value: '12', valueState: 'Success', valueStateText: 'The product ID is valid.' } },
  { id: 'information', label: 'Information', props: { value: '12', valueState: 'Information', valueStateText: 'Product ID from the catalog.' } },
  { id: 'value-help', label: 'Value help', props: { value: 'HT-1000', showValueHelp: true } },
  { id: 'description', label: 'Description', props: { value: '12', description: 'USD', descriptionAlign: 'End', fieldWidth: '60%' } },
]
const inputBaseStates = [
  { id: 'default', label: 'Default', props: { value: 'Quantity' } },
  { id: 'disabled', label: 'Disabled', props: { value: 'Quantity', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { value: 'Quantity', editable: false } },
  { id: 'error', label: 'Error', props: { value: '12', valueState: 'Error', valueStateText: 'Enter a valid quantity.' } },
  { id: 'warning', label: 'Warning', props: { value: '12', valueState: 'Warning', valueStateText: 'This quantity is unusually high.' } },
  { id: 'success', label: 'Success', props: { value: '12', valueState: 'Success', valueStateText: 'Quantity is valid.' } },
  { id: 'information', label: 'Information', props: { value: '12', valueState: 'Information', valueStateText: 'Quantity in stock.' } },
]
const states = inputMode ? inputStates : inputBaseStates
const densities = ['cozy', 'compact']
const styleProperties = [
  'fontFamily',
  'fontSize',
  'lineHeight',
  'color',
  'backgroundColor',
  'backgroundImage',
  'borderTopWidth',
  'borderTopStyle',
  'borderTopColor',
  'borderBottomWidth',
  'borderBottomStyle',
  'borderBottomColor',
  'boxShadow',
  'borderRadius',
]

function sapReferenceHtml() {
  const sections = densities.map(density => `
    <section class="${density === 'compact' ? 'sapUiSizeCompact' : ''}" style="margin-bottom:28px;padding:20px;background:#fff">
      <h2 style="margin:0.83em 0;font-size:1.5em;font-weight:bold">${density === 'compact' ? 'Compact' : 'Cozy'} — SAPUI5 1.153.0</h2>
      ${states.map(({ id, label }) => `
        <div style="display:flex;align-items:center;gap:20px;min-height:56px;border-bottom:1px solid #ddd">
          <span style="flex:0 0 110px">${label}</span>
          <span id="sap-target-${density}-${id}" style="display:contents"></span>
        </div>`).join('')}
    </section>`).join('')

  const suggestionFixtures = inputMode
    ? `
          <section id="sap-suggestion-fixtures" style="visibility:hidden;position:absolute;top:24px;left:360px;box-sizing:border-box;width:389px;background:#fff">
            <div id="sap-suggestion-simple-anchor"></div>
            <div id="sap-suggestion-tabular-anchor" style="margin-top:32px"></div>
          </section>`
    : ''

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 InputBase hover reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="de" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style>
      </head>
      <body class="sapUiBody">
        <main style="box-sizing:border-box;min-height:100vh;padding:24px;background:#f5f6f7;font-family:var(--sapFontFamily);font-size:var(--sapFontSize)">
          ${sections}
          ${suggestionFixtures}
        </main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const states = ${JSON.stringify(states)};
            for (const density of ['cozy', 'compact']) {
              for (const state of states) {
                new sap.m.Input({ id: 'sap-' + density + '-' + state.id, width: '12rem', ...state.props })
                  .placeAt('sap-target-' + density + '-' + state.id);
              }
            }
            if (${inputMode}) {
              const simpleInput = new sap.m.Input({
                id: 'sap-suggestion-simple', value: 'Notebook', width: '389px', showSuggestion: true,
                filterSuggests: false,
                suggestionItems: [
                  new sap.ui.core.ListItem({ key: 'HT-1000', text: 'Notebook Basic 15', additionalText: 'Notebook' }),
                  new sap.ui.core.ListItem({ key: 'HT-1001', text: 'Notebook Basic 17', additionalText: 'Notebook' }),
                  new sap.ui.core.ListItem({ key: 'HT-1117', text: 'Wireless DSL Router / Repeater and Print Server', additionalText: 'Router' }),
                ],
              });
              simpleInput.placeAt('sap-suggestion-simple-anchor');
              const tabularInput = new sap.m.Input({
                id: 'sap-suggestion-tabular', value: 'Notebook', width: '389px', showSuggestion: true,
                filterSuggests: false,
                suggestionColumns: [
                  new sap.m.Column({ header: new sap.m.Label({ text: 'Product' }) }),
                  new sap.m.Column({ header: new sap.m.Label({ text: 'Supplier' }) }),
                ],
                suggestionRows: [
                  new sap.m.ColumnListItem({ cells: [new sap.m.Text({ text: 'Notebook Basic 15' }), new sap.m.Text({ text: 'Very Best Screens' })] }),
                  new sap.m.ColumnListItem({ cells: [new sap.m.Text({ text: 'Notebook Basic 17' }), new sap.m.Text({ text: 'Very Best Screens' })] }),
                  new sap.m.ColumnListItem({ cells: [new sap.m.Text({ text: 'Wireless DSL Router / Repeater and Print Server' }), new sap.m.Text({ text: 'Technocom' })] }),
                ],
              });
              tabularInput.placeAt('sap-suggestion-tabular-anchor');
            }
            sap.ui.getCore().applyChanges();
            window.sapInputBaseHoverReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function delay(ms) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, ms))
}

async function waitFor(check, { timeout = 60_000, description = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  let lastError
  while (Date.now() < deadline) {
    try {
      const value = await check()
      if (value)
        return value
    }
    catch (error) {
      lastError = error
    }
    await delay(250)
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`)
}

function evaluate(client, expression) {
  return client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
    .then((result) => {
      if (result.exceptionDetails)
        throw new Error(result.exceptionDetails.text || 'Browser evaluation failed')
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

async function forceHover(client, selector) {
  const { root } = await client.DOM.getDocument({ depth: 1, pierce: true })
  const { nodeId } = await client.DOM.querySelector({ nodeId: root.nodeId, selector })
  if (!nodeId)
    throw new Error(`Could not locate hover target: ${selector}`)
  await client.CSS.forcePseudoState({ nodeId, forcedPseudoClasses: ['hover'] })
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
}

async function readCapture(client, id, side) {
  const controlId = `${side}-${id}`
  const selector = `#${controlId} .sapMInputBaseContentWrapper`
  await forceHover(client, selector)
  const metrics = await evaluate(client, `(() => {
    const wrapper = document.querySelector(${JSON.stringify(selector)});
    if (!wrapper) throw new Error('Missing hover wrapper: ' + ${JSON.stringify(selector)});
    const rect = wrapper.getBoundingClientRect();
    const style = getComputedStyle(wrapper);
    return {
      bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      nodes: [wrapper.parentElement, ...wrapper.parentElement.querySelectorAll('*')].filter(Boolean).map((node) => {
        const nodeRect = node.getBoundingClientRect();
        const nodeStyle = getComputedStyle(node);
        return { tag: node.tagName, className: node.className, x: nodeRect.x, y: nodeRect.y, width: nodeRect.width, height: nodeRect.height, display: nodeStyle.display, visibility: nodeStyle.visibility, position: nodeStyle.position, backgroundColor: nodeStyle.backgroundColor, borderLeftWidth: nodeStyle.borderLeftWidth, borderRightWidth: nodeStyle.borderRightWidth, paddingLeft: nodeStyle.paddingLeft, paddingRight: nodeStyle.paddingRight, boxSizing: nodeStyle.boxSizing };
      }),
      pseudoStyles: ['::before', '::after'].map(pseudo => {
        const pseudoStyle = getComputedStyle(wrapper, pseudo);
        return { pseudo, content: pseudoStyle.content, position: pseudoStyle.position, left: pseudoStyle.left, right: pseudoStyle.right, top: pseudoStyle.top, bottom: pseudoStyle.bottom, width: pseudoStyle.width, height: pseudoStyle.height, border: pseudoStyle.border, borderRadius: pseudoStyle.borderRadius, boxShadow: pseudoStyle.boxShadow, background: pseudoStyle.background };
      }),
      computed: [wrapper.parentElement, wrapper, ...wrapper.querySelectorAll('input')].filter(Boolean).map((node) => {
        const computedStyle = getComputedStyle(node);
        return { tag: node.tagName, className: node.className, value: node instanceof HTMLInputElement ? node.value : undefined, values: Object.fromEntries(Array.from(computedStyle, property => [property, computedStyle.getPropertyValue(property)])) };
      }),
      style: ${JSON.stringify(styleProperties)}.reduce((result, property) => {
        result[property] = style[property];
        return result;
      }, {}),
    };
  })()`)
  const screenshot = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: {
      x: Math.max(0, metrics.bounds.x - 1),
      y: Math.max(0, metrics.bounds.y - 1),
      width: metrics.bounds.width + 2,
      height: metrics.bounds.height + 2,
      scale: 1,
    },
  })
  return { metrics, png: Buffer.from(screenshot.data, 'base64') }
}

async function readVisualCapture(client, selector) {
  const metrics = await evaluate(client, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error('Missing visual target: ' + ${JSON.stringify(selector)});
    const rect = element.getBoundingClientRect();
    const fontFaces = [...document.fonts].filter(face => /^(72|72-SemiboldDuplex)$/.test(face.family.replaceAll('"', ''))).map(face => ({ family: face.family, weight: face.weight, status: face.status }));
    const ancestors = [];
    for (let node = element; node && ancestors.length < 5; node = node.parentElement) {
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      const describeOutline = target => ['::before', '::after'].map(pseudo => { const pseudoStyle = getComputedStyle(target, pseudo); return { pseudo, content: pseudoStyle.content, position: pseudoStyle.position, left: pseudoStyle.left, right: pseudoStyle.right, top: pseudoStyle.top, bottom: pseudoStyle.bottom, width: pseudoStyle.width, height: pseudoStyle.height, border: pseudoStyle.border, borderColor: pseudoStyle.borderColor, borderRadius: pseudoStyle.borderRadius, boxShadow: pseudoStyle.boxShadow, background: pseudoStyle.background }; });
      const outline = node.classList?.contains('sapMInputBaseContentWrapper') ? describeOutline(node) : undefined;
      const children = node.classList?.contains('sapMInputBaseContentWrapper') ? [...node.children].map(child => { const childRect = child.getBoundingClientRect(); const childStyle = getComputedStyle(child); return { tag: child.tagName, className: typeof child.className === 'string' ? child.className : '', x: childRect.x, y: childRect.y, width: childRect.width, height: childRect.height, display: childStyle.display, position: childStyle.position, boxSizing: childStyle.boxSizing, border: childStyle.border, borderRadius: childStyle.borderRadius, boxShadow: childStyle.boxShadow, outline: childStyle.outline, margin: childStyle.margin, padding: childStyle.padding, pseudo: describeOutline(child) }; }) : undefined;
      ancestors.push({ tag: node.tagName, className: typeof node.className === 'string' ? node.className : '', x: box.x, y: box.y, width: box.width, height: box.height, transform: style.transform, opacity: style.opacity, filter: style.filter, position: style.position, willChange: style.willChange, contain: style.contain, isolation: style.isolation, boxSizing: style.boxSizing, border: style.border, borderLeftWidth: style.borderLeftWidth, borderRightWidth: style.borderRightWidth, borderLeftColor: style.borderLeftColor, borderRightColor: style.borderRightColor, boxShadow: style.boxShadow, outline: style.outline, outlineOffset: style.outlineOffset, background: style.background, paddingLeft: style.paddingLeft, paddingRight: style.paddingRight, outline, children });
    }
    const describe = (node) => {
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      return {
        tag: node.tagName,
        className: typeof node.className === 'string' ? node.className : '',
        text: (node.textContent || '').trim().slice(0, 60),
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        color: style.color,
        backgroundColor: style.backgroundColor,
        display: style.display,
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        fontStretch: style.fontStretch,
        fontStyle: style.fontStyle,
        fontKerning: style.fontKerning,
        fontFeatureSettings: style.fontFeatureSettings,
        fontVariationSettings: style.fontVariationSettings,
        fontVariant: style.fontVariant,
        fontSynthesis: style.fontSynthesis,
        fontOpticalSizing: style.fontOpticalSizing,
        wordSpacing: style.wordSpacing,
        textIndent: style.textIndent,
        textTransform: style.textTransform,
        textDecoration: style.textDecoration,
        webkitTextStroke: style.getPropertyValue('-webkit-text-stroke'),
        lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing,
        textShadow: style.textShadow,
        textRendering: style.textRendering,
        fontSmoothing: style.getPropertyValue('-webkit-font-smoothing'),
        fontKerning: style.fontKerning,
        verticalAlign: style.verticalAlign,
        whiteSpace: style.whiteSpace,
        overflowWrap: style.overflowWrap,
        padding: style.padding,
        margin: style.margin,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
        textTransform: style.textTransform,
        opacity: style.opacity,
        borderColor: style.borderColor,
        borderBottomWidth: style.borderBottomWidth,
      };
    };
    return {
      fontChecks: {
        regular: document.fonts.check('14px "72"', 'Notebook Basic 15'),
        bold: document.fonts.check('700 14px "72"', 'Notebook'),
        semibold: document.fonts.check('14px "72-SemiboldDuplex"', 'Product'),
        faces: fontFaces,
      },
      ancestors,
      bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      placeholderStyle: (() => {
        const input = element.matches('input') ? element : element.querySelector('input');
        if (!input) return null;
        const style = getComputedStyle(input, '::placeholder');
        return {
          color: style.color,
          opacity: style.opacity,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
        };
      })(),
      nodes: [element, ...element.querySelectorAll('.sapMLIB, .sapMListTblRow, .sapMListTblCell, .sapMColumnHeaderText, .sapMInputHighlight, .sapMSLITitleOnly, .sapMSLIInfo, .sapMObjStatusText, .sapUiPseudoInvisibleText, .sapMText, .sapMLabel')]
        .slice(0, 16)
        .map(describe),
      textRuns: [...element.querySelectorAll('.sapMSLITitleOnly, .sapMSLIInfo, .sapMListTblCell, .sapMColumnHeaderText')].map((node) => { const range = document.createRange(); range.selectNodeContents(node); return { className: node.className, text: node.textContent.trim(), rects: [...range.getClientRects()].map(rect => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })) }; }),
      extraNodes: [...element.querySelectorAll('.sapMPopoverCont, .sapMPopoverScroll, .sapMPopoverFooter, .sapMTB, .sapMBtnInner, .sapMBtnContent')].map(describe),
      domHtml: ${JSON.stringify(process.env.UI5_INPUT_DOM_DIAGNOSTICS === '1')} ? element.outerHTML : undefined,
    };
  })()`)
  const bounds = metrics.bounds
  if (!bounds.width || !bounds.height)
    throw new Error(`Visual target has no size: ${selector}`)
  const inputAnchor = process.env.UI5_INPUT_DIAGNOSTICS === '1'
    ? await evaluate(client, `(() => {
      const input = document.querySelector('.sapMInputBase');
      if (!input) return null;
      const describe = (node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return { tag: node.tagName, className: node.className, inlineStyle: node.getAttribute('style'), x: rect.x, y: rect.y, width: rect.width, height: rect.height, position: style.position, left: style.left, top: style.top };
      };
      const ancestors = [];
      for (let node = input.parentElement; node && ancestors.length < 5; node = node.parentElement) ancestors.push(describe(node));
      return { href: location.href, viewport: [innerWidth, innerHeight], input: describe(input), ancestors };
    })()`)
    : null
  const platformFonts = {}
  if (process.env.UI5_INPUT_DIAGNOSTICS === '1') {
    await client.CSS.enable()
    platformFonts.selectorMatches = await evaluate(client, `(() => {
      const root = document.querySelector(${JSON.stringify(selector)})
      return Object.fromEntries(['.sapMSLITitleOnly', '.sapMInputHighlight', '.sapMObjStatusText', '.sapMColumnHeaderContent', '.sapMText']
        .map(childSelector => [childSelector, root?.querySelectorAll(childSelector).length ?? 0]))
    })()`)
    for (const childSelector of ['.sapMSLITitleOnly', '.sapMInputHighlight', '.sapMObjStatusText', '.sapMColumnHeaderContent', '.sapMText']) {
      const { result } = await client.Runtime.evaluate({
        expression: `document.querySelector(${JSON.stringify(`${selector} ${childSelector}`)})`,
        returnByValue: false,
      })
      if (result.objectId) {
        const { nodeId } = await client.DOM.requestNode({ objectId: result.objectId })
        if (nodeId)
          platformFonts[childSelector] = (await client.CSS.getPlatformFontsForNode({ nodeId })).fonts
      }
    }
  }
  const padding = 3
  const screenshot = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
  })
  const page = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const left = Math.max(0, Math.floor(bounds.x - padding))
  const top = Math.max(0, Math.floor(bounds.y - padding))
  const right = Math.min(page.width, Math.ceil(bounds.x + bounds.width + padding))
  const bottom = Math.min(page.height, Math.ceil(bounds.y + bounds.height + padding))
  if (right <= left || bottom <= top)
    throw new Error(`Visual target is outside the captured viewport: ${selector}`)
  const crop = new PNG({ width: right - left, height: bottom - top })
  PNG.bitblt(page, crop, left, top, crop.width, crop.height, 0, 0)
  return { bounds, domHtml: metrics.domHtml, placeholderStyle: metrics.placeholderStyle, inputAnchor, fontChecks: metrics.fontChecks, ancestors: metrics.ancestors, platformFonts, nodes: metrics.nodes, textRuns: metrics.textRuns, extraNodes: metrics.extraNodes, png: PNG.sync.write(crop) }
}

async function focusInput(client, controlId) {
  await evaluate(client, `document.getElementById(${JSON.stringify(`${controlId}-inner`)})?.focus({ preventScroll: true })`)
  await evaluate(client, `(() => {
    let style = document.getElementById('ui5-inputbase-visual-capture-style')
    if (!style) {
      style = document.createElement('style')
      style.id = 'ui5-inputbase-visual-capture-style'
      style.textContent = 'input:focus { caret-color: transparent !important; }'
      document.head.append(style)
    }
  })()`)
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
}

async function captureVisualMatrix(client, side) {
  const result = new Map()
  await evaluate(client, 'document.activeElement?.blur()')
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: 0, y: 0 })
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  for (const density of densities) {
    for (const { id } of states) {
      const key = `control-${density}-${id}`
      const selector = id === 'description'
        ? `#${side}-${density}-${id}`
        : `#${side}-${density}-${id} .sapMInputBaseContentWrapper`
      result.set(key, await readVisualCapture(client, selector))
    }
  }

  for (const density of densities) {
    const controlId = `${side}-${density}-default`
    await focusInput(client, controlId)
    result.set(`focused-${density}`, await readVisualCapture(client, `#${controlId} .sapMInputBaseContentWrapper`))
  }

  for (const density of densities) {
    const controlId = `${side}-${density}-error`
    await focusInput(client, controlId)
    const messageId = `${controlId}-message`
    await waitFor(() => evaluate(client, `(() => {
      const message = document.getElementById(${JSON.stringify(messageId)});
      const rect = message?.getBoundingClientRect();
      return Boolean(rect && rect.width > 0 && rect.height > 0);
    })()`), { timeout: 5_000, description: `${side} ${density} error message` })
    await evaluate(client, 'document.fonts.load("16px SAP-icons", "\\ue1ec")')
    await waitForFonts(client)
    result.set(`error-message-${density}`, await readVisualCapture(client, `#${messageId}`))
  }

  await evaluate(client, 'document.activeElement?.blur()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  return result
}

function comparePixels(sap, vue, key) {
  const errors = []
  const sapPng = PNG.sync.read(sap.png)
  const vuePng = PNG.sync.read(vue.png)
  if (sapPng.width !== vuePng.width || sapPng.height !== vuePng.height) {
    const sameBounds = sap.bounds && vue.bounds
      && Math.abs(sap.bounds.width - vue.bounds.width) <= 0.5
      && Math.abs(sap.bounds.height - vue.bounds.height) <= 1.5
    if (!sameBounds || Math.abs(sapPng.width - vuePng.width) > 2 || Math.abs(sapPng.height - vuePng.height) > 2) {
      errors.push(`capture dimensions differ: SAP ${sapPng.width}x${sapPng.height}, Vue ${vuePng.width}x${vuePng.height}`)
      return { errors, diffPixels: null, pixelRatio: null }
    }
    const width = Math.min(sapPng.width, vuePng.width)
    const height = Math.min(sapPng.height, vuePng.height)
    const sapCrop = new PNG({ width, height })
    const vueCrop = new PNG({ width, height })
    PNG.bitblt(sapPng, sapCrop, Math.floor((sapPng.width - width) / 2), Math.floor((sapPng.height - height) / 2), width, height, 0, 0)
    PNG.bitblt(vuePng, vueCrop, Math.floor((vuePng.width - width) / 2), Math.floor((vuePng.height - height) / 2), width, height, 0, 0)
    return comparePixels({ ...sap, png: PNG.sync.write(sapCrop) }, { ...vue, png: PNG.sync.write(vueCrop) }, key)
  }
  const diff = new PNG({ width: sapPng.width, height: sapPng.height })
  const diffPixels = pixelmatch(sapPng.data, vuePng.data, diff.data, sapPng.width, sapPng.height, { threshold: 0.1 })
  const pixelRatio = diffPixels / (sapPng.width * sapPng.height)
  if (pixelRatio > 0.003)
    errors.push(`pixel difference ${(pixelRatio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`)
  return { errors, diffPixels, pixelRatio, diff: PNG.sync.write(diff), id: key }
}

function compareCapture(sap, vue, id) {
  const errors = []
  const sapInput = sap.metrics.computed.find(node => node.tag === 'INPUT')
  const vueInput = vue.metrics.computed.find(node => node.tag === 'INPUT')
  if (sapInput?.value !== vueInput?.value)
    errors.push(`input value differs: SAP ${JSON.stringify(sapInput?.value)}, Vue ${JSON.stringify(vueInput?.value)}`)
  if (JSON.stringify(sap.metrics.style) !== JSON.stringify(vue.metrics.style))
    errors.push(`computed hover styles differ: ${JSON.stringify({ sap: sap.metrics.style, vue: vue.metrics.style })}`)
  for (const dimension of ['width', 'height']) {
    if (Math.abs(sap.metrics.bounds[dimension] - vue.metrics.bounds[dimension]) > 0.5)
      errors.push(`${dimension} differs: SAP ${sap.metrics.bounds[dimension]}px, Vue ${vue.metrics.bounds[dimension]}px`)
  }

  const sapPng = PNG.sync.read(sap.png)
  const vuePng = PNG.sync.read(vue.png)
  if (sapPng.width !== vuePng.width || sapPng.height !== vuePng.height) {
    errors.push(`capture dimensions differ: SAP ${sapPng.width}x${sapPng.height}, Vue ${vuePng.width}x${vuePng.height}`)
    return { errors, diffPixels: null, pixelRatio: null }
  }

  const diff = new PNG({ width: sapPng.width, height: sapPng.height })
  const diffPixels = pixelmatch(sapPng.data, vuePng.data, diff.data, sapPng.width, sapPng.height, { threshold: 0.1 })
  const pixelRatio = diffPixels / (sapPng.width * sapPng.height)
  if (pixelRatio > 0.003)
    errors.push(`pixel difference ${(pixelRatio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`)
  return { errors, diffPixels, pixelRatio, diff: PNG.sync.write(diff), id }
}

const edgeCandidates = [
  process.env.UI5_BROWSER_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

const tempRoot = await mkdtemp(join(tmpdir(), `ui5-${artifactName}-pixel-profile-`))
const profileDir = join(tempRoot, 'edge-profile')
const failedCaptureDir = join(repoRoot, `.tmp-${artifactName}-pixel-captures-${Date.now()}`)
let edge
let client
let target
let debuggingPort
let failed = false
const captures = new Map()

try {
  edge = spawn(edgePath, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDir}`,
    '--disable-gpu',
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1200,1000',
    '--force-device-scale-factor=1',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })

  const activePortFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const content = await readFile(activePortFile, 'utf8')
    const candidate = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(candidate) && candidate > 0 ? candidate : false
  }, { timeout: 20_000, description: 'Edge remote debugging port' })

  target = await waitFor(async () => {
    const pages = (await CDP.List({ port: debuggingPort })).filter(candidate => candidate.type === 'page')
    return pages.find(candidate => candidate.url === 'about:blank') ?? pages.find(candidate => !candidate.url.startsWith('edge://'))
  }, {
    timeout: 10_000,
    description: 'Edge page target',
  })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.DOM.enable(), client.CSS.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  await client.Page.bringToFront()
  await client.Emulation.setFocusEmulationEnabled({ enabled: true })

  const visualStoryId = inputMode ? 'sap-m-input--visual-parity-matrix' : 'sap-m-inputbase--visual-parity-matrix'
  await navigate(client, `${storybookUrl}/iframe.html?id=${visualStoryId}&viewMode=story`)
  await evaluate(client, `document.open(); document.write(${JSON.stringify(sapReferenceHtml())}); document.close()`)
  await waitFor(() => evaluate(client, 'window.sapInputBaseHoverReferenceReady === true'), {
    timeout: 90_000,
    description: 'SAPUI5 1.153.0 input reference',
  })
  await waitFor(() => evaluate(client, 'getComputedStyle(document.querySelector("#sap-cozy-default-inner")).fontFamily.includes("72")'), {
    description: 'SAP Horizon font',
  })
  await waitForFonts(client)
  if (process.env.UI5_INPUT_DIAGNOSTICS === '1') {
    const placeholder = await evaluate(client, `(() => { const style = getComputedStyle(document.querySelector('#sap-cozy-default-inner'), '::placeholder'); return { color: style.color, opacity: style.opacity, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, lineHeight: style.lineHeight }; })()`)
    console.log(`PLACEHOLDER sap: ${JSON.stringify(placeholder)}`)
  }

  const sapVisualCaptures = await captureVisualMatrix(client, 'sap')
  for (const [key, capture] of sapVisualCaptures)
    captures.set(`sap-visual-${key}`, capture.png)

  const sapCaptures = new Map()
  for (const density of densities) {
    for (const { id } of states) {
      const key = `${density}-${id}`
      const capture = await readCapture(client, key, 'sap')
      captures.set(`sap-${key}`, capture.png)
      sapCaptures.set(key, capture)
    }
  }

  const sapSuggestionCaptures = new Map()
  if (inputMode) {
    await evaluate(client, 'document.getElementById(\'sap-suggestion-fixtures\').style.visibility = \'visible\'')
    await evaluate(client, `(() => {
      window.sapSuggestionPopupIds = ['sap-suggestion-simple', 'sap-suggestion-tabular'].map((id) => {
        return sap.ui.getCore().byId(id)._getSuggestionsPopover().getPopover().getId();
      });
    })()`)
    for (const [index, key] of ['suggestions-list', 'suggestions-table'].entries()) {
      const popupId = await evaluate(client, `window.sapSuggestionPopupIds[${index}]`)
      const selector = `#${popupId}`
      await evaluate(client, `sap.ui.getCore().byId(${JSON.stringify(index === 0 ? 'sap-suggestion-simple' : 'sap-suggestion-tabular')}).showItems()`)
      await waitFor(() => evaluate(client, `(() => { const rect = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return Boolean(rect && rect.width > 0 && rect.height > 0); })()`), {
        timeout: 10_000,
        description: `SAPUI5 ${key} popup geometry`,
      })
      if (process.env.UI5_INPUT_NAVIGATION === '1') {
        await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'ArrowDown', windowsVirtualKeyCode: 40 })
        await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'ArrowDown', windowsVirtualKeyCode: 40 })
      }
      await delay(300)
      await waitForFonts(client)
      const capture = await readVisualCapture(client, selector)
      sapSuggestionCaptures.set(key, capture)
      captures.set(`sap-${key}`, capture.png)
      await evaluate(client, `(() => { sap.ui.getCore().byId(${JSON.stringify(index === 0 ? 'sap-suggestion-simple' : 'sap-suggestion-tabular')})._getSuggestionsPopover().getPopover().close(); return true; })()`)
      await delay(300)
    }
  }

  await client.Page.addScriptToEvaluateOnNewDocument({ source: '(() => { const apply = () => { const root = document.documentElement; if (root && root.lang !== \'de\') root.lang = \'de\'; }; apply(); const observer = new MutationObserver(apply); observer.observe(document, { attributes: true, attributeFilter: [\'lang\'], childList: true, subtree: true }); addEventListener(\'load\', () => observer.disconnect(), { once: true }); })();' })
  await navigate(client, `${storybookUrl}/iframe.html?id=${visualStoryId}&viewMode=story`)
  await waitFor(() => evaluate(client, 'document.documentElement.lang === "de" && Boolean(document.querySelector("#parity-cozy-default-inner"))'), {
    description: 'Vue InputBase visual parity story',
  })
  await waitFor(() => evaluate(client, 'getComputedStyle(document.querySelector("#parity-cozy-default-inner")).fontFamily.includes("72")'), {
    description: 'Vue Horizon font',
  })
  await waitForFonts(client)
  if (process.env.UI5_INPUT_VALUE_DIAGNOSTICS === '1') {
    const inputState = await evaluate(client, `(() => { const input=document.querySelector('#parity-cozy-default-inner');return input&&{value:input.value,placeholder:input.placeholder,type:input.type,className:input.className,rootClassName:input.closest('.sapMInputBase')?.className}; })()`)
    console.log(`INPUT DEFAULT STATE vue: ${JSON.stringify(inputState)}`)
  }
  if (process.env.UI5_INPUT_DIAGNOSTICS === '1') {
    const placeholder = await evaluate(client, `(() => { const style = getComputedStyle(document.querySelector('#parity-cozy-default-inner'), '::placeholder'); return { color: style.color, opacity: style.opacity, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, lineHeight: style.lineHeight }; })()`)
    console.log(`PLACEHOLDER vue: ${JSON.stringify(placeholder)}`)
  }

  const vueVisualCaptures = await captureVisualMatrix(client, 'parity')
  for (const [key, capture] of vueVisualCaptures)
    captures.set(`vue-visual-${key}`, capture.png)

  const vueSuggestionCaptures = new Map()

  const failures = []
  for (const [key, sapCapture] of sapVisualCaptures) {
    const vueCapture = vueVisualCaptures.get(key)
    if (!vueCapture)
      throw new Error(`Missing Vue visual capture: ${key}`)
    const comparison = comparePixels(sapCapture, vueCapture, key)
    if (comparison.errors.length) {
      failures.push({ key, ...comparison })
      if (comparison.diff)
        captures.set(`diff-visual-${key}`, comparison.diff)
      if (process.env.UI5_INPUT_STYLE_DIAGNOSTICS === '1')
        console.log(`VISUAL DIAGNOSTICS ${key}: ${JSON.stringify({ sap: { bounds: sapCapture.bounds, ancestors: sapCapture.ancestors }, vue: { bounds: vueCapture.bounds, ancestors: vueCapture.ancestors } }, null, 2)}`)
    }
    else {
      console.log(`PASS visual ${key}: ${vueCapture.bounds.width}x${vueCapture.bounds.height}px, pixel diff ${(comparison.pixelRatio * 100).toFixed(2)}%`)
    }
  }

  for (const density of densities) {
    for (const { id } of states) {
      const key = `${density}-${id}`
      const vueCapture = await readCapture(client, key, 'parity')
      captures.set(`vue-${key}`, vueCapture.png)
      const comparison = compareCapture(sapCaptures.get(key), vueCapture, key)
      if (process.env.UI5_INPUT_DIAGNOSTICS === '1' && (key === 'cozy-default')) {
        const sapMetrics = sapCaptures.get(key).metrics
        const vueMetrics = vueCapture.metrics
        console.log(`INPUT GEOMETRY ${key}: ${JSON.stringify({ sap: sapMetrics, vue: vueMetrics }, null, 2)}`)
        for (let index = 0; index < Math.min(sapMetrics.computed.length, vueMetrics.computed.length); index++) {
          const sapNode = sapMetrics.computed[index]
          const vueNode = vueMetrics.computed[index]
          const differences = Object.keys(sapNode.values).filter(property => sapNode.values[property] !== vueNode.values[property]).map(property => ({ property, sap: sapNode.values[property], vue: vueNode.values[property] }))
          if (differences.length)
            console.log(`COMPUTED STYLE DIFF ${index} ${sapNode.tag}.${sapNode.className}: ${JSON.stringify(differences)}`)
        }
      }
      if (comparison.errors.length) {
        failures.push({ key, ...comparison })
        if (comparison.diff)
          captures.set(`diff-${key}`, comparison.diff)
      }
      else {
        console.log(`PASS ${key}: CSS exact, ${vueCapture.metrics.bounds.width}x${vueCapture.metrics.bounds.height}px, pixel diff ${(comparison.pixelRatio * 100).toFixed(2)}%`)
      }
    }
  }

  if (inputMode) {
    for (const [key, storyId] of [
      ['suggestions-list', 'sap-m-input--suggestions-open'],
      ['suggestions-table', 'sap-m-input--tabular-suggestions-open'],
    ]) {
      await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
      const selector = 'body .ui5-input-suggestions'
      await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), {
        timeout: 15_000,
        description: `Vue ${key} popup`,
      })
      await waitFor(() => evaluate(client, `(() => { const rect = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return Boolean(rect && rect.width > 0 && rect.height > 0); })()`), {
        timeout: 5_000,
        description: `Vue ${key} popup geometry`,
      })
      if (key === 'suggestions-list') {
        await waitFor(() => evaluate(client, `document.querySelector(${JSON.stringify(selector)} + ' .sapUiPseudoInvisibleText')?.textContent.trim() === 'Objektstatus'`), {
          timeout: 5_000,
          description: `Vue ${key} German object status accessibility text`,
        })
      }
      if (process.env.UI5_INPUT_NAVIGATION === '1') {
        await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'ArrowDown', windowsVirtualKeyCode: 40 })
        await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'ArrowDown', windowsVirtualKeyCode: 40 })
      }
      await delay(300)
      await waitForFonts(client)
      const capture = await readVisualCapture(client, selector)
      vueSuggestionCaptures.set(key, capture)
      captures.set(`vue-${key}`, capture.png)
    }
  }

  for (const [key, sapCapture] of sapSuggestionCaptures) {
    const vueCapture = vueSuggestionCaptures.get(key)
    if (!vueCapture)
      throw new Error(`Missing Vue popup capture: ${key}`)
    const comparison = comparePixels(sapCapture, vueCapture, key)
    const geometryErrors = ['x', 'y', 'width', 'height']
      .filter(dimension => Math.abs(sapCapture.bounds[dimension] - vueCapture.bounds[dimension]) > 0.5)
      .map(dimension => `${dimension} differs: SAP ${sapCapture.bounds[dimension]}px, Vue ${vueCapture.bounds[dimension]}px`)
    comparison.errors.push(...geometryErrors)
    if (comparison.errors.length) {
      failures.push({ key, ...comparison })
      if (comparison.diff)
        captures.set(`diff-${key}`, comparison.diff)
      if (process.env.UI5_INPUT_STYLE_DIAGNOSTICS === '1') {
        const summarize = capture => ({
          bounds: capture.bounds,
          domHtml: capture.domHtml,
          fontChecks: capture.fontChecks,
          platformFonts: capture.platformFonts,
          nodes: capture.nodes.map(({ tag, className, text, x, y, width, height, color, backgroundColor, fontFamily, fontSize, fontWeight, fontStretch, fontStyle, fontKerning, fontFeatureSettings, fontVariationSettings, fontVariant, fontSynthesis, fontOpticalSizing, letterSpacing, wordSpacing, textRendering, fontSmoothing, verticalAlign, whiteSpace, overflowWrap, lineHeight, opacity, padding, margin, borderRadius, boxShadow }) => ({ tag, className, text, x, y, width, height, color, backgroundColor, fontFamily, fontSize, fontWeight, fontStretch, fontStyle, fontKerning, fontFeatureSettings, fontVariationSettings, fontVariant, fontSynthesis, fontOpticalSizing, letterSpacing, wordSpacing, textRendering, fontSmoothing, verticalAlign, whiteSpace, overflowWrap, lineHeight, opacity, padding, margin, borderRadius, boxShadow })),
          textRuns: capture.textRuns,
          extraNodes: capture.extraNodes,
        })
        console.log(`STYLE DIAGNOSTICS ${key}: ${JSON.stringify({ sap: summarize(sapCapture), vue: summarize(vueCapture) }, null, 2)}`)
      }
      if (process.env.UI5_INPUT_DIAGNOSTICS === '1') {
        console.log(`DIAGNOSTICS ${key}: ${JSON.stringify({ sap: { bounds: sapCapture.bounds, placeholderStyle: sapCapture.placeholderStyle, inputAnchor: sapCapture.inputAnchor, fontChecks: sapCapture.fontChecks, ancestors: sapCapture.ancestors, platformFonts: sapCapture.platformFonts, nodes: sapCapture.nodes, extraNodes: sapCapture.extraNodes }, vue: { bounds: vueCapture.bounds, placeholderStyle: vueCapture.placeholderStyle, inputAnchor: vueCapture.inputAnchor, fontChecks: vueCapture.fontChecks, ancestors: vueCapture.ancestors, platformFonts: vueCapture.platformFonts, nodes: vueCapture.nodes, extraNodes: vueCapture.extraNodes } }, null, 2)}`)
      }
    }
    else {
      console.log(`PASS ${key}: ${vueCapture.bounds.width}x${vueCapture.bounds.height}px, pixel diff ${(comparison.pixelRatio * 100).toFixed(2)}%`)
    }
  }

  if (failures.length) {
    failed = true
    await mkdir(failedCaptureDir, { recursive: true })
    for (const [name, data] of captures)
      await writeFile(join(failedCaptureDir, `${name}.png`), data)
    throw new Error(failures.map(({ key, errors }) => `${key}: ${errors.join('; ')}`).join('\n'))
  }

  console.log(`Compared ${densities.length * states.length} SAPUI5 ${inputMode ? 'Input' : 'InputBase'} hover states and ${sapVisualCaptures.size} full visual states across cozy and compact density.`)
}
catch (error) {
  failed = true
  if (captures.size) {
    await mkdir(failedCaptureDir, { recursive: true })
    for (const [name, data] of captures)
      await writeFile(join(failedCaptureDir, `${name}.png`), data)
  }
  throw error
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
  if (edge && edge.exitCode === null) {
    await Promise.race([new Promise(resolveClose => edge.once('close', resolveClose)), delay(3000)])
  }
  const resolvedTempRoot = resolve(tempRoot)
  const tempPrefix = `${resolve(tmpdir())}${sep}`
  // A throw here would replace the run's own error, so report the refusal and fail the process instead.
  const attempts = resolvedTempRoot.startsWith(tempPrefix) ? 10 : 0
  if (!attempts) {
    console.error(`Refusing to remove temporary profile outside the OS temp directory: ${resolvedTempRoot}`)
    process.exitCode = 1
  }
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      await rm(resolvedTempRoot, { recursive: true, force: true })
      break
    }
    catch (error) {
      if (!['EBUSY', 'EPERM', 'ENOTEMPTY'].includes(error?.code) || attempt === attempts - 1)
        console.warn(`Could not fully remove the temporary Edge profile at ${resolvedTempRoot}: ${error.message}`)
      await delay(500)
    }
  }
  if (failed)
    console.error(`Failure captures retained at ${failedCaptureDir}`)
}
