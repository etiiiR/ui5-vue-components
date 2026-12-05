export type Ui5UploadState = 'Complete' | 'Error' | 'Ready' | 'Uploading'
export type Ui5UploadType = 'Native' | 'Cloud'
export type Ui5UploaderHttpRequestMethod = 'Post' | 'Put'
export type Ui5UploadSetListMode = 'None' | 'SingleSelect' | 'SingleSelectLeft' | 'SingleSelectMaster' | 'MultiSelect' | 'Delete'

/** sap.ui.core.Item used as header field: key = header name, text = header value. */
export interface Ui5UploadSetHeaderField {
  key: string
  text: string
}
export interface Ui5UploadSetObjectAttribute {
  title?: string
  text?: string
  active?: boolean
  visible?: boolean
}
export interface Ui5UploadSetObjectStatus {
  title?: string
  text?: string
  state?: 'None' | 'Success' | 'Warning' | 'Error' | 'Information' | string
  icon?: string
  visible?: boolean
}
export interface Ui5UploadSetObjectMarker {
  type: string
  visible?: boolean
}

/** sap.m.upload.UploadSetItem as data (the items and incompleteItems aggregations). */
export interface Ui5UploadSetItem {
  id: string
  fileName?: string | null
  mediaType?: string | null
  thumbnailUrl?: string | null
  uploadState?: Ui5UploadState | null
  url?: string | null
  uploadUrl?: string | null
  enabledEdit?: boolean
  enabledRemove?: boolean
  visibleEdit?: boolean
  visibleRemove?: boolean
  selected?: boolean
  tooltip?: string | null
  attributes?: Ui5UploadSetObjectAttribute[]
  statuses?: Ui5UploadSetObjectStatus[]
  markers?: Ui5UploadSetObjectMarker[]
  markersAsStatus?: Ui5UploadSetObjectStatus[]
  headerFields?: Ui5UploadSetHeaderField[]
  /** The selected file of an incomplete item (UploadSetItem#getFileObject). */
  file?: File | Blob | null
  /** Upload progress in percent (UploadSetItem#setProgress). */
  progress?: number
  /** UploadSetItem#getUploadType */
  uploadType?: Ui5UploadType
}

export interface Ui5UploadSetProps {
  id?: string
  items?: Ui5UploadSetItem[]
  incompleteItems?: Ui5UploadSetItem[]
  headerFields?: Ui5UploadSetHeaderField[]
  fileTypes?: string[] | string | null
  maxFileNameLength?: number | null
  maxFileSize?: number | null
  mediaTypes?: string[] | string | null
  /** @deprecated Since 1.121, use the illustratedMessage. */
  noDataText?: string | null
  /** @deprecated Since 1.121, use the illustratedMessage. */
  noDataDescription?: string | null
  /** @deprecated Since 1.121, use the illustratedMessage. */
  noDataIllustrationType?: string
  dragDropText?: string | null
  dragDropDescription?: string | null
  instantUpload?: boolean
  showIcons?: boolean
  terminationEnabled?: boolean
  uploadEnabled?: boolean
  uploadUrl?: string | null
  uploadButtonInvisible?: boolean
  sameFilenameAllowed?: boolean
  httpRequestMethod?: Ui5UploaderHttpRequestMethod
  multiple?: boolean
  mode?: Ui5UploadSetListMode
  directory?: boolean
  /** The uploader aggregation; an implicit Ui5Uploader is used without it. */
  uploader?: Ui5Uploader | null
  /** Settings of the illustratedMessage aggregation (illustration type, title, description). */
  illustratedMessage?: { illustrationType?: string, title?: string, description?: string } | null
}

/** An event that allows preventDefault (SAPUI5 allowPreventDefault events). */
export interface Ui5UploadSetItemEvent {
  item: Ui5UploadSetItem
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export interface Ui5UploadSetUploadCompletedEvent {
  item: Ui5UploadSetItem
  response: unknown
  responseXML: string | null
  readyState: number
  status: number
  headers: string
}

export function createUi5UploadSetItemEvent(item: Ui5UploadSetItem): Ui5UploadSetItemEvent {
  let prevented = false
  return {
    item,
    preventDefault: () => {
      prevented = true
    },
    isDefaultPrevented: () => prevented,
  }
}

/** UploadSetItem.MEGABYTE */
export const UI5_UPLOAD_SET_MEGABYTE = 1048576

/** IconPool.getIconForMimeType (SAPUI5 1.153). */
const iconForMimeType: Readonly<Record<string, string>> = {
  'application/msword': 'sap-icon://doc-attachment',
  'application/vnd.google-apps.document': 'sap-icon://doc-attachment',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'sap-icon://doc-attachment',
  'application/rtf': 'sap-icon://doc-attachment',
  'application/pdf': 'sap-icon://pdf-attachment',
  'application/msexcel': 'sap-icon://excel-attachment',
  'application/vnd.ms-excel': 'sap-icon://excel-attachment',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'sap-icon://excel-attachment',
  'application/vnd.ms-excel.sheet.macroenabled.12': 'sap-icon://excel-attachment',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.template': 'sap-icon://excel-attachment',
  'application/vnd.ms-excel.template.macroenabled.12': 'sap-icon://excel-attachment',
  'application/vnd.ms-excel.sheet.binary.macroenabled.12': 'sap-icon://excel-attachment',
  'application/vnd.ms-excel.addin.macroenabled.12': 'sap-icon://excel-attachment',
  'application/vnd.google-apps.spreadsheet': 'sap-icon://excel-attachment',
  'application/vnd.ms-powerpoint': 'sap-icon://ppt-attachment',
  'application/vnd.google-apps.presentation': 'sap-icon://ppt-attachment',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'sap-icon://ppt-attachment',
  'application/vnd.openxmlformats-officedocument.presentationml.slideshow': 'sap-icon://ppt-attachment',
  'application/mspowerpoint': 'sap-icon://ppt-attachment',
  'application/xml': 'sap-icon://attachment-html',
  'application/xhtml+xml': 'sap-icon://attachment-html',
  'application/x-httpd-php': 'sap-icon://attachment-html',
  'application/x-javascript': 'sap-icon://attachment-html',
  'application/gzip': 'sap-icon://attachment-zip-file',
  'application/x-rar-compressed': 'sap-icon://attachment-zip-file',
  'application/x-tar': 'sap-icon://attachment-zip-file',
  'application/zip': 'sap-icon://attachment-zip-file',
  'audio/mpeg': 'sap-icon://attachment-audio',
  'audio/voxware': 'sap-icon://attachment-audio',
  'audio/x-aiff': 'sap-icon://attachment-audio',
  'audio/x-midi': 'sap-icon://attachment-audio',
  'audio/x-mpeg': 'sap-icon://attachment-audio',
  'audio/x-m4a': 'sap-icon://attachment-audio',
  'audio/x-pn-realaudio': 'sap-icon://attachment-audio',
  'audio/x-pn-realaudio-plugin': 'sap-icon://attachment-audio',
  'audio/x-qt-stream': 'sap-icon://attachment-audio',
  'audio/x-wav': 'sap-icon://attachment-audio',
  'image/png': 'sap-icon://attachment-photo',
  'image/tiff': 'sap-icon://attachment-photo',
  'image/bmp': 'sap-icon://attachment-photo',
  'image/jpeg': 'sap-icon://attachment-photo',
  'image/gif': 'sap-icon://attachment-photo',
  'text/plain': 'sap-icon://attachment-text-file',
  'text/comma-separated-values': 'sap-icon://attachment-text-file',
  'text/css': 'sap-icon://attachment-text-file',
  'text/javascript': 'sap-icon://attachment-text-file',
  'text/richtext': 'sap-icon://attachment-text-file',
  'text/rtf': 'sap-icon://attachment-text-file',
  'text/tab-separated-values': 'sap-icon://attachment-text-file',
  'text/xml': 'sap-icon://attachment-text-file',
  'text/html': 'sap-icon://attachment-html',
  'video/mpeg': 'sap-icon://attachment-video',
  'video/mp4': 'sap-icon://attachment-video',
  'video/quicktime': 'sap-icon://attachment-video',
  'video/x-msvideo': 'sap-icon://attachment-video',
  'application/x-shockwave-flash': 'sap-icon://attachment-video',
}
export function ui5IconForMimeType(mimeType: string | null | undefined): string {
  return iconForMimeType[mimeType?.toLowerCase() ?? ''] || 'sap-icon://document'
}

/** UploadSetItem._splitFileName */
export function splitUi5UploadSetFileName(fileName: string | null | undefined, withDot = false): { name: string, extension: string | undefined } {
  const match = /(?:\.([^.]+))?$/.exec(fileName ?? '')!
  if (!match[0])
    return { name: fileName ?? '', extension: withDot ? '' : undefined }
  return { name: fileName ? fileName.slice(0, fileName.indexOf(match[0])) : '', extension: withDot ? match[0] : match[1] }
}

/** UploadSetItem#_getIconByFileType */
export function ui5UploadSetIconByFileType(fileName: string | null | undefined): string {
  const extension = splitUi5UploadSetFileName(fileName).extension
  if (!extension)
    return 'sap-icon://document'
  switch (extension.toLowerCase()) {
    case 'bmp':
    case 'jpg':
    case 'jpeg':
    case 'png':
      return 'sap-icon://card'
    case 'csv':
    case 'xls':
    case 'xlsx':
      return 'sap-icon://excel-attachment'
    case 'doc':
    case 'docx':
    case 'odt':
      return 'sap-icon://doc-attachment'
    case 'pdf':
      return 'sap-icon://pdf-attachment'
    case 'ppt':
    case 'pptx':
      return 'sap-icon://ppt-attachment'
    case 'txt':
      return 'sap-icon://document-text'
    default:
      return 'sap-icon://document'
  }
}

/** UploadSetItem#_getIconByMimeType: the mime type icon, except images and unknown types which use the file extension. */
export function ui5UploadSetItemIcon(fileName: string | null | undefined, mediaType: string | null | undefined): string {
  const imageTypes = ['image/png', 'image/tiff', 'image/bmp', 'image/jpeg', 'image/gif']
  if (mediaType && !imageTypes.includes(mediaType))
    return ui5IconForMimeType(mediaType)
  return ui5UploadSetIconByFileType(fileName)
}

/** UploadSet#setFileTypes / #setMediaTypes: comma strings split, lower case. */
export function ui5UploadSetTypes(value: string[] | string | null | undefined): string[] {
  const types = typeof value === 'string' ? value.split(',') : value ?? []
  return types.map(type => type ? type.toLowerCase() : '')
}

export interface Ui5UploadSetRestrictions {
  fileType: boolean
  nameLength: boolean
  size: boolean
  mediaType: boolean
}
/** UploadSetItem#_checkTypeRestriction, #_checkNameLengthRestriction, #_checkSizeRestriction, #_checkMediaTypeRestriction */
export function ui5UploadSetItemRestrictions(item: Pick<Ui5UploadSetItem, 'fileName' | 'mediaType' | 'file'>, options: { fileTypes: string[], maxFileNameLength?: number | null, maxFileSize?: number | null, mediaTypes: string[] }): Ui5UploadSetRestrictions {
  const extension = splitUi5UploadSetFileName(item.fileName).extension
  const size = item.file ? item.file.size / UI5_UPLOAD_SET_MEGABYTE : null
  return {
    fileType: Boolean(item.fileName && options.fileTypes.length > 0 && extension && !options.fileTypes.includes(extension.toLowerCase())),
    nameLength: Boolean(options.maxFileNameLength && item.fileName && item.fileName.length > options.maxFileNameLength),
    size: Boolean(options.maxFileSize && size !== null && size > options.maxFileSize),
    mediaType: Boolean(options.mediaTypes.length > 0 && item.mediaType && !options.mediaTypes.includes(item.mediaType)),
  }
}
export function isUi5UploadSetItemRestricted(restrictions: Ui5UploadSetRestrictions) {
  return restrictions.fileType || restrictions.nameLength || restrictions.size || restrictions.mediaType
}

/**
 * UploadSet#_refreshInnerListStyle: SAPUI5 1.153 computes the last index from List#length (undefined), so the first item
 * is sapMUCListFirstItem and all others sapMUCListItem.
 */
export function ui5UploadSetListItemClass(index: number): string {
  return index === 0 ? 'sapMUCListFirstItem' : 'sapMUCListItem'
}

/** UploadSet#_handleItemEditConfirmation: the outcome of renaming an item. */
export function validateUi5UploadSetRename(item: Pick<Ui5UploadSetItem, 'id' | 'fileName' | 'url' | 'mediaType'>, newName: string, allItems: Array<Pick<Ui5UploadSetItem, 'id' | 'fileName'>>, sameFilenameAllowed: boolean): { result: 'empty' | 'unchanged' | 'specialCharacter' | 'exists' | 'renamed', fileName?: string } {
  const name = newName.trim()
  const split = splitUi5UploadSetFileName(item.fileName)
  if (!name)
    return { result: 'empty' }
  if (split.name === name)
    return { result: 'unchanged' }
  if (item.url && !item.mediaType && name.includes('.'))
    return { result: 'specialCharacter' }
  const candidate = `${name}.${split.extension}`.replace(/^\s+/, '')
  if (!sameFilenameAllowed && allItems.some(entry => entry.fileName === candidate))
    return { result: 'exists' }
  return { result: 'renamed', fileName: split.extension ? `${name}.${split.extension}` : name }
}

/** UploadSetItem#_setInEditMode: the maximum length of the name without its extension. */
export function ui5UploadSetEditMaxLength(item: Pick<Ui5UploadSetItem, 'fileName' | 'url' | 'mediaType'>, maxFileNameLength: number | null | undefined): number {
  const split = splitUi5UploadSetFileName(item.fileName)
  const max = maxFileNameLength || 0
  const extensionLength = split.extension ? split.extension.length + 1 : 0
  if (item.url && !item.mediaType)
    return max ? Math.max(0, Math.min(max, 40) - extensionLength) : Math.max(0, 40 - extensionLength)
  return Math.max(0, max - extensionLength)
}

// ---------------------------------------------------------------------------------------------------------------------
// sap.m.upload.Uploader
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5UploaderResponse {
  response: unknown
  responseXML: Document | null
  readyState: number
  status: number
  headers: string
}
export interface Ui5UploaderListeners {
  uploadStarted?: (event: { item: Ui5UploadSetItem }) => void
  uploadProgressed?: (event: { item: Ui5UploadSetItem, loaded: number, total: number, aborted: boolean }) => void
  uploadCompleted?: (event: { item: Ui5UploadSetItem, responseXHR: Ui5UploaderResponse }) => void
  uploadAborted?: (event: { item: Ui5UploadSetItem }) => void
}

/**
 * sap.m.upload.Uploader: uploads an item's file with XMLHttpRequest (raw, or multipart with the file and the charset),
 * with the header fields, progress, completion and termination; downloads items by URL.
 */
export class Ui5Uploader {
  uploadUrl: string | null
  downloadUrl: string | null
  httpRequestMethod: Ui5UploaderHttpRequestMethod
  useMultipart: boolean
  /** Creates the XMLHttpRequest (overridable for tests). */
  createXhr: () => XMLHttpRequest = () => new XMLHttpRequest()
  private handlers = new Map<string, { xhr: XMLHttpRequest, item: Ui5UploadSetItem, aborted?: boolean }>()
  private listeners: Ui5UploaderListeners[] = []

  constructor(settings: { uploadUrl?: string | null, downloadUrl?: string | null, httpRequestMethod?: Ui5UploaderHttpRequestMethod, useMultipart?: boolean } = {}) {
    this.uploadUrl = settings.uploadUrl ?? null
    this.downloadUrl = settings.downloadUrl ?? null
    this.httpRequestMethod = settings.httpRequestMethod ?? 'Post'
    this.useMultipart = settings.useMultipart ?? false
  }

  getUploadUrl() {
    return this.uploadUrl
  }

  setUploadUrl(value: string | null) {
    this.uploadUrl = value
    return this
  }

  getDownloadUrl() {
    return this.downloadUrl
  }

  setDownloadUrl(value: string | null) {
    this.downloadUrl = value
    return this
  }

  getHttpRequestMethod() {
    return this.httpRequestMethod
  }

  setHttpRequestMethod(value: Ui5UploaderHttpRequestMethod) {
    this.httpRequestMethod = value
    return this
  }

  getUseMultipart() {
    return this.useMultipart
  }

  setUseMultipart(value: boolean) {
    this.useMultipart = value
    return this
  }

  /** UploadSet#registerUploaderEvents: returns a function that removes the listeners. */
  attach(listeners: Ui5UploaderListeners) {
    this.listeners.push(listeners)
    return () => {
      this.listeners = this.listeners.filter(entry => entry !== listeners)
    }
  }

  private fire<K extends keyof Ui5UploaderListeners>(name: K, event: Parameters<NonNullable<Ui5UploaderListeners[K]>>[0]) {
    for (const listeners of this.listeners)
      (listeners[name] as ((value: typeof event) => void) | undefined)?.(event)
  }

  /** Uploader.uploadFile: a promise of the request (resolves on status 200, rejects otherwise). */
  uploadFile(file: Blob, url: string, headerFields: Ui5UploadSetHeaderField[] = []): Promise<XMLHttpRequest> {
    const xhr = this.createXhr()
    return new Promise((resolve, reject) => {
      xhr.open(this.httpRequestMethod.toUpperCase(), url, true)
      headerFields.forEach(header => xhr.setRequestHeader(header.key, header.text))
      xhr.onreadystatechange = () => {
        if (xhr.readyState === 4)
          (xhr.status === 200 ? resolve : reject)(xhr)
      }
      xhr.send(file)
    })
  }

  /** Uploader#uploadItem */
  uploadItem(item: Ui5UploadSetItem, headerFields: Ui5UploadSetHeaderField[] = []) {
    const xhr = this.createXhr()
    let body: Blob | FormData | null = item.file ?? null
    xhr.open(this.httpRequestMethod.toUpperCase(), item.uploadUrl || this.uploadUrl || '', true)
    headerFields.forEach(header => xhr.setRequestHeader(header.key, header.text))
    if (this.useMultipart) {
      const formData = new FormData()
      const name = item.file && (item.file as File).name ? (item.file as File).name : null
      if (item.file instanceof Blob && name)
        formData.append(name, item.file, name)
      else
        formData.append(String(name), item.file as Blob)
      formData.append('_charset_', 'UTF-8')
      body = formData
    }
    xhr.upload?.addEventListener('progress', (event: ProgressEvent) => {
      this.fire('uploadProgressed', { item, loaded: event.loaded, total: event.total, aborted: false })
    })
    xhr.onreadystatechange = () => {
      const handler = this.handlers.get(item.id)
      if (xhr.readyState === 4 && !handler?.aborted)
        this.fire('uploadCompleted', { item, responseXHR: { response: xhr.response, responseXML: xhr.responseXML, readyState: xhr.readyState, status: xhr.status, headers: xhr.getAllResponseHeaders() } })
    }
    this.handlers.set(item.id, { xhr, item })
    xhr.send(body)
    this.fire('uploadStarted', { item })
  }

  /** Uploader#terminateItem */
  terminateItem(item: Ui5UploadSetItem) {
    const handler = this.handlers.get(item.id)
    if (!handler)
      return
    handler.xhr.onabort = () => {
      handler.aborted = false
      this.fire('uploadAborted', { item })
    }
    handler.aborted = true
    handler.xhr.abort()
  }

  /** Uploader#downloadItem: opens the URL (or saves the blob when asked for a location). */
  downloadItem(item: Ui5UploadSetItem, headerFields: Ui5UploadSetHeaderField[] = [], askForLocation = false): boolean {
    const url = this.downloadUrl || item.url
    if (!item.url || !url)
      return false
    if (!askForLocation) {
      window.open(url, '_blank', 'noopener')
      return true
    }
    const xhr = this.createXhr()
    xhr.open('GET', url)
    headerFields.forEach(header => xhr.setRequestHeader(header.key, header.text))
    xhr.responseType = 'blob'
    xhr.onload = () => {
      const blob = xhr.response as Blob
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = item.fileName || 'download'
      link.click()
      URL.revokeObjectURL(link.href)
    }
    xhr.send()
    return true
  }
}
