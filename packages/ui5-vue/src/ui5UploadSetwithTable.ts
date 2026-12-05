import type { InjectionKey, Ref } from 'vue'
import type { Ui5UploaderHttpRequestMethod, Ui5UploadSetHeaderField, Ui5UploadState } from './ui5UploadSet'
import { splitUi5UploadSetFileName, ui5IconForMimeType, ui5UploadSetIconByFileType } from './ui5UploadSet'

/** sap.m.upload.UploadItem (the item of an UploadSetwithTable upload or row). */
export interface Ui5UploadItem {
  id: string
  fileName?: string | null
  mediaType?: string | null
  url?: string | null
  uploadUrl?: string | null
  uploadState?: Ui5UploadState | null
  previewable?: boolean
  fileSize?: number
  isTrustedSource?: boolean
  isDirectory?: boolean
  headerFields?: Ui5UploadSetHeaderField[]
  /** The selected file (UploadItem#getFileObject). */
  file?: File | Blob | null
  /** The table row the item was created for (getItemForContext). */
  row?: unknown
}

/** sap.m.upload.UploadItemConfiguration: where the item properties are in a table row. */
export interface Ui5UploadItemConfiguration {
  fileNamePath?: string | null
  mediaTypePath?: string | null
  urlPath?: string | null
  uploadUrlPath?: string | null
  previewablePath?: string | null
  fileSizePath?: string | null
  isTrustedSourcePath?: string | null
  isDirectoryPath?: string | null
}

/** sap.m.UploadSetwithTableActionPlaceHolder */
export type Ui5UploadSetwithTableActionPlaceholderType = 'UploadButtonPlaceholder' | 'CloudFilePickerButtonPlaceholder'

export interface Ui5FileNameValidationConfig {
  mode: 'include' | 'exclude' | 'override'
  characters: string
}

/** sap.m.upload.FilePreviewDialog settings (the previewDialog association). */
export interface Ui5FilePreviewDialogSettings {
  showCarouselArrows?: boolean
  /** Maximum file size (MB) that is previewed. */
  maxFileSizeforPreview?: number | null
  /** Returns the page content of items without a built-in preview. */
  customPageContentHandler?: ((item: Ui5UploadItem) => Promise<unknown>) | null
}

export interface Ui5ItemValidationInfo {
  oItem: Ui5UploadItem
  iTotalItemsForUpload: number
}

export interface Ui5UploadSetwithTableProps {
  fileTypes?: string[] | string | null
  maxFileNameLength?: number | null
  maxFileSize?: number | null
  mediaTypes?: string[] | string | null
  uploadUrl?: string | null
  httpRequestMethod?: Ui5UploaderHttpRequestMethod
  multiple?: boolean
  uploadButtonInvisible?: boolean
  uploadEnabled?: boolean
  /** Resolves with the item to upload it, rejects to cancel (UploadSetwithTable#itemValidationHandler). */
  itemValidationHandler?: ((info: Ui5ItemValidationInfo) => Promise<Ui5UploadItem>) | null
  directory?: boolean
  cloudFilePickerEnabled?: boolean
  cloudFilePickerServiceUrl?: string
  cloudFilePickerButtonText?: string
  fileNameValidationConfig?: Ui5FileNameValidationConfig | null
  uploader?: Ui5UploaderTableItem | null
  headerFields?: Ui5UploadSetHeaderField[]
  rowConfiguration?: Ui5UploadItemConfiguration | null
  /** Settings of the noDataIllustration (defaults: DragFilesToUpload, Small). */
  noDataIllustration?: { illustrationType?: string, illustrationSize?: string, title?: string, description?: string } | null
  previewDialog?: Ui5FilePreviewDialogSettings | null
}

export interface Ui5UploadSetwithTableUploadCompletedEvent {
  item: Ui5UploadItem
  response: unknown
  responseXML: string | null
  responseText: string
  readyState: number
  status: number
  headers: string
}

/** UploadSetwithTable.DEFAULT_INVALID_FILENAME_CHARACTERSET */
export const UI5_UPLOAD_SET_WITH_TABLE_INVALID_FILENAME_CHARACTERS = '\\:/*?"<>|[]{}@#$'
/** UploadItem.FILETYPES / MEDIATYPES */
export const UI5_UPLOAD_ITEM_VDS_FILE_TYPE = '.vds'
export const UI5_UPLOAD_ITEM_VDS_MEDIA_TYPE = 'application/vnd.vds'

/** UploadSetwithTable.getIconForFileType (UploadItem._getIconByMimeType): the mime type icon, else by extension. */
export function ui5UploadSetwithTableIcon(mediaType: string | null | undefined, fileName: string | null | undefined): string {
  return mediaType ? ui5IconForMimeType(mediaType) : ui5UploadSetIconByFileType(fileName)
}

/** UploadSetwithTable.getFileSizeWithUnits */
export function ui5UploadSetwithTableFileSize(fileSize: number | string): string | number {
  if (typeof fileSize !== 'number')
    return fileSize
  const kilobyte = 1024
  const megabyte = kilobyte * 1024
  const gigabyte = megabyte * 1024
  if (fileSize < megabyte)
    return `${(fileSize / kilobyte).toFixed(2)} KB`
  if (fileSize < gigabyte)
    return `${(fileSize / megabyte).toFixed(2)} MB`
  return `${(fileSize / gigabyte).toFixed(2)} GB`
}

/** UploadSetwithTable#setFileNameValidationConfig: throws like SAPUI5 for invalid configurations. */
export function assertUi5FileNameValidationConfig(config: unknown): asserts config is Ui5FileNameValidationConfig | null | undefined {
  if (config === undefined || config === null)
    return
  if (typeof config !== 'object')
    throw new Error('fileNameValidationConfig must be a non-null object with mode and characters properties')
  const keys = Object.keys(config)
  const expected = ['mode', 'characters']
  const missing = expected.filter(key => !keys.includes(key))
  const extra = keys.filter(key => !expected.includes(key))
  if (missing.length || extra.length)
    throw new Error(`fileNameValidationConfig must contain only the following properties: ${expected.join(', ')}. ${missing.length ? `Missing: ${missing.join(', ')}. ` : ''}${extra.length ? `Unexpected: ${extra.join(', ')}.` : ''}`)
  const { mode, characters } = config as Record<string, unknown>
  if (typeof mode !== 'string' || !['include', 'exclude', 'override'].includes(mode))
    throw new Error('fileNameValidationConfig.mode must be one of include, exclude, override')
  if (typeof characters !== 'string')
    throw new Error('fileNameValidationConfig.characters must be a string.')
}

/** UploadSetwithTable#_getFileNameValidationChracters */
export function ui5FileNameValidationCharacters(config: Ui5FileNameValidationConfig | null | undefined): string {
  const defaults = UI5_UPLOAD_SET_WITH_TABLE_INVALID_FILENAME_CHARACTERS
  switch (config?.mode) {
    case 'include':
      return [...new Set((defaults + config.characters).split(''))].join('')
    case 'exclude':
      return [...new Set(config.characters.split(''))].reduce((value, character) => value.split(character).join(''), defaults)
    case 'override':
      return config.characters
    default:
      return defaults
  }
}

export type Ui5RenameValidation = { state: 'None' } | { state: 'Error', key: 'empty' | 'dot' | 'characters', characters?: string }
/** UploadSetwithTable#_handleItemNameValidation (the live validation of the rename input). */
export function validateUi5UploadSetwithTableName(value: string, isUrl: boolean, config: Ui5FileNameValidationConfig | null | undefined): Ui5RenameValidation {
  const name = value.trim()
  if (name === '')
    return { state: 'Error', key: 'empty' }
  if (isUrl && name.includes('.'))
    return { state: 'Error', key: 'dot', characters: '.' }
  const characters = ui5FileNameValidationCharacters(config)
  const escaped = characters.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
  if (characters && new RegExp(`[${escaped}]`).test(name))
    return { state: 'Error', key: 'characters', characters }
  return { state: 'None' }
}

/** UploadSetwithTable#_getFileRenameDialog: the maximum length of the name without its extension. */
export function ui5UploadSetwithTableRenameMaxLength(item: Pick<Ui5UploadItem, 'fileName' | 'url' | 'mediaType'>, maxFileNameLength: number | null | undefined): number {
  const split = splitUi5UploadSetFileName(item.fileName)
  const max = maxFileNameLength || 0
  const extensionLength = split.extension ? split.extension.length + 1 : 0
  if (item.url && !item.mediaType)
    return max ? Math.min(max, 40) - extensionLength : Math.max(0, 40 - extensionLength)
  return Math.max(0, max - extensionLength)
}

function rowValue(row: unknown, path: string | null | undefined): unknown {
  if (!path || row === null || typeof row !== 'object')
    return undefined
  return path.replace(/^\//, '').split('/').reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, row)
}
/**
 * UploadSetwithTable#getItemForContext with the UploadItemConfiguration validators: strings for file name, media type,
 * URL and upload URL, booleans for previewable / trusted source / directory, numbers for the file size.
 */
export function ui5UploadItemForRow(row: unknown, configuration: Ui5UploadItemConfiguration | null | undefined, id: string): Ui5UploadItem {
  const item: Ui5UploadItem = { id, row, previewable: true, fileSize: 0, isTrustedSource: false, isDirectory: false }
  if (!configuration)
    return item
  const string = (path: string | null | undefined) => {
    const value = rowValue(row, path)
    return typeof value === 'string' ? value : undefined
  }
  const boolean = (path: string | null | undefined) => {
    const value = rowValue(row, path)
    return typeof value === 'boolean' ? value : undefined
  }
  const fileName = string(configuration.fileNamePath)
  if (fileName !== undefined)
    item.fileName = fileName
  const mediaType = string(configuration.mediaTypePath)
  if (mediaType !== undefined)
    item.mediaType = mediaType
  const url = string(configuration.urlPath)
  if (url !== undefined)
    item.url = url
  const uploadUrl = string(configuration.uploadUrlPath)
  if (uploadUrl !== undefined)
    item.uploadUrl = uploadUrl
  const previewable = boolean(configuration.previewablePath)
  if (previewable !== undefined)
    item.previewable = previewable
  const fileSize = rowValue(row, configuration.fileSizePath)
  if (typeof fileSize === 'number')
    item.fileSize = fileSize
  const trusted = boolean(configuration.isTrustedSourcePath)
  if (trusted !== undefined)
    item.isTrustedSource = trusted
  const directory = boolean(configuration.isDirectoryPath)
  if (directory !== undefined)
    item.isDirectory = directory
  return item
}

/** FilePreviewDialog: the previewable media types and the extensions of untyped files. */
export const UI5_PREVIEWABLE_MEDIA_TYPES = {
  image: ['image/png', 'image/bmp', 'image/jpeg', 'image/gif'],
  text: ['text/plain'],
  pdf: ['application/pdf', 'application/x-google-chrome-pdf'],
  video: ['video/mpeg', 'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/ogg'],
  vds: ['model/vnd.sap.vds'],
} as const
export type Ui5FilePreviewKind = 'image' | 'text' | 'pdf' | 'video' | 'vds' | 'none'
/** FilePreviewDialog#getPageContent: which page an item gets. */
export function ui5FilePreviewKind(item: Pick<Ui5UploadItem, 'mediaType' | 'fileName'>): Ui5FilePreviewKind {
  let mediaType = item.mediaType ?? ''
  if (!mediaType || mediaType === 'application/octet-stream') {
    const extension = (item.fileName || '').split('.').pop()?.toLowerCase() ?? ''
    mediaType = ({ vds: 'model/vnd.sap.vds', mov: 'video/quicktime', webm: 'video/webm', ogg: 'video/ogg' } as Record<string, string>)[extension] ?? mediaType
  }
  const type = mediaType.toLowerCase()
  for (const [kind, types] of Object.entries(UI5_PREVIEWABLE_MEDIA_TYPES)) {
    if ((types as readonly string[]).includes(type))
      return kind as Ui5FilePreviewKind
  }
  return 'none'
}
/** FilePreviewDialog#isFileSizeWithinMaxLimit */
export function isUi5FileSizeWithinPreviewLimit(item: Pick<Ui5UploadItem, 'fileSize'>, maxFileSizeforPreview: number | null | undefined): boolean {
  const size = item.fileSize ?? 0
  if (!maxFileSizeforPreview || !size)
    return true
  return size <= maxFileSizeforPreview * 1048576
}

// ---------------------------------------------------------------------------------------------------------------------
// sap.m.upload.UploaderTableItem
// ---------------------------------------------------------------------------------------------------------------------

export interface Ui5UploaderTableItemResponse {
  response: unknown
  responseXML: Document | null
  responseText: string
  readyState: number
  status: number
  headers: string
}
export interface Ui5UploaderTableItemListeners {
  uploadStarted?: (event: { item: Ui5UploadItem }) => void
  uploadProgressed?: (event: { item: Ui5UploadItem, loaded: number, total: number, aborted: boolean }) => void
  uploadCompleted?: (event: { item: Ui5UploadItem, responseXHR: Ui5UploaderTableItemResponse }) => void
  uploadTerminated?: (event: { item: Ui5UploadItem }) => void
}

/**
 * sap.m.upload.UploaderTableItem: XMLHttpRequest uploads of UploadSetwithTable items (raw or multipart), with header
 * fields, progress, completion (also reported, with status 0, when the browser is offline), termination and download.
 */
export class Ui5UploaderTableItem {
  uploadUrl: string | null
  downloadUrl: string | null
  httpRequestMethod: Ui5UploaderHttpRequestMethod
  useMultipart: boolean
  createXhr: () => XMLHttpRequest = () => new XMLHttpRequest()
  isOnline: () => boolean = () => typeof navigator === 'undefined' || navigator.onLine !== false
  private handlers = new Map<string, { xhr: XMLHttpRequest, item: Ui5UploadItem, aborted?: boolean }>()
  private listeners: Ui5UploaderTableItemListeners[] = []

  constructor(settings: { uploadUrl?: string | null, downloadUrl?: string | null, httpRequestMethod?: Ui5UploaderHttpRequestMethod, useMultipart?: boolean } = {}) {
    this.uploadUrl = settings.uploadUrl ?? null
    this.downloadUrl = settings.downloadUrl ?? null
    this.httpRequestMethod = settings.httpRequestMethod ?? 'Post'
    this.useMultipart = settings.useMultipart ?? false
  }

  attach(listeners: Ui5UploaderTableItemListeners) {
    this.listeners.push(listeners)
    return () => {
      this.listeners = this.listeners.filter(entry => entry !== listeners)
    }
  }

  private fire<K extends keyof Ui5UploaderTableItemListeners>(name: K, event: Parameters<NonNullable<Ui5UploaderTableItemListeners[K]>>[0]) {
    for (const listeners of this.listeners)
      (listeners[name] as ((value: typeof event) => void) | undefined)?.(event)
  }

  /** Uploader#uploadItem */
  uploadItem(item: Ui5UploadItem, headerFields: Ui5UploadSetHeaderField[] = []) {
    const xhr = this.createXhr()
    let body: Blob | FormData | null = item.file ?? null
    xhr.open(this.httpRequestMethod.toUpperCase(), item.uploadUrl || this.uploadUrl || '', true)
    headerFields.forEach(header => xhr.setRequestHeader(header.key, header.text))
    xhr.upload?.addEventListener('progress', (event: ProgressEvent) => this.fire('uploadProgressed', { item, loaded: event.loaded, total: event.total, aborted: false }))
    xhr.onreadystatechange = () => {
      if (xhr.readyState === 4 && !this.handlers.get(item.id)?.aborted)
        this.fire('uploadCompleted', { item, responseXHR: { response: xhr.response, responseXML: xhr.responseXML, responseText: xhr.responseText, readyState: xhr.readyState, status: xhr.status, headers: xhr.getAllResponseHeaders() } })
    }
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
    this.handlers.set(item.id, { xhr, item })
    if (!this.isOnline()) {
      this.fire('uploadStarted', { item })
      this.fire('uploadCompleted', { item, responseXHR: { response: null, responseXML: null, responseText: JSON.stringify({ error: 'Internet is offline. Please check your connection and try again.' }), readyState: 4, status: 0, headers: '' } })
      return
    }
    xhr.send(body)
    this.fire('uploadStarted', { item })
  }

  /** Uploader#terminateItem */
  terminateItem(item: Ui5UploadItem) {
    const handler = this.handlers.get(item.id)
    if (!handler)
      return
    handler.xhr.onabort = () => {
      handler.aborted = false
      this.fire('uploadTerminated', { item })
    }
    handler.aborted = true
    handler.xhr.abort()
  }

  /** Uploader#download: opens the URL, or saves the response when asked for a location. */
  download(item: Ui5UploadItem, headerFields: Ui5UploadSetHeaderField[] = [], askForLocation = false): boolean {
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
      const split = splitUi5UploadSetFileName(item.fileName)
      const response = xhr.response as Blob | string
      const blob = response instanceof Blob ? response : new Blob([response], { type: item.mediaType || 'text/plain' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `${split.name}.${split.extension}`
      link.click()
      URL.revokeObjectURL(link.href)
    }
    xhr.send()
    return true
  }
}

/** What the plugin shares with its ActionsPlaceholders. */
export interface Ui5UploadSetwithTableContext {
  /** Renders the action of a placeholder (the upload FileUploader or the cloud file picker button), or null. */
  renderAction: (placeholderFor: Ui5UploadSetwithTableActionPlaceholderType) => import('vue').VNode | null
  uploadEnabled: Ref<boolean>
}
export const ui5UploadSetwithTableKey: InjectionKey<Ui5UploadSetwithTableContext> = Symbol('ui5UploadSetwithTable')
