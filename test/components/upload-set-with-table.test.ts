import type { Ui5UploadItem } from '../../packages/ui5-vue/src/ui5UploadSetwithTable'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5ActionsPlaceholder from '../../packages/ui5-vue/src/Ui5ActionsPlaceholder.vue'
import { assertUi5FileNameValidationConfig, isUi5FileSizeWithinPreviewLimit, ui5FileNameValidationCharacters, ui5FilePreviewKind, Ui5UploaderTableItem, ui5UploadItemForRow, ui5UploadSetwithTableFileSize, ui5UploadSetwithTableIcon, ui5UploadSetwithTableRenameMaxLength, validateUi5UploadSetwithTableName } from '../../packages/ui5-vue/src/ui5UploadSetwithTable'
import Ui5UploadSetwithTable from '../../packages/ui5-vue/src/Ui5UploadSetwithTable.vue'

class FakeXhr {
  static instances: FakeXhr[] = []
  readyState = 0
  status = 0
  response: unknown = ''
  responseText = ''
  responseXML: Document | null = null
  method = ''
  url = ''
  headers: Array<[string, string]> = []
  body: unknown
  onreadystatechange: (() => void) | null = null
  onabort: (() => void) | null = null
  upload = { addEventListener: () => {} }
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

  abort() {
    this.readyState = 4
    this.onreadystatechange?.()
    this.onabort?.()
  }

  getAllResponseHeaders() {
    return ''
  }

  finish(status: number, text: string) {
    this.readyState = 4
    this.status = status
    this.responseText = text
    this.onreadystatechange?.()
  }
}

const rowConfiguration = { fileNamePath: 'fileName', mediaTypePath: 'mediaType', urlPath: 'url', fileSizePath: 'size' }
function plugin(props: Record<string, unknown> = {}) {
  return mount(Ui5UploadSetwithTable, {
    attachTo: document.body,
    props: { uploadUrl: '/upload', rowConfiguration, ...props },
    slots: {
      default: ({ noData, dropTarget }: { noData: unknown, dropTarget: Record<string, unknown> }) => h('div', { id: 'table', ...dropTarget }, [h('div', { id: 'toolbar' }, [h(Ui5ActionsPlaceholder, { placeholderFor: 'UploadButtonPlaceholder' })]), h('div', { id: 'no-data' }, [noData as never])]),
    },
  })
}
function selectFiles(files: File[]) {
  const input = document.querySelector('#toolbar input[type=file]') as HTMLInputElement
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

describe('sap.m.plugins.UploadSetwithTable helpers', () => {
  it('picks icons, formats sizes and maps rows with the row configuration', () => {
    expect(ui5UploadSetwithTableIcon('image/png', 'a.png')).toBe('sap-icon://attachment-photo')
    expect(ui5UploadSetwithTableIcon(null, 'a.xlsx')).toBe('sap-icon://excel-attachment')
    expect(ui5UploadSetwithTableFileSize(2048)).toBe('2.00 KB')
    expect(ui5UploadSetwithTableFileSize(5 * 1048576)).toBe('5.00 MB')
    expect(ui5UploadSetwithTableFileSize('n/a')).toBe('n/a')
    expect(ui5UploadItemForRow({ fileName: 'a.pdf', mediaType: 'application/pdf', url: '/a', size: 10, previewable: 'yes' }, { ...rowConfiguration, previewablePath: 'previewable' }, 'x')).toMatchObject({ fileName: 'a.pdf', mediaType: 'application/pdf', url: '/a', fileSize: 10, previewable: true })
    expect(ui5UploadItemForRow({ doc: { name: 'n.txt' } }, { fileNamePath: 'doc/name' }, 'y').fileName).toBe('n.txt')
  })

  it('validates file name configurations and rename values like SAPUI5', () => {
    expect(() => assertUi5FileNameValidationConfig({ mode: 'include' })).toThrow('Missing: characters')
    expect(() => assertUi5FileNameValidationConfig({ mode: 'bad', characters: '' })).toThrow('mode must be one of')
    expect(ui5FileNameValidationCharacters(null)).toBe('\\:/*?"<>|[]{}@#$')
    expect(ui5FileNameValidationCharacters({ mode: 'include', characters: '!:' })).toBe('\\:/*?"<>|[]{}@#$!')
    expect(ui5FileNameValidationCharacters({ mode: 'exclude', characters: '@#' })).toBe('\\:/*?"<>|[]{}$')
    expect(ui5FileNameValidationCharacters({ mode: 'override', characters: '%' })).toBe('%')
    expect(validateUi5UploadSetwithTableName('  ', false, null)).toEqual({ state: 'Error', key: 'empty' })
    expect(validateUi5UploadSetwithTableName('a.b', true, null)).toEqual({ state: 'Error', key: 'dot', characters: '.' })
    expect(validateUi5UploadSetwithTableName('a?b', false, null).state).toBe('Error')
    expect(validateUi5UploadSetwithTableName('report', false, null)).toEqual({ state: 'None' })
    expect(ui5UploadSetwithTableRenameMaxLength({ fileName: 'a.pdf' }, 10)).toBe(6)
  })

  it('decides the preview page like FilePreviewDialog', () => {
    expect(ui5FilePreviewKind({ mediaType: 'image/png' })).toBe('image')
    expect(ui5FilePreviewKind({ mediaType: 'application/pdf' })).toBe('pdf')
    expect(ui5FilePreviewKind({ mediaType: '', fileName: 'clip.mov' })).toBe('video')
    expect(ui5FilePreviewKind({ mediaType: 'application/zip' })).toBe('none')
    expect(isUi5FileSizeWithinPreviewLimit({ fileSize: 3 * 1048576 }, 2)).toBe(false)
    expect(isUi5FileSizeWithinPreviewLimit({ fileSize: 0 }, 2)).toBe(true)
  })

  it('reports an offline upload as completed with status 0', () => {
    const uploader = new Ui5UploaderTableItem({ uploadUrl: '/u' })
    uploader.createXhr = () => new FakeXhr() as unknown as XMLHttpRequest
    uploader.isOnline = () => false
    const completed = vi.fn()
    uploader.attach({ uploadCompleted: completed })
    uploader.uploadItem({ id: 'i', file: new File(['x'], 'a.txt') })
    expect(completed.mock.calls[0]![0].responseXHR).toMatchObject({ status: 0, readyState: 4 })
    expect(FakeXhr.instances[0]!.body).toBeUndefined()
  })
})

describe('sap.m.plugins.UploadSetwithTable', () => {
  it('puts the upload button at the ActionsPlaceholder and gives the table the no data illustration', async () => {
    const wrapper = plugin()
    await settle()
    const button = document.querySelector('#toolbar .sapUiFupButtonOnly button')!
    expect(button.textContent).toContain('Upload')
    expect(button.querySelector('.sapMBtnInner')?.classList).toContain('sapMBtnTransparent')
    expect((document.querySelector('#toolbar input[type=file]') as HTMLInputElement).name).toBe('UploadSetwithTableFileUploader')
    const figure = document.querySelector('#no-data figure')!
    expect([...figure.classList]).toEqual(expect.arrayContaining(['sapMIllustratedMessage-Spot', 'sapMUSTP-IllustratedMessage-container']))
    expect(figure.textContent?.replace(/\s+/g, ' ')).toContain('No documents available')
    expect(wrapper.emitted('onActivated')).toHaveLength(1)
    wrapper.unmount()
  })

  it('uploads selected files with the merged header fields', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const wrapper = plugin({ headerFields: [{ key: 'X-CSRF-Token', text: 't' }] })
    await settle()
    selectFiles([new File(['abc'], 'a.txt', { type: 'text/plain' })])
    await settle()
    expect(wrapper.emitted('beforeInitiatingItemUpload')).toHaveLength(1)
    expect(wrapper.emitted('beforeUploadStarts')).toHaveLength(1)
    const xhr = FakeXhr.instances[0]!
    expect([xhr.method, xhr.url, xhr.headers]).toEqual(['POST', '/upload', [['X-CSRF-Token', 't']]])
    expect((xhr.body as File).name).toBe('a.txt')
    xhr.finish(201, 'created')
    expect(wrapper.emitted('uploadCompleted')?.[0]?.[0]).toMatchObject({ status: 201, responseText: 'created', item: { fileName: 'a.txt', uploadState: 'Complete' } })
    wrapper.unmount()
  })

  it('waits for the itemValidationHandler promise before uploading', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    let resolve!: (item: Ui5UploadItem) => void
    const handler = vi.fn(({ oItem }: { oItem: Ui5UploadItem }) => new Promise<Ui5UploadItem>((done) => {
      resolve = () => done(oItem)
    }))
    const wrapper = plugin({ itemValidationHandler: handler })
    await settle()
    selectFiles([new File(['abc'], 'a.txt')])
    await settle()
    expect(handler.mock.calls[0]![0]).toMatchObject({ iTotalItemsForUpload: 1, oItem: { fileName: 'a.txt' } })
    expect(FakeXhr.instances).toHaveLength(0)
    resolve({} as Ui5UploadItem)
    await settle()
    expect(FakeXhr.instances).toHaveLength(1)
    wrapper.unmount()
  })

  it('renames a row item in the dialog and validates the name', async () => {
    const wrapper = plugin()
    await settle()
    ;(wrapper.vm as unknown as { renameItem: (row: unknown) => void }).renameItem({ fileName: 'Report.pdf', mediaType: 'application/pdf' })
    await settle()
    const input = document.querySelector('[id$="-renameInput-inner"]') as HTMLInputElement
    expect(input.value).toBe('Report')
    expect(document.querySelector('[id$="-renameExtension"]')?.textContent).toContain('.pdf')
    input.value = 'Bad?Name'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await settle()
    ;(document.querySelector('[id$="-renameApply"]') as HTMLElement).click()
    await settle()
    expect(wrapper.emitted('itemRenamed')).toBeUndefined()
    input.value = 'Summary'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await settle()
    ;(document.querySelector('[id$="-renameApply"]') as HTMLElement).click()
    await settle()
    expect(wrapper.emitted('itemRenamed')?.[0]?.[0]).toMatchObject({ item: { fileName: 'Summary.pdf' } })
    wrapper.unmount()
  })

  it('needs a row configuration for row actions', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = plugin({ rowConfiguration: null })
    await settle()
    expect((wrapper.vm as unknown as { download: (row: unknown) => boolean }).download({ url: '/a' })).toBe(false)
    expect(error).toHaveBeenCalledWith('Row configuration is not set for the plugin. Download is not possible.')
    error.mockRestore()
    wrapper.unmount()
  })
})
