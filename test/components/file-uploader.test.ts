import type { Ui5FileUploaderXhrConfig } from '../../packages/ui5-vue/src/ui5FileUploaderRequests'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { parseUi5FileUploaderResponseHeaders, ui5FileUploaderAcceptedTypes, ui5FileUploaderButtonType, ui5FileUploaderInputValue, Ui5FileUploaderParameter, ui5FileUploaderTypes, ui5FileUploaderWithCredentials, Ui5FileUploaderXHRSettings, validateUi5FileUploaderFiles } from '../../packages/ui5-vue/src/ui5FileUploader'
import Ui5FileUploader from '../../packages/ui5-vue/src/Ui5FileUploader.vue'
import { getUi5FileUploaderMessage } from '../../packages/ui5-vue/src/ui5FileUploaderMessages'
import { Ui5FileUploaderRequests } from '../../packages/ui5-vue/src/ui5FileUploaderRequests'

/** A minimal XMLHttpRequest double that records what the uploader does. */
class FakeXhr {
  static instances: FakeXhr[] = []
  readyState = 0
  status = 0
  response: unknown = ''
  responseXML: Document | null = null
  withCredentials = false
  method = ''
  url = ''
  headers: Array<[string, string]> = []
  body: unknown = undefined
  aborted = false
  onreadystatechange: (() => void) | null = null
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

  abort() {
    this.aborted = true
  }

  getAllResponseHeaders() {
    return 'content-type: text/plain\r\nx-id: 42\r\n'
  }

  progressTo(loaded: number, total: number) {
    this.progress.forEach(listener => listener({ lengthComputable: true, loaded, total } as ProgressEvent))
  }

  finish(status: number, response: string) {
    this.readyState = 4
    this.status = status
    this.response = response
    this.onreadystatechange?.()
  }
}

function files(...specs: Array<{ name: string, size?: number, type?: string }>) {
  return specs.map(spec => new File([new Uint8Array(spec.size ?? 1)], spec.name, { type: spec.type ?? 'text/plain' }))
}
function select(input: HTMLInputElement, list: File[]) {
  Object.defineProperty(input, 'files', { configurable: true, value: list })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

afterEach(() => {
  FakeXhr.instances = []
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('sap.ui.unified.FileUploader helpers', () => {
  it('converts types, builds accept and the input value', () => {
    expect(ui5FileUploaderTypes('pdf, txt')).toEqual(['pdf', 'txt'])
    expect(ui5FileUploaderTypes('')).toEqual([])
    expect(ui5FileUploaderTypes(null)).toBeNull()
    expect(ui5FileUploaderAcceptedTypes(['pdf', '.txt'], ['text/plain'])).toBe('.pdf,.txt,text/plain')
    expect(ui5FileUploaderInputValue([{ name: 'a.txt' }, { name: 'b.txt' }])).toBe('"a.txt" "b.txt" ')
    expect(['Error', 'Success', 'Warning', 'Information', 'None'].map(state => ui5FileUploaderButtonType(state as 'Error'))).toEqual(['Reject', 'Accept', 'Attention', 'Default', 'Default'])
    expect(parseUi5FileUploaderResponseHeaders('a: 1\r\nb: two\r\n')).toEqual({ a: '1', b: 'two' })
    expect(ui5FileUploaderWithCredentials(new Ui5FileUploaderXHRSettings({ withCredentials: true }))).toBe(true)
    expect(ui5FileUploaderWithCredentials(null)).toBeUndefined()
    expect(getUi5FileUploaderMessage('FILEUPLOADER_BUTTON_TEXT', 'en')).toBe('Browse...')
  })

  it('validates size, empty files, name length, mime types and extensions like _areFilesAllowed', () => {
    const big = { name: 'big.txt', size: 3 * 1024 * 1024, type: 'text/plain' }
    expect(validateUi5FileUploaderFiles([big], { maximumFileSize: 2 }).violation).toEqual({ type: 'fileSizeExceed', event: { fileName: 'big.txt', fileSize: 3 } })
    expect(validateUi5FileUploaderFiles([{ name: 'e.txt', size: 0, type: 'text/plain' }], {})).toEqual({ allowed: true, emptyFiles: ['e.txt'] })
    expect(validateUi5FileUploaderFiles([{ name: 'toolong.txt', size: 1 }], { maximumFilenameLength: 5 }).violation?.type).toBe('filenameLengthExceed')
    expect(validateUi5FileUploaderFiles([{ name: 'a.png', size: 1, type: 'image/png' }], { mimeType: ['text/plain'] }).violation).toEqual({ type: 'typeMissmatch', event: { fileName: 'a.png', mimeType: 'image/png' } })
    expect(validateUi5FileUploaderFiles([{ name: 'a.png', size: 1, type: 'image/png' }], { mimeType: ['image/.*'] }).allowed).toBe(true)
    expect(validateUi5FileUploaderFiles([{ name: 'a.bin', size: 1 }], { mimeType: ['text/plain'] }).allowed).toBe(true)
    expect(validateUi5FileUploaderFiles([{ name: 'a.PDF', size: 1 }], { fileType: ['pdf'] }).allowed).toBe(true)
    expect(validateUi5FileUploaderFiles([{ name: 'a.doc', size: 1 }], { fileType: ['pdf'] }).violation).toEqual({ type: 'typeMissmatch', event: { fileName: 'a.doc', fileType: 'doc' } })
  })
})

describe('ui5FileUploaderRequests (sendXHR)', () => {
  const config = (overrides: Partial<Ui5FileUploaderXhrConfig> = {}): Ui5FileUploaderXhrConfig => ({ url: '/upload', method: 'POST', useMultipart: true, fieldName: 'myFile', dataFieldName: 'myFile-data', additionalData: 'extra', parameters: [{ name: 'p1', value: 'v1' }], headerParameters: [{ name: 'X-CSRF-Token', value: 'token' }], withCredentials: true, ...overrides })
  const callbacks = () => ({ uploadStart: vi.fn(), uploadProgress: vi.fn(), uploadComplete: vi.fn(), uploadAborted: vi.fn(), allPosted: vi.fn() })

  it('sends one multipart request with the files, charset, additional data, parameters and headers', () => {
    const requests = new Ui5FileUploaderRequests()
    requests.createXhr = () => new FakeXhr() as unknown as XMLHttpRequest
    const events = callbacks()
    requests.send(files({ name: 'a.txt' }, { name: 'b.txt' }), config(), events)
    expect(FakeXhr.instances).toHaveLength(1)
    const xhr = FakeXhr.instances[0]!
    expect([xhr.method, xhr.url, xhr.withCredentials]).toEqual(['POST', '/upload', true])
    expect(xhr.headers).toEqual([['X-CSRF-Token', 'token']])
    const body = xhr.body as FormData
    expect(body.getAll('myFile').map(file => (file as File).name)).toEqual(['a.txt', 'b.txt'])
    expect([body.get('_charset_'), body.get('myFile-data'), body.get('p1')]).toEqual(['UTF-8', 'extra', 'v1'])
    expect(events.uploadStart).toHaveBeenCalledWith({ fileName: 'a.txt', requestHeaders: [{ name: 'X-CSRF-Token', value: 'token' }] })

    xhr.progressTo(5, 10)
    expect(events.uploadProgress).toHaveBeenCalledWith({ lengthComputable: true, loaded: 5, total: 10, fileName: 'a.txt', requestHeaders: [{ name: 'X-CSRF-Token', value: 'token' }] })
    xhr.finish(201, 'done')
    expect(events.uploadComplete).toHaveBeenCalledWith(expect.objectContaining({ fileName: 'a.txt', status: 201, responseRaw: 'done', readyStateXHR: 4, headers: { 'content-type': 'text/plain', 'x-id': '42' } }))
  })

  it('sends one raw request per file without multipart and aborts by header', () => {
    const requests = new Ui5FileUploaderRequests()
    requests.createXhr = () => new FakeXhr() as unknown as XMLHttpRequest
    const events = callbacks()
    const list = files({ name: 'a.txt' }, { name: 'b.txt' })
    requests.send(list, config({ useMultipart: false }), events)
    expect(FakeXhr.instances.map(xhr => (xhr.body as File).name)).toEqual(['a.txt', 'b.txt'])
    expect(events.allPosted).toHaveBeenCalled()
    requests.abort(false, events, 'X-CSRF-Token', 'other')
    expect(events.uploadAborted).not.toHaveBeenCalled()
    requests.abort(false, events)
    expect(FakeXhr.instances.every(xhr => xhr.aborted)).toBe(true)
    expect(events.uploadAborted.mock.calls.map(call => call[0].fileName)).toEqual(['b.txt', 'a.txt'])
  })
})

describe('sap.ui.unified.FileUploader', () => {
  it('renders the SAPUI5 1.153 field: form, native input, placeholder and browse icon', () => {
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', name: 'myFile', uploadUrl: '/upload' } })
    const root = document.getElementById('fu')!
    expect([...root.classList]).toEqual(expect.arrayContaining(['sapUiFup', 'sapMInputBase', 'sapUiFUM', 'sapMInputBaseHeightMargin']))
    expect(root.getAttribute('tabindex')).toBe('-1')
    const form = document.getElementById('fu-fu_form') as HTMLFormElement
    expect([form.getAttribute('method'), form.getAttribute('action'), form.getAttribute('target'), form.getAttribute('enctype')]).toEqual(['post', '/upload', 'fu-frame', 'multipart/form-data'])
    const input = document.getElementById('fu-fu') as HTMLInputElement
    expect(input.parentElement?.className).toBe('sapUiFupInputMask')
    expect([input.name, input.getAttribute('aria-label'), input.getAttribute('aria-roledescription'), input.getAttribute('aria-haspopup'), input.getAttribute('aria-describedby')]).toEqual(['myFile', 'Browse or drop a file', 'File Uploader', 'dialog', 'fu-AccDescr'])
    expect(document.getElementById('fu-AccDescr')?.textContent).toBe('Activate to Select a File')
    expect(root.querySelector('.sapUiFupPlaceholder')?.textContent?.trim()).toBe('Browse or drop a file')
    expect(document.getElementById('fu-fu_browse_icon')?.getAttribute('aria-label')).toBe('Browse or drop a file')
    expect(document.getElementById('fu-frame')?.tagName).toBe('IFRAME')
    wrapper.unmount()
    expect(document.getElementById('fu-frame')).toBeNull()
  })

  it('shows the selected files as tokens with a clear icon and clears them', async () => {
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', multiple: true } })
    const input = document.getElementById('fu-fu') as HTMLInputElement
    expect(input.name).toBe('fu[]')
    select(input, files({ name: 'a.txt' }, { name: 'b.txt' }))
    await nextTick()
    expect(wrapper.emitted('fileAllowed')).toHaveLength(1)
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ newValue: '"a.txt" "b.txt" ' })
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['"a.txt" "b.txt" '])
    expect([...document.querySelectorAll('.sapUiFupTokenizer .sapMTokenText')].map(token => token.textContent)).toEqual(['a.txt', 'b.txt'])
    expect(document.querySelector('.sapUiFupPlaceholder > div')?.className).toBe('sapUiPseudoInvisibleText')
    expect(document.getElementById('fu-fu_browse_icon')?.getAttribute('aria-label')).toBe('Browse and replace all files')
    expect(input.title).toBe('"a.txt" "b.txt" ')
    // Like SAPUI5 the input keeps the label it was created with.
    expect(input.getAttribute('aria-label')).toBe('Browse or drop multiple files')

    document.getElementById('fu-fu_clear_icon')!.click()
    await nextTick()
    expect(document.querySelector('.sapUiFupTokenizer')).toBeNull()
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toEqual({ newValue: '', files: [] })
    wrapper.unmount()
  })

  it('rejects files that fail the validation and resets the value', async () => {
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', fileType: 'pdf', maximumFileSize: 1 } })
    const input = document.getElementById('fu-fu') as HTMLInputElement
    expect(input.getAttribute('accept')).toBe('.pdf')
    select(input, files({ name: 'notes.txt' }))
    await nextTick()
    expect(wrapper.emitted('typeMissmatch')?.[0]).toEqual([{ fileName: 'notes.txt', fileType: 'txt' }])
    select(input, files({ name: 'big.pdf', size: 2 * 1024 * 1024 }))
    await nextTick()
    expect(wrapper.emitted('fileSizeExceed')?.[0]?.[0]).toMatchObject({ fileName: 'big.pdf', fileSize: 2 })
    expect(wrapper.emitted('fileAllowed')).toBeUndefined()
    expect(document.querySelector('.sapUiFupTokenizer')).toBeNull()
    wrapper.unmount()
  })

  it('uploads with sendXHR, the header parameters and withCredentials', async () => {
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', name: 'doc', uploadUrl: '/api', sendXHR: true, headerParameters: [new Ui5FileUploaderParameter({ name: 'X-CSRF-Token', value: 't' })], xhrSettings: { withCredentials: true } } })
    select(document.getElementById('fu-fu') as HTMLInputElement, files({ name: 'a.txt' }))
    await nextTick()
    ;(wrapper.vm as unknown as { upload: () => void }).upload()
    const xhr = FakeXhr.instances[0]!
    expect([xhr.method, xhr.url, xhr.withCredentials, xhr.headers]).toEqual(['POST', '/api', true, [['X-CSRF-Token', 't']]])
    expect(((xhr.body as FormData).get('doc') as File).name).toBe('a.txt')
    expect(wrapper.emitted('uploadStart')?.[0]?.[0]).toMatchObject({ fileName: 'a.txt' })
    xhr.finish(200, 'ok')
    expect(wrapper.emitted('uploadComplete')?.[0]?.[0]).toMatchObject({ status: 200, responseRaw: 'ok' })
    vi.unstubAllGlobals()
    wrapper.unmount()
  })

  it('submits the form into the iframe without sendXHR, and uploads on change', async () => {
    const submit = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {})
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', uploadUrl: '/upload', uploadOnChange: true, additionalData: 'abc', parameters: [{ name: 'p1', value: 'v1' }] } })
    expect([...document.querySelectorAll<HTMLInputElement>('.sapUiFupInputMask input[type=hidden]')].map(input => `${input.name}=${input.value}`)).toEqual(['_charset_=', 'fu-data=abc', 'p1=v1'])
    select(document.getElementById('fu-fu') as HTMLInputElement, files({ name: 'a.txt' }))
    await nextTick()
    await nextTick()
    expect(submit).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('uploadStart')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders the browse Button with buttonOnly and maps the value state', () => {
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', buttonOnly: true, valueState: 'Warning', valueStateText: 'Check', required: true } })
    const root = document.getElementById('fu')!
    expect(root.classList).toContain('sapUiFupButtonOnly')
    expect(root.hasAttribute('tabindex')).toBe(false)
    const button = document.getElementById('fu-fu_button')!
    expect(button.getAttribute('tabindex')).toBe('-1')
    expect(button.hasAttribute('aria-describedby')).toBe(false)
    expect(button.textContent).toContain('Browse...')
    expect(button.querySelector('.sapMBtnInner')?.classList).toContain('sapMBtnAttention')
    const input = document.getElementById('fu-fu')!
    expect(input.getAttribute('aria-describedby')).toBe('fu-AccDescr fu-message-sr')
    expect([input.hasAttribute('required'), input.getAttribute('aria-required')]).toEqual([true, 'true'])
    expect(document.getElementById('fu-message-sr')?.textContent?.trim()).toBe('Value State Warning Check')
    wrapper.unmount()
  })

  it('marks an error value state invalid and disables everything when disabled', async () => {
    const wrapper = mount(Ui5FileUploader, { attachTo: document.body, props: { id: 'fu', valueState: 'Error' } })
    const input = document.getElementById('fu-fu')!
    expect([input.getAttribute('aria-invalid'), input.getAttribute('aria-errormessage')]).toEqual(['true', 'fu-message-sr'])
    await wrapper.setProps({ enabled: false })
    const root = document.getElementById('fu')!
    expect(root.classList).toContain('sapUiFupDisabled')
    expect(root.getAttribute('aria-disabled')).toBe('true')
    expect(input.getAttribute('disabled')).toBe('disabled')
    expect(root.querySelector('.sapUiFupBrowseIcon')).toBeNull()
    wrapper.unmount()
  })
})
