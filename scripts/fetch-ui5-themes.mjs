/**
 * Refresh the OpenUI5 compatibility rules and icon assets used by this Vue package.
 * Run with Node from the Vue UI5 repository. The generated files are tracked so
 * building the package does not require network access.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'

const version = '1.153.0'
const origin = `https://sdk.openui5.org/${version}/resources/`
const destination = resolve(import.meta.dirname, '../assets/openui5-horizon')
const themes = ['sap_horizon', 'sap_horizon_dark', 'sap_horizon_hcb', 'sap_horizon_hcw']
const libraries = ['sap/ui/core', 'sap/ui/unified', 'sap/m', 'sap/ui/layout', 'sap/f', 'sap/uxap', 'sap/ui/table', 'sap/tnt', 'sap/ui/mdc']

const images = [
  'sap/ui/core/themes/base/img/Busy.gif',
  'sap/ui/unified/themes/base/img/ColorPicker/Alphaslider_BG.png',
  'sap/ui/unified/themes/base/img/ColorPicker/ColorBar.png',
  'sap/ui/unified/themes/base/img/ColorPicker/GradientBox.png',
  'sap/ui/unified/themes/base/img/ColorPicker/Swatch_BG.png',
]
const fonts = [
  'sap/ui/core/themes/sap_horizon/fonts/SAP-icons.woff2',
  'sap/tnt/themes/base/fonts/SAP-icons-TNT.woff2',
]

async function download(path) {
  const response = await fetch(new URL(path, origin), { redirect: 'error' })
  if (!response.ok)
    throw new Error(`OpenUI5 ${version} returned ${response.status} for ${path}`)
  return response
}

async function stylesheet(library, theme) {
  const input = `${library}/themes/${theme}/library.css`
  const source = await (await download(input)).text()
  if (!source.startsWith('/*!') || !source.slice(0, 550).includes('Licensed under the Apache License'))
    throw new Error(`Missing OpenUI5 license header in ${input}`)

  // Vue uses the CSS declarations directly, without UI5's encoded theme-loader data.
  // Text typefaces are supplied by the host or use the stack's system fallbacks.
  const css = source.split('/* Inline theming parameters */')[0]
    .replace(/@font-face\s*\{[^}]*\}/g, '')
    .replace(/--sapFontUrl_[\w-]+\s*:\s*url\([^)]*\);?/g, '')
    .replace(/\.\.\/base\/img\/(?:ColorPicker\/)?([\w.-]+)/g, './images/$1')
    // These upstream Less artifacts produce invalid selectors or media queries in strict CSS parsers.
    .replace(/\.mixin-(?:standard|small)-(?:background|shadow)-animation-frames \d+%(?:,\.mixin-(?:standard|small)-(?:background|shadow)-animation-frames \d+%)*\{[^}]*\}/g, '')
    .replace(/@media \(min-height:var\(--_sap_m_Bar_MinHeightForHeader\)\)\{[^{}]*\{[^{}]*\}\}/g, '')
    .replace(/\.sapUxAPObjectPageLayout:not\(\.sapUxAPObjectPageLayoutNoAnchorBar\) \.sapUxAPObjectPageNavigation:not\(:empty\)::after\.sapUxAPObjectPageHeaderStickied\{[^}]*\}/g, '')
    .replace(/(?:html\.sap-desktop )?\.sapMObjStatusActive:focus(?:-visible)?\.sapMObjStatusInverted \.sapMObjStatusLink::after \.sapMObjStatusIcon>\.sapUiIcon\{[^}]*\}/g, '')
    .trim()
  return `/*! Modified from OpenUI5 ${version}: ${input}. See OPENUI5-LICENSE.txt. */\n${css}`
}

await Promise.all(['images', 'fonts'].map(directory => mkdir(join(destination, directory), { recursive: true })))
await Promise.all([
  ...images.map(async input => writeFile(join(destination, 'images', basename(input)), new Uint8Array(await (await download(input)).arrayBuffer()))),
  ...fonts.map(async (input) => {
    const data = new Uint8Array(await (await download(input)).arrayBuffer())
    if (String.fromCharCode(...data.subarray(0, 4)) !== 'wOF2')
      throw new Error(`Expected a WOFF2 font at ${input}`)
    await writeFile(join(destination, 'fonts', basename(input)), data)
  }),
  ...themes.map(async (theme) => {
    const styles = await Promise.all(libraries.map(library => stylesheet(library, theme)))
    await writeFile(join(destination, `${theme}.css`), `${styles.join('\n')}\n`)
  }),
])
