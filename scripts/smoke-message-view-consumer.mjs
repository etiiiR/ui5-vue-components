/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { JSDOM } from 'jsdom'

const root = path.resolve(import.meta.dirname, '..')
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-message-view-consumer-'))
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
let mounted
try {
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(root, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await writeFile(path.join(temporary, 'consumer.ts'), `
import { Ui5MessageView, ui5MessageViewMetadata } from '@ui5-vue/components'
import type { Ui5MessageViewProps, Ui5MessageViewPublicApi } from '@ui5-vue/components'
const props: Ui5MessageViewProps = { visible: true, busyIndicatorSize: 'Small', fieldGroupIds: 'form', asyncDescriptionHandler: null, items: [{ id: 'a', title: 'Error' }] }
declare const api: Ui5MessageViewPublicApi
api.setGroupItems(true).setShowDetailsPageHeader(false).setFieldGroupIds('form')
api.bindItems('/messages').unbindItems()
api.attachItemSelect(event => { const id: string = event.getSource().getId(); void id })
api.setAsyncDescriptionHandler(null).setAsyncURLHandler(null)
// @ts-expect-error SAP boolean properties reject strings.
const invalid: Ui5MessageViewProps = { groupItems: 'invalid' }
void [Ui5MessageView, props, ui5MessageViewMetadata, invalid]
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, types: [] }, include: ['consumer.ts'] }))
  await promisify(execFile)(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(temporary, 'tsconfig.json')], { cwd: root })
  for (const name of globals)
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  const { nextTick, createApp, h, ref } = await import('vue')
  const { Ui5MessageView, JsonModel, ui5MessageViewMetadata } = await import(pathToFileURL(path.join(root, 'dist/index.js')).href)
  const control = ref()
  const app = createApp({ setup: () => () => h(Ui5MessageView, { ref: control, id: 'consumer-messages' }) })
  app.mount(document.querySelector('#app'))
  mounted = { unmount: () => app.unmount() }
  await nextTick()
  const api = control.value
  assert.equal(ui5MessageViewMetadata.getName(), 'sap.m.MessageView')
  assert.equal(typeof api.getAsyncDescriptionHandler(), 'function')
  assert.equal(api.getAsyncURLHandler(), null)
  api.setModel(new JsonModel({ messages: [{ id: 'a', type: 'Error', title: 'Error', description: 'Error details' }, { id: 'b', type: 'Warning', title: 'Warning', description: 'Warning details' }] }))
  api.bindItems('/messages')
  await nextTick()
  assert.equal(document.querySelectorAll('.sapMMsgViewItem').length, 2)
  api.setMessageTypeFilter('warning')
  await nextTick()
  document.querySelector('.sapMMsgViewItem .sapMLIBImgNav').click()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(api.getSelectedItem().id, 'b')
  assert.equal(document.querySelector('.sapMMsgViewDescriptionText').textContent, 'Warning details')
  assert.equal(document.querySelector('#consumer-messages').getAttribute('aria-label'), 'Messages')
  api.navigateBack()
  api.setVisible(false)
  await nextTick()
  assert.equal(document.querySelector('#consumer-messages'), null)
  api.setVisible(true)
  await nextTick()
  assert.ok(document.querySelector('#consumer-messages'))
  const css = await readFile(path.join(root, 'dist/style.css'), 'utf8')
  assert.match(css, /\.sapMMsgView/)
  console.log('MessageView package consumer: declarations, exports, bindings, selection, navigation, visibility, ARIA and CSS passed.')
}
finally {
  mounted?.unmount()
  dom.window.close()
  for (const name of globals) {
    const descriptor = previous.get(name)
    if (descriptor)
      Object.defineProperty(globalThis, name, descriptor)
    else
      Reflect.deleteProperty(globalThis, name)
  }
  if (path.dirname(temporary) === path.resolve(tmpdir()) && path.basename(temporary).startsWith('ui5-message-view-consumer-'))
    await rm(temporary, { recursive: true, force: true })
}
