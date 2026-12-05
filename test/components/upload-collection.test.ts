import type { Ui5UploadCollectionChangeEvent, Ui5UploadCollectionItem } from '../../packages/ui5-vue/src/ui5UploadCollection'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { splitUi5UploadCollectionFilename, ui5UploadCollectionIcon, ui5UploadCollectionListItemClass, validateUi5UploadCollectionRename } from '../../packages/ui5-vue/src/ui5UploadCollection'
import Ui5UploadCollection from '../../packages/ui5-vue/src/Ui5UploadCollection.vue'

class FakeXhr {
  static instances: FakeXhr[] = []
  readyState = 0
  status = 0
  response: unknown = ''
  responseXML: Document | null = null
  headers: Array<[string, string]> = []
  url = ''
  body: unknown
  aborted = false
  onreadystatechange: (() => void) | null = null
  upload = { addEventListener: () => {} }
  constructor() {
    FakeXhr.instances.push(this)
  }

  open(_method: string, url: string) {
    this.url = url
    this.readyState = 1
  }

  setRequestHeader(name: string, value: string) {
    this.headers.push([name, value])
  }

  send(body: unknown) {
    this.body = body
  }

  abort() {
    this.aborted = true
  }

  getAllResponseHeaders() {
    return ''
  }

  finish(status: number) {
    this.readyState = 4
    this.status = status
    this.response = 'done'
    this.onreadystatechange?.()
  }
}

const items: Ui5UploadCollectionItem[] = [
  { id: 'uc-i1', documentId: 'd1', fileName: 'Report.pdf', url: '/r.pdf', attributes: [{ title: 'By', text: 'Jane' }, { title: 'Size', text: '5 KB' }], markers: [{ type: 'Locked' }] },
  { id: 'uc-i2', documentId: 'd2', fileName: 'Notes.txt', enableEdit: false },
]
function collection(props: Record<string, unknown> = {}) {
  return mount(Ui5UploadCollection, { attachTo: document.body, props: { id: 'uc', uploadUrl: '/upload', ...props } })
}
function selectFiles(files: File[]) {
  const input = document.querySelector('#uc-toolbar input[type=file]') as HTMLInputElement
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

describe('sap.m.UploadCollection helpers', () => {
  it('splits names, picks icons, list classes and rename outcomes', () => {
    expect(splitUi5UploadCollectionFilename('a.b.pdf')).toEqual({ name: 'a.b', extension: '.pdf' })
    expect(splitUi5UploadCollectionFilename('README')).toEqual({ name: 'README', extension: '' })
    expect(ui5UploadCollectionIcon('photo.JPG')).toBe('sap-icon://card')
    expect(ui5UploadCollectionIcon('x.pptx')).toBe('sap-icon://ppt-attachment')
    expect([[0, 1], [0, 3], [1, 3], [2, 3]].map(([index, count]) => ui5UploadCollectionListItemClass(index!, count!))).toEqual(['sapMUCListSingleItem', 'sapMUCListFirstItem', 'sapMUCListItem', 'sapMUCListLastItem'])
    const all = [{ id: 'a', fileName: 'a.txt' }, { id: 'b', fileName: 'b.txt' }]
    expect(validateUi5UploadCollectionRename(all[0]!, ' ', all, false).result).toBe('empty')
    expect(validateUi5UploadCollectionRename(all[0]!, 'b', all, false).result).toBe('exists')
    expect(validateUi5UploadCollectionRename(all[0]!, 'a', all, false).result).toBe('unchanged')
    expect(validateUi5UploadCollectionRename(all[0]!, 'c', all, false)).toEqual({ result: 'renamed', fileName: 'c.txt' })
  })
})

describe('sap.m.UploadCollection', () => {
  it('renders the SAPUI5 1.153 attachments list', async () => {
    const wrapper = collection({ items })
    await settle()
    expect(document.getElementById('uc')?.className).toBe('sapMUC')
    expect(document.getElementById('uc-numberOfAttachmentsTitle')?.textContent).toContain('Attachments (2)')
    expect(document.getElementById('uc-list-listUl')?.getAttribute('aria-labelledby')).toBe('uc-numberOfAttachmentsTitle')
    expect(document.getElementById('uc-listRoleDescription')?.textContent).toContain('F2')
    const first = document.getElementById('uc-i1-cli')!
    expect([...first.classList]).toEqual(expect.arrayContaining(['sapMUCItem', 'sapMUCListFirstItem']))
    expect(document.getElementById('uc-i2-cli')?.classList).toContain('sapMUCListLastItem')
    const icon = document.getElementById('uc-i1-ia_iconHL')!
    expect([icon.getAttribute('role'), icon.getAttribute('tabindex'), icon.getAttribute('aria-label')]).toEqual(['button', '0', 'Report.pdf'])
    expect(document.getElementById('uc-i2-ia_iconHL')?.classList).toContain('sapMUCItemIconInactive')
    expect(first.querySelector('.sapMUCAttrContainer')?.getAttribute('tabindex')).toBe('-1')
    expect([...document.getElementById('uc-i1-editButton')!.classList]).toEqual(expect.arrayContaining(['sapMUCEditBtn', 'sapMUCFirstButton']))
    expect(document.getElementById('uc-i1-deleteButton')?.classList).not.toContain('sapMUCFirstButton')
    expect(document.getElementById('uc-i2-editButton')?.getAttribute('disabled')).toBe('disabled')
    wrapper.unmount()
  })

  it('shows the no data page with or without the description', async () => {
    const wrapper = collection()
    await settle()
    expect(document.getElementById('uc-no-data-text')?.textContent).toBe('No files found.')
    expect(document.getElementById('uc-no-data-description')).not.toBeNull()
    await wrapper.setProps({ uploadEnabled: false })
    expect(document.getElementById('uc-no-data-description')).toBeNull()
    expect(document.getElementById('uc-list-after')).not.toBeNull()
    wrapper.unmount()
  })

  it('lets the change handler add header parameters before the instant upload', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const onChange = vi.fn((event: Ui5UploadCollectionChangeEvent) => event.addHeaderParameter({ name: 'x-csrf-token', value: 'tok' }))
    const onBeforeUploadStarts = vi.fn((event: { addHeaderParameter?: (p: { name: string, value: string }) => void }) => event.addHeaderParameter?.({ name: 'slug', value: 'a.txt' }))
    const wrapper = collection({ headerParameters: [{ name: 'x-app', value: '1' }], onChange, onBeforeUploadStarts })
    await settle()
    selectFiles([new File(['abc'], 'a.txt')])
    await settle()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.sapMUCloadingIcon')).not.toBeNull()
    const xhr = FakeXhr.instances[0]!
    const names = xhr.headers.map(([name]) => name)
    expect(names).toEqual(expect.arrayContaining(['x-app', 'x-csrf-token', 'accept-language', 'slug']))
    expect(names.some(name => name.startsWith('requestId'))).toBe(true)
    xhr.finish(201)
    await settle()
    expect(wrapper.emitted('uploadComplete')?.[0]?.[0]).toMatchObject({ status: 201, files: [{ fileName: 'a.txt', status: 201 }] })
    expect(document.querySelector('.sapMUCloadingIcon')).toBeNull()
    wrapper.unmount()
  })

  it('keeps pending files until upload()', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const wrapper = collection({ instantUpload: false })
    await settle()
    expect(document.querySelector('#uc-toolbar .sapUiFupButtonOnly')?.textContent).toContain('Add')
    selectFiles([new File(['abc'], 'a.txt')])
    await settle()
    expect(FakeXhr.instances).toHaveLength(0)
    expect(document.getElementById('uc-numberOfAttachmentsTitle')?.textContent).toContain('Attachments (1)')
    ;(wrapper.vm as unknown as { upload: () => void }).upload()
    expect(FakeXhr.instances).toHaveLength(1)
    wrapper.unmount()
  })

  it('renames and deletes items', async () => {
    const wrapper = collection({ items })
    await settle()
    document.getElementById('uc-i1-editButton')!.click()
    await settle()
    const input = document.getElementById('uc-i1-ta_editFileName-inner') as HTMLInputElement
    expect(input.value).toBe('Report')
    input.value = 'Summary'
    document.getElementById('uc-i1-okButton')!.click()
    await settle()
    expect(wrapper.emitted('fileRenamed')?.[0]?.[0]).toMatchObject({ documentId: 'd1', fileName: 'Summary.pdf' })
    document.getElementById('uc-i2-deleteButton')!.click()
    await settle()
    const dialog = document.getElementById('uc-deleteDialog')!
    expect(dialog.textContent).toContain('Are you sure you want to delete \'Notes.txt\'?')
    ;[...dialog.querySelectorAll('button')].find(button => button.textContent?.includes('OK'))!.click()
    await settle()
    expect(wrapper.emitted('fileDeleted')?.[0]?.[0]).toMatchObject({ documentId: 'd2' })
    expect(document.getElementById('uc-i2-cli')).toBeNull()
    wrapper.unmount()
  })
})
