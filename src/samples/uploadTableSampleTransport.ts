import { Ui5UploaderTableItem } from '@ui5-vue/components/ui5UploadSetwithTable'

class SampleUploadRequest {
  readonly upload = new EventTarget()
  readonly responseXML = null
  readyState = 0
  status = 0
  responseText = ''
  response: unknown = null
  onreadystatechange: (() => void) | null = null
  onabort: (() => void) | null = null
  private timer: ReturnType<typeof setInterval> | undefined

  constructor(private readonly statusForAttempt: (name: string) => number, private readonly settled: () => void) {}

  open() {
    this.readyState = 1
  }

  setRequestHeader() {}
  getAllResponseHeaders() {
    return 'Content-Type: application/json'
  }

  send(body: File | null) {
    let loaded = 0
    this.timer = setInterval(() => {
      loaded += 25
      this.upload.dispatchEvent(new ProgressEvent('progress', { lengthComputable: true, loaded, total: 100 }))
      if (loaded < 100)
        return
      this.stop()
      this.status = this.statusForAttempt(body?.name ?? '')
      this.response = this.status === 201 ? { fileName: body?.name } : { error: 'Temporary upload failure' }
      this.responseText = JSON.stringify(this.response)
      this.readyState = 4
      this.onreadystatechange?.()
    }, 240)
  }

  abort() {
    this.stop()
    this.onreadystatechange?.()
    this.onabort?.()
  }

  stop() {
    clearInterval(this.timer)
    this.settled()
  }
}

export function createUploadTableSampleTransport() {
  const attempts = new Set<string>()
  const active = new Set<SampleUploadRequest>()
  const uploader = new Ui5UploaderTableItem({ uploadUrl: '/storybook-fixtures/uploads' })
  uploader.isOnline = () => true
  uploader.createXhr = () => {
    const request = new SampleUploadRequest((name) => {
      if (attempts.has(name))
        return 201
      attempts.add(name)
      return 503
    }, () => active.delete(request))
    active.add(request)
    // Story fixtures need only the XMLHttpRequest methods the public uploader calls.
    return request as unknown as XMLHttpRequest
  }
  return { uploader, dispose: () => active.forEach(request => request.stop()) }
}
