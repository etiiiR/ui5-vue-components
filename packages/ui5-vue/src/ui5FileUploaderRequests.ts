import type { Ui5FileUploaderHttpRequestMethod, Ui5FileUploaderProgressEvent, Ui5FileUploaderRequestEvent, Ui5FileUploaderRequestHeader, Ui5FileUploaderUploadCompleteEvent } from './ui5FileUploader'
import { parseUi5FileUploaderResponseHeaders } from './ui5FileUploader'

/** Request configuration of a sendXHR upload (FileUploader#_sendFilesWithXHR). */
export interface Ui5FileUploaderXhrConfig {
  url: string
  method: Ui5FileUploaderHttpRequestMethod
  useMultipart: boolean
  /** The name of the file input (the multipart field of the files). */
  fieldName: string
  /** The name and value of the additional data field (multipart only). */
  dataFieldName: string
  additionalData: string | null
  parameters: Ui5FileUploaderRequestHeader[]
  headerParameters: Ui5FileUploaderRequestHeader[]
  withCredentials?: boolean
}

export interface Ui5FileUploaderXhrCallbacks {
  uploadStart: (event: Ui5FileUploaderRequestEvent) => void
  uploadProgress: (event: Ui5FileUploaderProgressEvent) => void
  uploadComplete: (event: Ui5FileUploaderUploadCompleteEvent) => void
  uploadAborted: (event: Ui5FileUploaderRequestEvent) => void
  /** All requests of the queue are sent (FileUploader#sendFiles: bAllPosted). */
  allPosted?: () => void
}

interface XhrEntry {
  xhr: XMLHttpRequest
  requestHeaders: Ui5FileUploaderRequestHeader[]
  fileName?: string
  file?: Blob | FormData
  posted: boolean
}

/** FileUploader#_appendFileToFormData */
function appendFile(formData: FormData, fieldName: string, file: Blob) {
  if (file instanceof Blob && (file as File).name)
    formData.append(fieldName, file, (file as File).name)
  else
    formData.append(fieldName, file)
}

/**
 * The XMLHttpRequest uploads of sap.ui.unified.FileUploader (sendXHR): one multipart request with all files, the
 * charset, the additional data and the parameters, or one request per file with the raw file; each with the header
 * parameters, progress, completion (response text, raw response, headers) and abort by header.
 */
export class Ui5FileUploaderRequests {
  private entries: XhrEntry[] = []
  private lastXhr: XMLHttpRequest | null = null
  /** Creates the XMLHttpRequest (overridable for tests). */
  createXhr: () => XMLHttpRequest = () => new XMLHttpRequest()

  /** FileUploader#_sendFilesWithXHR */
  send(files: ArrayLike<Blob>, config: Ui5FileUploaderXhrConfig, callbacks: Ui5FileUploaderXhrCallbacks) {
    if (files.length === 0)
      return
    const count = config.useMultipart ? 1 : files.length
    let entry: XhrEntry | undefined
    for (let j = 0; j < count; j++) {
      const xhr = this.createXhr()
      this.lastXhr = xhr
      entry = { xhr, requestHeaders: [], posted: false }
      this.entries.push(entry)
      xhr.open(config.method, config.url, true)
      if (config.withCredentials !== undefined)
        xhr.withCredentials = config.withCredentials
      for (const header of config.headerParameters)
        entry.requestHeaders.push({ name: header.name, value: header.value })
      const file = files[j]!
      const fileName = (file as File).name
      entry.fileName = fileName
      entry.file = file
      callbacks.uploadStart({ fileName, requestHeaders: entry.requestHeaders })
      for (const header of entry.requestHeaders) {
        if (xhr.readyState === 0)
          break
        xhr.setRequestHeader(String(header.name), String(header.value))
      }
    }
    if (config.useMultipart && entry) {
      const formData = new FormData()
      for (let l = 0; l < files.length; l++)
        appendFile(formData, config.fieldName, files[l]!)
      formData.append('_charset_', 'UTF-8')
      formData.append(config.dataFieldName, config.additionalData || '')
      for (const parameter of config.parameters)
        formData.append(String(parameter.name), String(parameter.value))
      entry.file = formData
    }
    this.sendEntries(0, callbacks)
  }

  /** FileUploader#sendFiles */
  private sendEntries(index: number, callbacks: Ui5FileUploaderXhrCallbacks) {
    if (this.entries.every(entry => entry.posted)) {
      callbacks.allPosted?.()
      return
    }
    const entry = this.entries[index]
    if (!entry)
      return
    const fileName = entry.fileName || 'MultipartFile'
    const requestHeaders = entry.requestHeaders
    entry.xhr.upload?.addEventListener('progress', (event: ProgressEvent) => {
      callbacks.uploadProgress({ lengthComputable: Boolean(event.lengthComputable), loaded: event.loaded, total: event.total, fileName, requestHeaders })
    })
    entry.xhr.onreadystatechange = () => {
      const xhr = entry.xhr
      if (xhr.readyState !== 4)
        return
      callbacks.uploadComplete({
        fileName,
        headers: parseUi5FileUploaderResponseHeaders(xhr.getAllResponseHeaders()),
        response: xhr.responseXML?.documentElement?.textContent ?? undefined,
        responseRaw: xhr.response as string,
        readyStateXHR: xhr.readyState,
        status: xhr.status,
        requestHeaders,
      })
    }
    if (entry.xhr.readyState === 0 || entry.posted) {
      this.sendEntries(index + 1, callbacks)
    }
    else {
      entry.xhr.send(entry.file ?? null)
      entry.posted = true
      this.sendEntries(index + 1, callbacks)
    }
  }

  /**
   * FileUploader#abort: without multipart every request (or the ones with the given header) is aborted, newest first;
   * with multipart the last request.
   */
  abort(useMultipart: boolean, callbacks: Pick<Ui5FileUploaderXhrCallbacks, 'uploadAborted'>, headerName?: string, headerValue?: string) {
    if (!useMultipart) {
      for (let i = this.entries.length - 1; i > -1; i--) {
        const entry = this.entries[i]!
        if (headerName && headerValue) {
          const match = entry.requestHeaders.some(header => header.name === headerName && header.value === headerValue)
          if (!match)
            continue
        }
        entry.xhr.abort()
        callbacks.uploadAborted({ fileName: entry.fileName, requestHeaders: entry.requestHeaders })
        this.entries.splice(i, 1)
      }
    }
    else if (this.lastXhr) {
      this.lastXhr.abort()
      callbacks.uploadAborted({ fileName: null, requestHeaders: null })
    }
  }
}
