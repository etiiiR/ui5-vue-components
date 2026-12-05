import type { Ui5ButtonType } from './ui5Button'

export type Ui5FileUploaderHttpRequestMethod = 'POST' | 'PUT'
export type Ui5FileUploaderValueState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'

/** sap.ui.unified.FileUploaderParameter: a name / value pair sent as form field or request header. */
export class Ui5FileUploaderParameter {
  private name: string | null
  private value: string | null
  constructor(settings: { name?: string | null, value?: string | null } = {}) {
    this.name = settings.name ?? null
    this.value = settings.value ?? null
  }

  getName() {
    return this.name
  }

  setName(value: string | null) {
    this.name = value
    return this
  }

  getValue() {
    return this.value
  }

  setValue(value: string | null) {
    this.value = value
    return this
  }
}

/** sap.ui.unified.FileUploaderXHRSettings: settings of the XMLHttpRequest of sendXHR uploads. */
export class Ui5FileUploaderXHRSettings {
  private withCredentials: boolean
  constructor(settings: { withCredentials?: boolean } = {}) {
    this.withCredentials = settings.withCredentials ?? false
  }

  getWithCredentials() {
    return this.withCredentials
  }

  setWithCredentials(value: boolean) {
    this.withCredentials = value
    return this
  }
}

export type Ui5FileUploaderParameterInput = Ui5FileUploaderParameter | { name?: string | null, value?: string | null }
export type Ui5FileUploaderXHRSettingsInput = Ui5FileUploaderXHRSettings | { withCredentials?: boolean }

export interface Ui5FileUploaderProps {
  id?: string
  value?: string
  enabled?: boolean
  uploadUrl?: string
  name?: string | null
  width?: string
  uploadOnChange?: boolean
  additionalData?: string | null
  sameFilenameAllowed?: boolean
  buttonText?: string | null
  /** File extensions without the dot (string arrays, or a comma separated string like SAPUI5 setFileType). */
  fileType?: string[] | string | null
  multiple?: boolean
  /** Maximum file size in MB. */
  maximumFileSize?: number | null
  mimeType?: string[] | string | null
  sendXHR?: boolean
  httpRequestMethod?: Ui5FileUploaderHttpRequestMethod
  placeholder?: string | null
  /** The browse button style (Transparent, Emphasized, ... a sap.m.ButtonType). */
  style?: string | null
  buttonOnly?: boolean
  useMultipart?: boolean
  maximumFilenameLength?: number | null
  valueState?: Ui5FileUploaderValueState
  valueStateText?: string | null
  icon?: string
  iconHovered?: string
  iconSelected?: string
  iconFirst?: boolean
  iconOnly?: boolean
  directory?: boolean
  required?: boolean
  tooltip?: string | null
  /** The parameters aggregation: hidden form fields (and multipart fields of sendXHR uploads). */
  parameters?: Ui5FileUploaderParameterInput[]
  /** The headerParameters aggregation: request headers of sendXHR uploads (for example X-CSRF-Token). */
  headerParameters?: Ui5FileUploaderParameterInput[]
  xhrSettings?: Ui5FileUploaderXHRSettingsInput | null
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  /** sap.ui.unified.IProcessableBlobs#getProcessedBlobsFromArray, used by upload(true). */
  processBlobs?: ((blobs: Blob[]) => Promise<Blob[]>) | null
  /**
   * Internal: the browse button type, for parents inside toolbars (sap.m.upload.UploadSet). Vue's mergeProps turns a
   * string `style` into CSS whenever the toolbar clones its content, so `style` cannot reach the uploader there.
   */
  _buttonType?: string
}

export interface Ui5FileUploaderRequestHeader {
  name: string | null
  value: string | null
}
export interface Ui5FileUploaderChangeEvent { id?: string, newValue: string, files: File[] }
export interface Ui5FileUploaderUploadCompleteEvent {
  fileName?: string
  response?: string
  readyStateXHR?: number
  status?: number
  responseRaw?: string
  headers?: Record<string, string>
  requestHeaders?: Ui5FileUploaderRequestHeader[]
}
export interface Ui5FileUploaderTypeMissmatchEvent { fileName: string, fileType?: string, mimeType?: string }
export interface Ui5FileUploaderFileSizeExceedEvent { fileName: string, fileSize: number }
export interface Ui5FileUploaderFileNameEvent { fileName: string }
export interface Ui5FileUploaderProgressEvent { lengthComputable: boolean, loaded: number, total: number, fileName: string, requestHeaders: Ui5FileUploaderRequestHeader[] }
export interface Ui5FileUploaderRequestEvent { fileName?: string | null, requestHeaders?: Ui5FileUploaderRequestHeader[] | null }

export function normalizeUi5FileUploaderParameter(parameter: Ui5FileUploaderParameterInput): Ui5FileUploaderRequestHeader {
  return parameter instanceof Ui5FileUploaderParameter ? { name: parameter.getName(), value: parameter.getValue() } : { name: parameter.name ?? null, value: parameter.value ?? null }
}
export function ui5FileUploaderWithCredentials(settings: Ui5FileUploaderXHRSettingsInput | null | undefined): boolean | undefined {
  if (!settings)
    return undefined
  return settings instanceof Ui5FileUploaderXHRSettings ? settings.getWithCredentials() : Boolean(settings.withCredentials)
}

/** FileUploader#_convertTypesToArray */
export function ui5FileUploaderTypes(value: string[] | string | null | undefined): string[] | null {
  if (typeof value === 'string')
    return value === '' ? [] : value.split(',').map(type => type.trim())
  return value ?? null
}

/** FileUploader#_getAcceptedTypes: ".ext" file types followed by the mime types. */
export function ui5FileUploaderAcceptedTypes(fileType: string[] | null, mimeType: string[] | null): string {
  return [...(fileType ?? []).map(type => type.startsWith('.') ? type : `.${type}`), ...(mimeType ?? [])].join(',')
}

/** FileUploader#_generateInputValue: the quoted names of the selected files. */
export function ui5FileUploaderInputValue(files: ArrayLike<{ name: string }>): string {
  let value = ''
  for (let i = 0; i < files.length; i++)
    value = `${value}"${files[i]!.name}" `
  return value
}

/** FileUploader#_updateButtonType: the browse button type of a value state. */
export function ui5FileUploaderButtonType(valueState: Ui5FileUploaderValueState): Ui5ButtonType {
  switch (valueState) {
    case 'Error': return 'Reject'
    case 'Success': return 'Accept'
    case 'Warning': return 'Attention'
    default: return 'Default'
  }
}

export type Ui5FileUploaderViolation
  = | { type: 'fileSizeExceed', event: Ui5FileUploaderFileSizeExceedEvent }
    | { type: 'filenameLengthExceed', event: Ui5FileUploaderFileNameEvent }
    | { type: 'typeMissmatch', event: Ui5FileUploaderTypeMissmatchEvent }

export interface Ui5FileUploaderValidationResult {
  allowed: boolean
  /** Empty files are reported (fileEmpty) but allowed. */
  emptyFiles: string[]
  violation?: Ui5FileUploaderViolation
}

/** FileUploader#_isFilenameTooLong */
export function ui5FileUploaderFilenameTooLong(fileName: string, maximumFilenameLength: number | null | undefined): boolean {
  return Boolean(maximumFilenameLength) && fileName.length > maximumFilenameLength!
}

/**
 * FileUploader#_areFilesAllowed: size (MB), empty files, filename length, mime type (exact, star or pattern match) and
 * file extension (case-insensitive). The first violation stops the validation, like the SAPUI5 events.
 */
export function validateUi5FileUploaderFiles(files: ArrayLike<{ name: string, type?: string, size: number }>, options: { maximumFileSize?: number | null, maximumFilenameLength?: number | null, mimeType?: string[] | null, fileType?: string[] | null }): Ui5FileUploaderValidationResult {
  const emptyFiles: string[] = []
  for (let i = 0; i < files.length; i++) {
    const file = files[i]!
    const name = file.name
    const type = file.type || 'unknown'
    const size = file.size / 1024 / 1024
    if (options.maximumFileSize && size > options.maximumFileSize)
      return { allowed: false, emptyFiles, violation: { type: 'fileSizeExceed', event: { fileName: name, fileSize: size } } }
    if (size === 0)
      emptyFiles.push(name)
    if (ui5FileUploaderFilenameTooLong(name, options.maximumFilenameLength))
      return { allowed: false, emptyFiles, violation: { type: 'filenameLengthExceed', event: { fileName: name } } }
    const mimeTypes = options.mimeType ?? []
    if (mimeTypes.length > 0) {
      const matches = mimeTypes.some(mime => type === mime || mime === '*/*' || matchesPattern(type, mime))
      if (!matches && type !== 'unknown')
        return { allowed: false, emptyFiles, violation: { type: 'typeMissmatch', event: { fileName: name, mimeType: type } } }
    }
    const fileTypes = options.fileType ?? []
    if (fileTypes.length > 0) {
      const index = name.lastIndexOf('.')
      const ending = index === -1 ? '' : name.slice(index + 1)
      if (!fileTypes.some(fileType => ending.toLowerCase() === fileType.toLowerCase()))
        return { allowed: false, emptyFiles, violation: { type: 'typeMissmatch', event: { fileName: name, fileType: ending } } }
    }
  }
  return { allowed: true, emptyFiles }
}
/** String#match with the mime type as a regular expression (like SAPUI5 sType.match(aMimeTypes[j])). */
function matchesPattern(type: string, pattern: string) {
  try {
    return new RegExp(pattern).test(type)
  }
  catch {
    return false
  }
}

/** The headers of XMLHttpRequest#getAllResponseHeaders as an object (FileUploader#sendFiles). */
export function parseUi5FileUploaderResponseHeaders(plain: string | null | undefined): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const line of (plain ?? '').split('\r\n')) {
    if (!line)
      continue
    const index = line.indexOf(': ')
    headers[line.substring(0, index)] = line.substring(index + 2)
  }
  return headers
}
