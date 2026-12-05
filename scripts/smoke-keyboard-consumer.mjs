/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

// Exercise the shipped entry point, including the popup and table event wiring.
const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true })
for (const name of ['window', 'document', 'Element', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLButtonElement', 'HTMLAnchorElement', 'SVGElement', 'Node', 'Event', 'KeyboardEvent', 'MouseEvent', 'MutationObserver', 'getComputedStyle', 'navigator', 'requestAnimationFrame', 'cancelAnimationFrame'])
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })

globalThis.CSS = { escape: value => String(value).replace(/[^\w-]/g, character => `\\${character}`) }

const { createApp, h, nextTick, ref } = await import('vue')
const { Ui5GridTable, Ui5VariantManagement } = await import('../dist/index.js')
const grid = ref(null)
const variants = ref(null)
const saves = []
const app = createApp({
  setup: () => () => h('div', [
    h(Ui5GridTable, { ref: grid, id: 'consumer-grid', visibleRowCount: 2, fixedColumnCount: 2, selectionMode: 'MultiToggle', rows: [{ a: 'A', b: 'B', c: 'C' }], columnDefinitions: ['a', 'b', 'c'].map(property => ({ property, label: property, width: '100px' })) }),
    h(Ui5VariantManagement, { ref: variants, id: 'consumer-variants', selectedKey: 'personal', modified: true, items: [{ key: 'standard', title: 'Standard' }, { key: 'personal', title: 'Personal', changeable: true }], onSave: event => saves.push(event.parameters) }),
  ]),
})
app.config.errorHandler = (error) => {
  throw error
}
app.config.warnHandler = (message) => {
  throw new Error(message)
}
function key(element, name, modifiers = {}) {
  assert.ok(element, `keyboard target for ${name} exists`)
  const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...modifiers })
  element.dispatchEvent(event)
  return event
}
async function settle() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}
try {
  app.mount('#app')
  await settle()
  const header = document.querySelector('#consumer-grid .sapUiTableRowSelectionHeaderCell')
  assert.equal(key(header, 'a', { ctrlKey: true }).defaultPrevented, true)
  assert.deepEqual(grid.value.getSelectedIndices(), [0])
  key(header, 'a', { ctrlKey: true, shiftKey: true })
  assert.deepEqual(grid.value.getSelectedIndices(), [])
  const first = document.querySelector('#consumer-grid .sapUiTableDataCell[data-ui5-column-index="0"]')
  key(first, 'End')
  assert.equal(document.activeElement.dataset.ui5ColumnIndex, '1')
  variants.value.open()
  await settle()
  assert.equal(document.querySelectorAll('.sapMVarMngmtPopover [role="option"][tabindex="0"]').length, 1)
  key(document.activeElement, 'Home')
  assert.equal(document.activeElement.dataset.variantKey, 'standard')
  key(document.activeElement, 's', { ctrlKey: true, metaKey: true })
  assert.equal(variants.value.isOpen(), false)
  assert.equal(saves[0].overwrite, true)
  variants.value.openSaveAsDialog()
  await settle()
  const name = document.getElementById('consumer-variants-save-as-name-inner')
  name.value = 'New view'
  name.dispatchEvent(new Event('input', { bubbles: true }))
  key(name, 'Enter')
  await settle()
  assert.equal(saves[1].name, 'New view')
  assert.equal(saves[1].overwrite, false)
  console.log('Packaged GridTable and VariantManagement keyboard consumer checks passed.')
}
finally {
  app.unmount()
  dom.window.close()
}
