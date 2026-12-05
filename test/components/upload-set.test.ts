import type { Ui5UploadSetItem, Ui5UploadSetItemEvent } from '../../packages/ui5-vue/src/ui5UploadSet'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { splitUi5UploadSetFileName, ui5IconForMimeType, Ui5Uploader, ui5UploadSetEditMaxLength, ui5UploadSetItemIcon, ui5UploadSetItemRestrictions, ui5UploadSetListItemClass, ui5UploadSetTypes, validateUi5UploadSetRename } from '../../packages/ui5-vue/src/ui5UploadSet'
import Ui5UploadSet from '../../packages/ui5-vue/src/Ui5UploadSet.vue'
import { getUi5UploadSetMessage } from '../../packages/ui5-vue/src/ui5UploadSetMessages'
import Ui5UploadSetToolbarPlaceholder from '../../packages/ui5-vue/src/Ui5UploadSetToolbarPlaceholder.vue'

/** A minimal XMLHttpRequest double. */
class FakeXhr {
  static instances: FakeXhr[] = []
  readyState = 0
  status = 0
  response: unknown = ''
  responseXML: Document | null = null
  method = ''
  url = ''
  headers: Array<[string, string]> = []
  body: unknown
  onreadystatechange: (() => void) | null = null
  onabort: (() => void) | null = null
  private progress: Array<(event: ProgressEvent) => void> = []
  upload = { addEventListener: (_type: string, listener: (event: ProgressEvent) => void) => this.progress.push(listener) }
  constructor() {
    FakeXhr.instances.push(this)
  }

  open(method: string, url: string) {
    this.method = method
    this.url = url
    this.readyState = 1
  }

  setRequestHeader(name: string, value: string) {
    this.headers.push([name, value])
  }

  send(body: unknown) {
    this.body = body
  }

  /** Like XMLHttpRequest#abort: readystatechange (DONE) first, then abort. */
  abort() {
    this.readyState = 4
    this.onreadystatechange?.()
    this.onabort?.()
  }

  getAllResponseHeaders() {
    return 'x-id: 7\r\n'
  }

  progressTo(loaded: number, total: number) {
    this.progress.forEach(listener => listener({ loaded, total } as ProgressEvent))
  }

  finish(status: number) {
    this.readyState = 4
    this.status = status
    this.response = 'ok'
    this.onreadystatechange?.()
  }
}

const items: Ui5UploadSetItem[] = [
  { id: 'us-i1', fileName: 'Report.pdf', mediaType: 'application/pdf', url: '/files/report.pdf', uploadState: 'Complete', attributes: [{ title: 'Uploaded By', text: 'Jane' }, { title: 'Size', text: '5 KB' }], statuses: [{ title: 'Approval', text: 'Approved', state: 'Success' }], markers: [{ type: 'Locked' }] },
  { id: 'us-i2', fileName: 'Notes.txt', uploadState: 'Complete', enabledEdit: false },
]
function uploadSet(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
  return mount(Ui5UploadSet, { attachTo: document.body, props: { id: 'us', uploadUrl: '/upload', instantUpload: false, mode: 'None', ...props }, slots })
}
function selectFiles(files: File[]) {
  const input = document.getElementById('us-uploader-fu') as HTMLInputElement
  Object.defineProperty(input, 'files', { configurable: true, value: files })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
async function settle() {
  await nextTick()
  await nextTick()
}

afterEach(() => {
  FakeXhr.instances = []
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('sap.m.upload helpers', () => {
  it('splits file names, picks icons and normalizes types', () => {
    expect(splitUi5UploadSetFileName('a.b.pdf')).toEqual({ name: 'a.b', extension: 'pdf' })
    expect(splitUi5UploadSetFileName('README')).toEqual({ name: 'README', extension: undefined })
    expect(splitUi5UploadSetFileName('x.txt', true).extension).toBe('.txt')
    expect(ui5IconForMimeType('application/PDF')).toBe('sap-icon://pdf-attachment')
    expect(ui5IconForMimeType('foo/bar')).toBe('sap-icon://document')
    expect(ui5UploadSetItemIcon('photo.png', 'image/png')).toBe('sap-icon://card')
    expect(ui5UploadSetItemIcon('a.txt', null)).toBe('sap-icon://document-text')
    expect(ui5UploadSetItemIcon('a.zip', 'application/zip')).toBe('sap-icon://attachment-zip-file')
    expect(ui5UploadSetTypes('PDF,Txt')).toEqual(['pdf', 'txt'])
    // SAPUI5 1.153 computes the last index from List#length, so only the first item differs.
    expect([0, 1, 2].map(ui5UploadSetListItemClass)).toEqual(['sapMUCListFirstItem', 'sapMUCListItem', 'sapMUCListItem'])
    expect(getUi5UploadSetMessage('UPLOAD_SET_DELETE_TEXT', ['a.txt'], 'en')).toBe('Delete \'a.txt\'?')
  })

  it('checks restrictions and rename outcomes like UploadSetItem / UploadSet', () => {
    const file = new File([new Uint8Array(3 * 1048576)], 'big.exe', { type: 'application/x-msdownload' })
    expect(ui5UploadSetItemRestrictions({ fileName: 'big.exe', mediaType: file.type, file }, { fileTypes: ['pdf'], maxFileNameLength: 5, maxFileSize: 2, mediaTypes: ['application/pdf'] })).toEqual({ fileType: true, nameLength: true, size: true, mediaType: true })
    expect(ui5UploadSetItemRestrictions({ fileName: 'a.pdf', mediaType: 'application/pdf' }, { fileTypes: ['pdf'], mediaTypes: [] })).toEqual({ fileType: false, nameLength: false, size: false, mediaType: false })
    const all = [{ id: 'a', fileName: 'a.txt' }, { id: 'b', fileName: 'b.txt' }]
    expect(validateUi5UploadSetRename({ id: 'a', fileName: 'a.txt' }, '  ', all, false).result).toBe('empty')
    expect(validateUi5UploadSetRename({ id: 'a', fileName: 'a.txt' }, 'a', all, false).result).toBe('unchanged')
    expect(validateUi5UploadSetRename({ id: 'a', fileName: 'a.txt' }, 'b', all, false).result).toBe('exists')
    expect(validateUi5UploadSetRename({ id: 'a', fileName: 'a.txt' }, 'b', all, true)).toEqual({ result: 'renamed', fileName: 'b.txt' })
    expect(validateUi5UploadSetRename({ id: 'a', fileName: 'doc', url: '/x' }, 'new.name', all, false).result).toBe('specialCharacter')
    expect(ui5UploadSetEditMaxLength({ fileName: 'a.txt' }, 10)).toBe(6)
    expect(ui5UploadSetEditMaxLength({ fileName: 'doc', url: '/x' }, null)).toBe(40)
  })

  it('uploads, reports progress and completion, and terminates with Ui5Uploader', () => {
    const uploader = new Ui5Uploader({ uploadUrl: '/up', useMultipart: true })
    uploader.createXhr = () => new FakeXhr() as unknown as XMLHttpRequest
    const events: string[] = []
    uploader.attach({ uploadStarted: () => events.push('started'), uploadProgressed: e => events.push(`progress ${e.loaded}/${e.total}`), uploadCompleted: e => events.push(`completed ${e.responseXHR.status}`), uploadAborted: () => events.push('aborted') })
    const item: Ui5UploadSetItem = { id: 'i', fileName: 'a.txt', file: new File(['abc'], 'a.txt') }
    uploader.uploadItem(item, [{ key: 'X-CSRF-Token', text: 't' }])
    const xhr = FakeXhr.instances[0]!
    expect([xhr.method, xhr.url, xhr.headers]).toEqual(['POST', '/up', [['X-CSRF-Token', 't']]])
    expect(((xhr.body as FormData).get('a.txt') as File).name).toBe('a.txt')
    xhr.progressTo(1, 2)
    xhr.finish(201)
    uploader.uploadItem({ ...item, id: 'j' })
    uploader.terminateItem({ ...item, id: 'j' })
    expect(events).toEqual(['started', 'progress 1/2', 'completed 201', 'started', 'aborted'])
  })
})

describe('sap.m.upload.UploadSet', () => {
  it('renders the SAPUI5 1.153 list with the toolbar upload button and the item content', async () => {
    const wrapper = uploadSet({ items })
    await settle()
    const root = document.getElementById('us')!
    expect([...root.classList]).toEqual(['sapMUC', 'sapMUS'])
    expect(document.getElementById('us-drag-drop-area')?.className).toBe('sapMUCDragDropOverlay sapMUCDragDropOverlayHide')
    expect(document.getElementById('us-list')?.classList).toContain('sapMUCList')
    expect(document.getElementById('us-list-listUl')?.getAttribute('aria-describedby')).toBe('us-listRoleDescription')
    const button = document.getElementById('us-uploader-fu_button')!
    expect(button.textContent).toContain('Upload')
    expect(button.querySelector('.sapMBtnInner')?.classList).toContain('sapMBtnTransparent')
    const first = document.getElementById('us-i1-listItem')!
    expect([...first.classList]).toEqual(expect.arrayContaining(['sapMUCItem', 'sapMUCListFirstItem']))
    expect([first.getAttribute('aria-posinset'), first.getAttribute('aria-setsize'), first.getAttribute('draggable')]).toEqual(['1', '2', 'true'])
    expect(document.getElementById('us-i2-listItem')?.classList).toContain('sapMUCListItem')
    expect(document.getElementById('us-i1-fileNameLink')?.getAttribute('href')).toBe('/files/report.pdf')
    expect(first.querySelector('.sapMUCAttrContainer')?.textContent).toContain(' · ')
    expect(first.querySelector('.sapMUSObjectMarkerContainer .sapMUCObjectMarker')).not.toBeNull()
    expect(document.getElementById('us-i1-editButton')?.getAttribute('aria-labelledby')).toBe('us-i1-editInvisibleText')
    expect(document.getElementById('us-i1-editInvisibleText')?.textContent).toBe('Edit file')
    expect(document.getElementById('us-i2-editButton')?.getAttribute('disabled')).toBe('disabled')
    expect(document.getElementById('sap-ui-invisible-us-i1-restartButton')).not.toBeNull()
    expect(document.getElementById('sap-ui-invisible-us-i1-progressBox')).not.toBeNull()
    wrapper.unmount()
  })

  it('shows the IllustratedMessage no data page with the upload button', async () => {
    const wrapper = uploadSet()
    await settle()
    const page = document.querySelector('.sapMUCNoDataPage')!
    expect(page.getAttribute('tabindex')).toBe('0')
    expect(page.querySelector('.sapMTitle')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('No files found.')
    expect(document.getElementById('us-uploadButton')?.getAttribute('aria-describedby')).toBe('us-illustratedMessage-title us-illustratedMessage-description')
    expect(document.getElementById('us-list-after')).toBeNull()
    wrapper.unmount()
  })

  it('adds selected files as incomplete items and uploads them on upload()', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const onBeforeItemAdded = vi.fn()
    const wrapper = uploadSet({ headerFields: [{ key: 'X-CSRF-Token', text: 'abc' }], onBeforeItemAdded })
    await settle()
    selectFiles([new File(['abc'], 'a.txt', { type: 'text/plain' })])
    await settle()
    expect(onBeforeItemAdded).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('afterItemAdded')).toHaveLength(1)
    const added = (wrapper.emitted('update:incompleteItems')!.at(-1)![0] as Ui5UploadSetItem[])[0]!
    expect(added).toMatchObject({ fileName: 'a.txt', uploadState: 'Ready', mediaType: 'text/plain' })
    const listItem = document.getElementById(`${added.id}-listItem`)!
    expect(listItem.querySelector('.sapMUSProgressBox')).not.toBeNull()
    expect(document.getElementById(`${added.id}-stateLabel`)?.textContent).toContain('Pending')

    ;(wrapper.vm as unknown as { upload: () => void }).upload()
    await settle()
    const xhr = FakeXhr.instances[0]!
    expect([xhr.method, xhr.url, xhr.headers]).toEqual(['POST', '/upload', [['X-CSRF-Token', 'abc']]])
    expect(document.getElementById(`${added.id}-terminateButton`)).not.toBeNull()
    xhr.progressTo(1, 4)
    await settle()
    expect(document.getElementById(`${added.id}-progressLabel`)?.textContent).toContain('25%')
    xhr.finish(200)
    await settle()
    expect(wrapper.emitted('uploadCompleted')?.[0]?.[0]).toMatchObject({ status: 200, response: 'ok', headers: 'x-id: 7\r\n' })
    expect((wrapper.emitted('update:items')!.at(-1)![0] as Ui5UploadSetItem[])[0]).toMatchObject({ fileName: 'a.txt', uploadState: 'Complete' })
    expect(document.getElementById(`sap-ui-invisible-${added.id}-progressBox`)).not.toBeNull()
    wrapper.unmount()
  })

  it('does not add an item whose beforeItemAdded is prevented, and reports a too long file name', async () => {
    const wrapper = uploadSet({ maxFileNameLength: 9, onBeforeItemAdded: (event: Ui5UploadSetItemEvent) => event.preventDefault() })
    await settle()
    selectFiles([new File(['x'], 'skip.txt')])
    await settle()
    expect(wrapper.emitted('afterItemAdded')).toBeUndefined()
    // The FileUploader rejects the selection (filenameLengthExceed) and UploadSet reports it with a stand-in item.
    selectFiles([new File(['x'], 'longname.txt')])
    await settle()
    expect(wrapper.emitted('fileNameLengthExceeded')?.[0]?.[0]).toMatchObject({ item: { fileName: 'longname.txt' } })
    wrapper.unmount()
  })

  it('renames an item with F2 / the edit button and validates the new name', async () => {
    const wrapper = uploadSet({ items })
    await settle()
    document.getElementById('us-i1-editButton')!.click()
    await settle()
    const input = document.getElementById('us-i1-fileNameEdit-inner') as HTMLInputElement
    expect(input.value).toBe('Report')
    expect(document.getElementById('us-i1-fileNameEdit-descr')?.textContent).toContain('.pdf')
    expect(document.getElementById('us-i1-okButton')?.textContent).toContain('Rename')
    input.value = 'Notes'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await settle()
    document.getElementById('us-i1-okButton')!.click()
    await settle()
    expect(wrapper.emitted('fileRenamed')?.[0]?.[0]).toMatchObject({ item: { fileName: 'Notes.pdf' } })
    expect(document.getElementById('us-i1-fileNameLink')?.textContent).toContain('Notes.pdf')
    wrapper.unmount()
  })

  it('asks before deleting an item and removes it on Delete', async () => {
    const wrapper = uploadSet({ items })
    await settle()
    document.getElementById('us-i2-deleteButton')!.click()
    await settle()
    expect(wrapper.emitted('removePressed')).toHaveLength(1)
    expect(wrapper.emitted('beforeItemRemoved')).toHaveLength(1)
    const dialog = document.getElementById('us-deleteDialog')!
    expect(dialog.textContent).toContain('Delete \'Notes.txt\'?')
    const deleteButton = [...dialog.querySelectorAll('button')].find(button => button.textContent?.includes('Delete'))!
    deleteButton.click()
    await settle()
    expect(wrapper.emitted('afterItemRemoved')?.[0]?.[0]).toMatchObject({ item: { id: 'us-i2' } })
    expect((wrapper.emitted('update:items')!.at(-1)![0] as Ui5UploadSetItem[]).map(item => item.id)).toEqual(['us-i1'])
    wrapper.unmount()
  })

  it('puts the upload button at the toolbar placeholder of a custom toolbar', async () => {
    const wrapper = uploadSet({}, { toolbarContent: () => [h('span', { id: 'own-title' }, 'Files'), h(Ui5UploadSetToolbarPlaceholder), h('span', { id: 'own-end' }, 'End')] })
    await settle()
    const toolbar = document.getElementById('us-toolbar')!
    const ids = [...toolbar.children].map(child => child.id || child.className)
    expect(ids.indexOf('own-title')).toBeLessThan(ids.indexOf('us-uploader'))
    expect(ids.indexOf('us-uploader')).toBeLessThan(ids.indexOf('own-end'))
    wrapper.unmount()
  })
})
