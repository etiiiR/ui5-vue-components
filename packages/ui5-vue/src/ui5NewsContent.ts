import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5NewsContentProps {
  id?: string
  visible?: boolean
  contentText?: string | null
  subheader?: string | null
  size?: 'Auto' | 'XS' | 'S' | 'M' | 'L' | 'XL'
  layoutData?: unknown
  tooltip?: string | null
}

export interface Ui5NewsContentPressEvent {
  readonly type: 'press'
  readonly target: Ui5NewsContentPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5NewsContentPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5NewsContentPressHandler = (event: Ui5NewsContentPressEvent, data?: unknown) => unknown

export interface Ui5NewsContentPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5NewsContentPublicApi
  getContentText: () => string | null
  setContentText: (value: string | null) => Ui5NewsContentPublicApi
  getSubheader: () => string | null
  setSubheader: (value: string | null) => Ui5NewsContentPublicApi
  getAltText: () => string
  getTooltip: () => string | null
  getTooltip_AsString: () => string
  setTooltip: (value: string | null) => Ui5NewsContentPublicApi
  getSize: () => NonNullable<Ui5NewsContentProps['size']>
  setSize: (value: NonNullable<Ui5NewsContentProps['size']>) => Ui5NewsContentPublicApi
  getProperty: (name: 'visible' | 'contentText' | 'subheader' | 'size' | 'tooltip') => boolean | string | null
  setProperty: (name: 'visible' | 'contentText' | 'subheader' | 'size' | 'tooltip', value: boolean | string | null) => Ui5NewsContentPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5NewsContentPublicApi
  destroyLayoutData: () => Ui5NewsContentPublicApi
  getAggregation: { (name: 'layoutData'): unknown, (name: 'tooltip'): string | null, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5NewsContentPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5NewsContentPublicApi
  firePress: () => Ui5NewsContentPublicApi
  attachPress: ((handler: Ui5NewsContentPressHandler, listener?: unknown) => Ui5NewsContentPublicApi) & ((data: unknown, handler: Ui5NewsContentPressHandler, listener?: unknown) => Ui5NewsContentPublicApi)
  detachPress: (handler: Ui5NewsContentPressHandler, listener?: unknown) => Ui5NewsContentPublicApi
}

const allowedTags = new Set(['a', 'abbr', 'bdi', 'blockquote', 'br', 'cite', 'code', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'pre', 'strong', 'span', 'u', 's', 'dl', 'dt', 'dd', 'ul', 'ol', 'li'])
const allowedAttributes = new Set(['style', 'class', 'dir', 'href', 'target', 'title'])

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll('\'', '&#39;')
}

function safeHref(value: string) {
  try {
    const url = new URL(value, globalThis.location?.href ?? 'https://localhost/')
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
  }
  catch {
    return false
  }
}

/** Render the same restricted markup accepted by sap.m.FormattedText. */
export function formatNewsContentHtml(value: string | null | undefined): string {
  if (!value)
    return ''
  if (typeof DOMParser === 'undefined')
    return escapeHtml(value)

  const parsed = new DOMParser().parseFromString(`<div>${value}</div>`, 'text/html')
  const root = parsed.body.firstElementChild
  if (!root)
    return escapeHtml(value)

  function serialize(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE)
      return escapeHtml(node.textContent ?? '')
    if (!(node instanceof Element))
      return ''
    const tag = node.tagName.toLowerCase()
    if (!allowedTags.has(tag))
      return tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' ? '' : [...node.childNodes].map(serialize).join('')
    const attrs = [...node.attributes]
      .filter(attr => allowedAttributes.has(attr.name.toLowerCase()) && !attr.name.toLowerCase().startsWith('on'))
      .filter(attr => attr.name.toLowerCase() !== 'href' || (tag === 'a' && safeHref(attr.value)))
      .map(attr => ` ${attr.name.toLowerCase()}="${escapeHtml(attr.value)}"`)
      .join('')
    const content = [...node.childNodes].map(serialize).join('')
    return tag === 'br' ? `<br${attrs}>` : `<${tag}${attrs}>${content}</${tag}>`
  }

  return [...root.childNodes].map(serialize).join('')
}
