/* eslint unused-imports/no-unused-vars: off */
/**
 * Makes every focus ring of the Modern Horizon theme follow the rounded corners of its control.
 *
 * SAP draws most focus rings with an absolutely positioned ::before/::after element that has its own hard-coded
 * border-radius (for example 0.3125rem on a button) and a small inset. That only looks right with the radii of
 * the SAP themes: on a control with a larger radius the ring has sharper corners than the control and does not sit
 * on its edge. This script reads the focus rules of the pinned OpenUI5 styles and writes one override per rule
 * to src/styles/themes/sap_modern_horizon.focus.css: the ring inherits the radius of the control it belongs to and,
 * where SAP insets it by at most 2px, lies exactly on the control's edge. Rings of wrapper elements that have no radius of
 * their own get the fixed radius --ui5mh-focus-radius.
 *
 * The overrides are not scoped to the theme class: many SAP selectors already start with `html` or an ancestor class, and the
 * theme stylesheet is only injected while Modern Horizon is active (as the last element of <head>), so a rule with the same
 * selector wins.
 *
 * Rings that are plain `outline` declarations need no override: browsers draw an outline along the border-radius
 * of its element.
 *
 * Usage: node scripts/generate-modern-horizon-focus.mjs after refreshing the OpenUI5 Horizon assets.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { openUi5Version } from './openui5-message-bundles.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const target = join(root, 'src', 'styles', 'themes', 'sap_modern_horizon.focus.css')

/** Splits a selector list at the commas that are not inside parentheses, such as :is(a, b). */
function splitSelectors(list) {
  const parts = []
  let depth = 0
  let current = ''
  for (const char of list) {
    if (char === '(')
      depth++
    if (char === ')')
      depth--
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    }
    else {
      current += char
    }
  }
  if (current.trim())
    parts.push(current.trim())
  return parts
}

/** True if every inset value of the declaration block is 0 to 2px, so the ring can sit on the edge. */
function hasSmallInset(body) {
  const values = []
  for (const match of body.matchAll(/(?:^|;)\s*(?:left|top|right|bottom|inset)\s*:\s*([^;]+)/g))
    values.push(...match[1].trim().split(/\s+/))
  return values.length > 0 && values.every(value => /^(?:0|0?\.0625rem|0?\.125rem|1px|2px)$/.test(value))
}

/**
 * Controls whose host element has the visible rounded corners of the control itself: the ring inherits that radius.
 * The host of every other ring is a wrapper without a radius of its own (a checkbox with its label, a list row), so
 * inheriting would give square corners; those rings get a fixed radius instead.
 */
const hasOwnRadius = /sapMBtn|sapMGT|sapMTile|sapMToken|sapFCard|sapMDialog|sapMSegB/

/** Checkbox and radio button rings wrap the label tightly, so they sit 2px outside of the control. */
const outwardRing = /sapMCb|sapMRb/

const selectors = new Map()
const source = join(root, 'assets', 'openui5-horizon', 'sap_horizon.css')
const css = (await readFile(source, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
for (const [, list, body] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
  if (!/Focus(?:Color|Width|Style)/.test(body) || !/(?:^|;)\s*(?:border|outline)\s*:/.test(body))
    continue
  if (/border-radius\s*:[^;]*!important/.test(body))
    continue
  for (const selector of splitSelectors(list)) {
    if (!/::?(?:before|after)\s*$/.test(selector))
      continue
    const radius = hasOwnRadius.test(selector) ? 'inherit' : 'var(--ui5mh-focus-radius, 0.5rem)'
    const inset = outwardRing.test(selector) ? '-0.125rem' : '0'
    const declarations = hasSmallInset(body) ? `inset: ${inset}; border-radius: ${radius};` : `border-radius: ${radius};`
    const previous = selectors.get(selector)
    selectors.set(selector, previous && previous.includes('inset') ? previous : declarations)
  }
}

const header = `/*! Modified from OpenUI5 ${openUi5Version} Horizon focus selectors (Apache-2.0). See OPENUI5-LICENSE.txt.
    Run scripts/generate-modern-horizon-focus.mjs to regenerate. */\n`
const rules = [...selectors].map(([selector, declarations]) => `${selector} {\n  ${declarations.replaceAll('; ', ';\n  ')}\n}`)
await writeFile(target, `${header}${rules.join('\n')}\n`)
process.stdout.write(`Wrote ${rules.length} focus ring rules to ${target}\n`)
