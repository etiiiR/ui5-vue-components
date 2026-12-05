/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const packageRoot = path.resolve(import.meta.dirname, '..')
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'PointerEvent', 'MutationObserver', 'ResizeObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'CSS']
const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const dom = new JSDOM('<div id="consumer"></div>', { url: 'http://localhost', pretendToBeVisual: true })
dom.window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
dom.window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
try {
  for (const name of globals) {
    if (dom.window[name] !== undefined)
      Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  }

  const { createApp, h, nextTick, ref } = await import('vue')
  const library = await import(pathToFileURL(path.join(packageRoot, 'dist/index.js')).href)
  const modelValue = ref('Oct 19, 2026 - Oct 24, 2026')
  const api = ref()
  const changes = []
  const app = createApp({
    render: () => h(library.Ui5DateRangeSelection, {
      'id': 'consumer-date-range',
      'locale': 'en-US',
      'modelValue': modelValue.value,
      'onUpdate:modelValue': value => modelValue.value = value,
      'ref': api,
    }),
  })
  app.mount(dom.window.document.querySelector('#consumer'))
  await nextTick()

  assert.equal(library.ui5DateRangeSelectionMetadata.getName(), 'sap.m.DateRangeSelection')
  assert.equal(api.value.getDateValue().getDate(), 19)
  api.value.attachChange(event => changes.push(event.getParameter('value')))

  dom.window.document.querySelector('.ui5-date-range-selection-trigger').click()
  await nextTick()
  assert.ok(dom.window.document.querySelector('.ui5-vue-date-range-selection-popup'), 'the packaged range picker opens')

  dom.window.document.querySelector('.ui5-vue-date-range-selection-popup [data-date="2026-10-20"]').click()
  await nextTick()
  assert.ok(dom.window.document.querySelector('.ui5-vue-date-range-selection-popup'), 'the first date keeps the picker open')
  assert.equal(modelValue.value, 'Oct 19, 2026 - Oct 24, 2026')

  dom.window.document.querySelector('.ui5-vue-date-range-selection-popup [data-date="2026-10-25"]').click()
  await nextTick()
  assert.equal(modelValue.value, 'Oct 20, 2026 - Oct 25, 2026')
  assert.equal(api.value.getDateValue().getDate(), 20)
  assert.equal(api.value.getSecondDateValue().getDate(), 25)
  assert.deepEqual(changes, ['Oct 20, 2026 - Oct 25, 2026'])
  assert.equal(dom.window.document.querySelector('.ui5-vue-date-range-selection-popup'), null, 'the completed range closes the picker')
  assert.equal(dom.window.document.activeElement, dom.window.document.querySelector('#consumer-date-range input'), 'focus returns to the range input')

  app.unmount()
  console.log('DateRangeSelection package consumer: metadata, range binding, two-date interaction, change event, popup close, and focus restoration passed.')
}
finally {
  dom.window.close()
  for (const name of globals) {
    const descriptor = previous.get(name)
    if (descriptor)
      Object.defineProperty(globalThis, name, descriptor)
    else
      Reflect.deleteProperty(globalThis, name)
  }
}
