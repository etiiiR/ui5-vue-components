import type { Ui5UploadSetListMode, Ui5UploadSetObjectAttribute, Ui5UploadSetObjectMarker, Ui5UploadSetObjectStatus } from './ui5UploadSet'

/**
 * sap.m.UploadCollectionItem as data.
 * @deprecated Since 1.88 (like sap.m.UploadCollection): use Ui5UploadSet or Ui5UploadSetwithTable.
 */
export interface Ui5UploadCollectionItem {
  id: string
  documentId?: string | null
  fileName?: string | null
  mimeType?: string | null
  thumbnailUrl?: string | null
  url?: string | null
  enableEdit?: boolean
  enableDelete?: boolean
  visibleEdit?: boolean
  visibleDelete?: boolean
  ariaLabelForPicture?: string | null
  selected?: boolean
  tooltip?: string | null
  attributes?: Ui5UploadSetObjectAttribute[]
  statuses?: Ui5UploadSetObjectStatus[]
  markers?: Ui5UploadSetObjectMarker[]
}

/**
 * sap.m.UploadCollectionParameter: a name / value pair (header parameter or form parameter).
 * @deprecated Since 1.88.
 */
export interface Ui5UploadCollectionParameter {
  name: string
  value: string
}

/** @deprecated Since 1.88: use Ui5UploadSet or Ui5UploadSetwithTable (see the migration notes in the docs). */
export interface Ui5UploadCollectionProps {
  id?: string
  items?: Ui5UploadCollectionItem[]
  fileType?: string[] | null
  maximumFilenameLength?: number | null
  maximumFileSize?: number | null
  mimeType?: string[] | null
  multiple?: boolean
  noDataText?: string | null
  noDataDescription?: string | null
  sameFilenameAllowed?: boolean
  showSeparators?: 'All' | 'Inner' | 'None'
  uploadEnabled?: boolean
  uploadUrl?: string
  instantUpload?: boolean
  numberOfAttachmentsText?: string | null
  mode?: Ui5UploadSetListMode
  uploadButtonInvisible?: boolean
  terminationEnabled?: boolean
  headerParameters?: Ui5UploadCollectionParameter[]
  parameters?: Ui5UploadCollectionParameter[]
}

/** The UploadCollection change event: the app may add header / form parameters before the upload (SAPUI5 pattern). */
export interface Ui5UploadCollectionChangeEvent {
  files: File[]
  addHeaderParameter: (parameter: Ui5UploadCollectionParameter) => void
  addParameter: (parameter: Ui5UploadCollectionParameter) => void
}
export interface Ui5UploadCollectionUploadFile {
  fileName: string
  responseRaw: unknown
  reponse?: string
  status: number
  headers: Record<string, string>
  requestHeaders: Array<{ name: string | null, value: string | null }>
}
export interface Ui5UploadCollectionUploadCompleteEvent {
  files: Ui5UploadCollectionUploadFile[]
  readyStateXHR: number
  response: string | undefined
  status: number
  getParameter: (name: string) => unknown
}
export interface Ui5UploadCollectionRequestEvent {
  fileName: string
  getHeaderParameter: (name?: string) => Ui5UploadCollectionParameter | Ui5UploadCollectionParameter[] | undefined
  addHeaderParameter?: (parameter: Ui5UploadCollectionParameter) => void
}

/** UploadCollection._splitFilename: the extension keeps its dot. */
export function splitUi5UploadCollectionFilename(fileName: string): { name: string, extension: string } {
  const parts = fileName.split('.')
  if (parts.length === 1)
    return { name: parts.pop() ?? '', extension: '' }
  const extension = `.${parts.pop()}`
  return { name: parts.join('.'), extension }
}

/** UploadCollection._placeholderCamera */
export const UI5_UPLOAD_COLLECTION_PLACEHOLDER_CAMERA = 'sap-icon://card'
/** UploadCollection#_getIconFromFilename */
export function ui5UploadCollectionIcon(fileName: string | null | undefined): string {
  switch (splitUi5UploadCollectionFilename(fileName ?? '').extension.toLowerCase()) {
    case '.bmp':
    case '.jpg':
    case '.jpeg':
    case '.png':
      return UI5_UPLOAD_COLLECTION_PLACEHOLDER_CAMERA
    case '.csv':
    case '.xls':
    case '.xlsx':
      return 'sap-icon://excel-attachment'
    case '.doc':
    case '.docx':
    case '.odt':
      return 'sap-icon://doc-attachment'
    case '.pdf':
      return 'sap-icon://pdf-attachment'
    case '.ppt':
    case '.pptx':
      return 'sap-icon://ppt-attachment'
    case '.txt':
      return 'sap-icon://document-text'
    default:
      return 'sap-icon://document'
  }
}

/** UploadCollection#_fillList: the item position classes (single / first / last / inner). */
export function ui5UploadCollectionListItemClass(index: number, count: number): string {
  if (index === 0 && count === 1)
    return 'sapMUCListSingleItem'
  if (index === 0)
    return 'sapMUCListFirstItem'
  if (index === count - 1)
    return 'sapMUCListLastItem'
  return 'sapMUCListItem'
}

/** UploadCollection#_handleOk: the outcome of renaming an item. */
export function validateUi5UploadCollectionRename(item: Pick<Ui5UploadCollectionItem, 'id' | 'fileName'>, newName: string, items: Array<Pick<Ui5UploadCollectionItem, 'id' | 'fileName'>>, sameFilenameAllowed: boolean): { result: 'empty' | 'exists' | 'unchanged' | 'renamed', fileName?: string } {
  const split = splitUi5UploadCollectionFilename(item.fileName ?? '')
  const name = newName.trim()
  if (!name)
    return { result: 'empty' }
  const fileName = name + split.extension
  if (fileName === item.fileName)
    return { result: 'unchanged' }
  if (!sameFilenameAllowed && items.some(entry => entry.id !== item.id && entry.fileName === fileName))
    return { result: 'exists' }
  return { result: 'renamed', fileName }
}
