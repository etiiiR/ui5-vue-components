import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5PdfViewerDisplayType = 'Auto' | 'Embedded' | 'Link'
export type Ui5PdfViewerProperty = 'height' | 'width' | 'source' | 'errorMessage' | 'errorPlaceholderMessage' | 'popupHeaderTitle' | 'title' | 'showDownloadButton' | 'displayType' | 'isTrustedSource'
export interface Ui5PdfViewerProps {
  id?: string
  height?: string
  width?: string
  source?: string | null
  errorMessage?: string | null
  errorPlaceholderMessage?: string | null
  popupHeaderTitle?: string | null
  title?: string | null
  showDownloadButton?: boolean
  displayType?: Ui5PdfViewerDisplayType
  isTrustedSource?: boolean
  visible?: boolean
}
export interface Ui5PdfViewerEvent {
  type: 'loaded' | 'error' | 'sourceValidationFailed'
  target: Ui5PdfViewerPublicApi
  parameters: Readonly<{ target?: EventTarget | null }>
  getId: () => string
  getSource: () => Ui5PdfViewerPublicApi
  getParameters: () => Readonly<{ target?: EventTarget | null }>
}
export interface Ui5PdfViewerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getSource: () => string | null
  setSource: (source: string | null) => Ui5PdfViewerPublicApi
  getWidth: () => string
  setWidth: (width: string) => Ui5PdfViewerPublicApi
  getHeight: () => string
  setHeight: (height: string) => Ui5PdfViewerPublicApi
  open: () => Ui5PdfViewerPublicApi
}
