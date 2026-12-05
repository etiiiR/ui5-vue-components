import { evaluateUi5CardExpression } from './ui5CardExpression'

/**
 * sap.ui.integration public runtime contracts (SAPUI5 1.153): the Host, the Extension, ActionDefinition, the card
 * manifest data section and a typed request / binding service. Network access goes through the Host (destinations,
 * CSRF tokens, request modification, fetch), not through component state.
 */
export type Ui5CardActionType = 'Navigation' | 'Submit' | 'Custom' | 'DateChange' | 'MonthChange' | 'ShowCard' | 'HideCard'
export type Ui5CardDataMode = 'Active' | 'Inactive' | 'Auto'
export type Ui5CardDisplayVariant = 'CompactHeader' | 'SmallHeader' | 'StandardHeader' | 'Small' | 'Standard' | 'Large'
export type Ui5CardPreviewMode = 'Off' | 'MockData' | 'Abstract'
export type Ui5CardBlockingMessageType = 'Error' | 'NoData' | 'Information'
export type Ui5CardButtonType = 'Default' | 'Back' | 'Accept' | 'Reject' | 'Transparent' | 'Ghost' | 'Up' | 'Unstyled' | 'Emphasized' | 'Critical' | 'Negative' | 'Success' | 'Neutral' | 'Attention'

/** sap.ui.integration.ActionDefinition (and the CardMenuAction object type). */
export interface Ui5ActionDefinition {
  type?: Ui5CardActionType
  text?: string
  icon?: string
  buttonType?: Ui5CardButtonType
  enabled?: boolean
  visible?: boolean
  parameters?: Record<string, unknown>
  startsSection?: boolean
  actionDefinitions?: Ui5ActionDefinition[]
  onPress?: () => void
  formData?: Record<string, unknown>
}

export interface Ui5CardActionEvent {
  card: Ui5CardInterface
  actionConfig: Record<string, unknown>
  parameters: Record<string, unknown>
  formData?: Record<string, unknown>
  type: Ui5CardActionType
  /** Call to stop the default handling (allowPreventDefault). */
  preventDefault: () => void
}

export interface Ui5CardDataRequest {
  url: string
  method?: string
  mode?: 'cors' | 'no-cors' | 'same-origin'
  parameters?: Record<string, unknown>
  headers?: Record<string, string>
  retryAfter?: number
  withCredentials?: boolean
  timeout?: number
  /** CSRF token configuration; the Host supplies the token. */
  csrf?: { name: string, url?: string }
  body?: unknown
  parameterEncoding?: 'json' | 'form'
}

export interface Ui5CardDataSection {
  request?: Ui5CardDataRequest
  json?: unknown
  path?: string
  /** Seconds between automatic refreshes (data section updateInterval). */
  updateInterval?: number
  /** Name of an Extension request (`extension` data section). */
  extension?: { method: string, args?: unknown[] }
  mockData?: unknown
}

export interface Ui5CardManifest {
  'sap.app': { id: string, type?: string, title?: string, subTitle?: string, applicationVersion?: { version: string } }
  'sap.card': {
    type: 'List' | 'Table' | 'Object' | 'Analytical' | 'Calendar' | 'Timeline' | 'Component' | 'WebPage' | 'AdaptiveCard'
    extension?: string
    configuration?: {
      parameters?: Record<string, { value?: unknown, type?: string, label?: string }>
      destinations?: Record<string, { name: string, defaultUrl?: string }>
      filters?: Record<string, unknown>
      csrfTokens?: Record<string, { data: Ui5CardDataSection }>
      actionHandlers?: { submit?: Ui5CardDataRequest }
      childCards?: Record<string, { manifest: string | Ui5CardManifest, baseUrl?: string }>
      /** Renders Adaptive Card text as markdown. */
      enableMarkdown?: boolean
      /** `delay` (ms): the loading placeholders stay still that long before they shimmer. */
      loadingPlaceholders?: { delay?: number | string }
    }
    data?: Ui5CardDataSection
    header?: Record<string, unknown>
    content?: Record<string, unknown>
    footer?: Record<string, unknown>
  }
}

export interface Ui5CardInterface {
  getParameters: () => Record<string, unknown>
  getManifest: () => Ui5CardManifest | null
  refreshData: () => void
}

export interface Ui5CardRequestSettings { requestId?: string, [key: string]: unknown }

/** sap.ui.integration.Host: the public API a card host implements. */
export interface Ui5Host {
  actions?: Ui5ActionDefinition[]
  resolveDestination?: (destinationName: string, card: Ui5CardInterface) => string | Promise<string> | null | undefined
  getCsrfToken?: (config: { name: string, url?: string }) => Promise<string | undefined> | undefined
  csrfTokenFetched?: (config: { name: string }, token: Promise<string>) => void
  csrfTokenExpired?: (config: { name: string }) => void
  getContextValue?: (path: string) => Promise<unknown>
  getDestinations?: () => Promise<Array<{ name: string }>>
  getContexts?: () => Promise<Record<string, unknown>>
  modifyRequestHeaders?: (headers: Record<string, string>, settings: Ui5CardRequestSettings, card: Ui5CardInterface) => Record<string, string>
  modifyRequest?: (request: Ui5FetchRequest, settings: Ui5CardRequestSettings, card: Ui5CardInterface) => Ui5FetchRequest
  fetch?: (resource: string, options: Ui5FetchOptions, settings: Ui5CardRequestSettings, card: Ui5CardInterface) => Promise<Response>
  onAction?: (event: Ui5CardActionEvent) => void
  onCardConfigurationChange?: (event: { card: Ui5CardInterface, changes: Record<string, unknown> }) => void
  onCardStateChanged?: (event: { card: Ui5CardInterface }) => void
  onCardInitialized?: (event: { card: Ui5CardInterface }) => void
}

/** sap.ui.integration.Extension: card-specific logic loaded with the card. */
export interface Ui5CardExtension {
  actions?: Ui5ActionDefinition[]
  formatters?: Record<string, (...args: never[]) => unknown>
  onCardReady?: () => void
  loadDependencies?: () => Promise<void>
  fetch?: (resource: string, options: Ui5FetchOptions, settings: Ui5CardRequestSettings) => Promise<Response>
  overrideBlockingMessage?: (message: Ui5CardBlockingMessage) => Ui5CardBlockingMessage | null
  onAction?: (event: Ui5CardActionEvent) => void
  /** Methods callable from a data section `extension`. */
  [method: string]: unknown
}

export interface Ui5FetchOptions {
  method?: string
  headers?: Record<string, string>
  body?: string
  mode?: string
  credentials?: 'include' | 'same-origin' | 'omit'
  signal?: AbortSignal
}
export interface Ui5FetchRequest { resource: string, options: Ui5FetchOptions }

export interface Ui5CardBlockingMessage { type: Ui5CardBlockingMessageType, title?: string, description?: string, httpResponse?: { status: number, statusText: string } }

export class Ui5CardRequestError extends Error {
  constructor(message: string, readonly status?: number, readonly statusText?: string) {
    super(message)
    this.name = 'Ui5CardRequestError'
  }
}

export interface Ui5CardModels {
  /** The data of the card's data section (the default model, "/path"). */
  data?: unknown
  parameters?: Record<string, { value?: unknown }>
  filters?: Record<string, { value?: unknown }>
  context?: Record<string, unknown>
  [model: string]: unknown
}

export function getUi5CardValue(source: unknown, path: string): unknown {
  let current: unknown = source
  for (const segment of path.split('/').filter(Boolean)) {
    if (current === null || current === undefined || typeof current !== 'object')
      return undefined
    if (!Object.hasOwn(current, segment))
      return undefined
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

/**
 * The card binding syntax: `{/path}` (data model), `{model>/path}` (named model), and the manifest placeholders
 * `{{parameters.name}}`, `{{destinations.name}}` (resolved separately). A string that is exactly one binding keeps its type.
 */
export function resolveUi5CardBinding(template: unknown, models: Ui5CardModels, formatters: Record<string, (...args: never[]) => unknown> = {}): unknown {
  const lookup = (expression: string) => {
    const [model, path] = expression.includes('>') ? expression.split('>', 2) as [string, string] : ['data', expression]
    return Object.hasOwn(models, model || 'data') ? getUi5CardValue(models[model || 'data'], path) : undefined
  }
  if (Array.isArray(template))
    return template.map(entry => resolveUi5CardBinding(entry, models, formatters))
  if (template && typeof template === 'object') {
    const config = template as Record<string, unknown>
    if (typeof config.formatter === 'string' && Object.hasOwn(formatters, config.formatter)) {
      const inputs = typeof config.path === 'string'
        ? [lookup(config.path)]
        : Array.isArray(config.parts)
          ? config.parts.map(part => typeof part?.path === 'string' ? lookup(part.path) : undefined)
          : []
      return (formatters[config.formatter] as (...args: unknown[]) => unknown)(...inputs)
    }
    return Object.fromEntries(Object.entries(config).map(([key, value]) => [key, resolveUi5CardBinding(value, models, formatters)]))
  }
  if (typeof template !== 'string')
    return template
  const expression = /^\{=([\s\S]*)\}$/.exec(template)
  if (expression)
    return evaluateUi5CardExpression(expression[1]!, lookup)
  const single = /^\{([^{}>=][^{}]*)\}$/.exec(template)
  if (single)
    return lookup(single[1]!)
  return template.replace(/\{\{[^{}]*\}\}|\{([^{}>=][^{}]*)\}/g, (match, expression?: string) => {
    if (expression === undefined) {
      const formatter = /^\{\{formatters\.(\w+)\}\}$/.exec(match)?.[1]
      return formatter && Object.hasOwn(formatters, formatter) ? String((formatters[formatter] as () => unknown)() ?? '') : match
    }
    const value = lookup(expression)
    return value === undefined || value === null ? '' : String(value)
  })
}

/** Replaces `{{parameters.x}}` / `{{destinations.x}}` placeholders. Destinations are resolved by the Host. */
export async function resolveUi5CardPlaceholders(template: string, ctx: { parameters: Record<string, unknown>, destination: (name: string) => Promise<string> }): Promise<string> {
  const matches = [...template.matchAll(/\{\{(parameters|destinations)\.([\w.-]+)\}\}/g)]
  let result = template
  for (const match of matches) {
    const value = match[1] === 'parameters' ? String(ctx.parameters[match[2]!] ?? '') : await ctx.destination(match[2]!)
    result = result.replace(match[0], value)
  }
  return result
}

export interface Ui5CardDataServiceOptions {
  card: Ui5CardInterface
  host?: Ui5Host | null
  extension?: Ui5CardExtension | null
  parameters?: Record<string, unknown>
  destinations?: Record<string, { name: string, defaultUrl?: string }>
  baseUrl?: string
  fetchImplementation?: (resource: string, options: Ui5FetchOptions) => Promise<Response>
}

/** Host#getDestination: rejects when the host cannot resolve it. */
export async function getUi5HostDestination(host: Ui5Host | null | undefined, name: string, card: Ui5CardInterface) {
  if (typeof host?.resolveDestination !== 'function')
    return Promise.reject(new Error(`Could not resolve destination '${name}'. There is no 'resolveDestination' callback function configured in the host.`))
  const value = host.resolveDestination(name, card)
  if (value === null || value === undefined)
    return Promise.reject(new Error(`Destination '${name}' could not be resolved by the host.`))
  return value
}

export function createUi5CardDataService(options: Ui5CardDataServiceOptions) {
  const { card, host, extension } = options
  const csrfTokens = new Map<string, Promise<string | undefined>>()

  async function destination(key: string) {
    const config = options.destinations?.[key]
    if (!config)
      throw new Error(`Destination '${key}' is not defined in the card manifest.`)
    try {
      return await getUi5HostDestination(host, config.name, card)
    }
    catch (error) {
      if (config.defaultUrl !== undefined)
        return config.defaultUrl
      throw error
    }
  }

  async function csrf(config: { name: string, url?: string }, settings: Ui5CardRequestSettings) {
    if (!csrfTokens.has(config.name)) {
      const token = Promise.resolve(host?.getCsrfToken?.(config))
      csrfTokens.set(config.name, token)
      host?.csrfTokenFetched?.(config, token as Promise<string>)
    }
    void settings
    return csrfTokens.get(config.name)!
  }

  async function request(config: Ui5CardDataRequest, signal?: AbortSignal): Promise<unknown> {
    const parameters = options.parameters ?? {}
    const resolve = (text: string) => resolveUi5CardPlaceholders(text, { parameters, destination })
    let url = await resolve(config.url)
    if (options.baseUrl) {
      const base = typeof document === 'undefined' ? options.baseUrl : new URL(options.baseUrl, document.baseURI)
      url = new URL(url, base).href
    }
    const query = Object.entries(config.parameters ?? {})
    const method = (config.method ?? 'GET').toUpperCase()
    let body: string | undefined
    if (query.length) {
      if (method === 'GET' || method === 'HEAD') {
        const search = new URLSearchParams()
        for (const [key, value] of query)
          search.set(key, String(await resolve(String(value))))
        url += `${url.includes('?') ? '&' : '?'}${search}`
      }
      else {
        const resolved = await Promise.all(query.map(async ([key, value]) => [key, typeof value === 'string' ? await resolve(value) : value] as const))
        body = config.parameterEncoding === 'form'
          ? new URLSearchParams(resolved.map(([key, value]) => [key, String(value ?? '')])).toString()
          : JSON.stringify(Object.fromEntries(resolved))
      }
    }
    else if (config.body !== undefined) {
      body = typeof config.body === 'string' ? config.body : JSON.stringify(config.body)
    }
    const settings: Ui5CardRequestSettings = { ...config }
    let headers: Record<string, string> = { Accept: 'application/json, text/plain, */*', ...(body && method !== 'GET' ? { 'Content-Type': config.parameterEncoding === 'form' ? 'application/x-www-form-urlencoded' : 'application/json' } : {}) }
    for (const [key, value] of Object.entries(config.headers ?? {})) {
      const existing = Object.keys(headers).find(name => name.toLowerCase() === key.toLowerCase())
      if (existing)
        delete headers[existing]
      headers[key] = await resolve(value)
    }
    if (config.csrf) {
      const token = await csrf(config.csrf, settings)
      if (token)
        headers[config.csrf.name] = token
    }
    headers = host?.modifyRequestHeaders?.(headers, settings, card) ?? headers
    let fetchRequest: Ui5FetchRequest = { resource: url, options: { method, headers, body, mode: config.mode, credentials: config.withCredentials ? 'include' : undefined, signal } }
    fetchRequest = host?.modifyRequest?.(fetchRequest, settings, card) ?? fetchRequest
    // The data section requests go through Host#fetch (Extension#fetch delegates to the Host too).
    const doFetch = host?.fetch
      ? (resource: string, opts: Ui5FetchOptions) => host.fetch!(resource, opts, settings, card)
      : (options.fetchImplementation ?? ((resource: string, opts: Ui5FetchOptions) => fetch(resource, opts as RequestInit)))
    const response = await doFetch(fetchRequest.resource, fetchRequest.options)
    if (response.status === 403 && config.csrf) {
      host?.csrfTokenExpired?.(config.csrf)
      csrfTokens.delete(config.csrf.name)
    }
    if (!response.ok)
      throw new Ui5CardRequestError(`Request failed: ${response.status} ${response.statusText}`.trim(), response.status, response.statusText)
    const text = await response.text()
    if (!text)
      return undefined
    try {
      return JSON.parse(text)
    }
    catch {
      return text
    }
  }

  /** Loads a data section: static json, an Extension method, or a request; then applies the `path`. */
  async function load(section: Ui5CardDataSection, signal?: AbortSignal): Promise<unknown> {
    let data: unknown
    if (section.json !== undefined) {
      data = section.json
    }
    else if (section.extension) {
      const method = extension?.[section.extension.method]
      if (typeof method !== 'function')
        throw new Error(`Extension method '${section.extension.method}' was not found.`)
      data = await (method as (...args: unknown[]) => unknown).apply(extension, section.extension.args ?? [])
    }
    else if (section.request) {
      data = await request(section.request, signal)
    }
    return section.path ? getUi5CardValue(data, section.path) : data
  }

  return { request, load, destination }
}

/** The blocking message of a failed data request (Card error states); the Extension may override it. */
export function ui5CardBlockingMessage(error: unknown, extension?: Ui5CardExtension | null): Ui5CardBlockingMessage | null {
  const requestError = error instanceof Ui5CardRequestError ? error : null
  const message: Ui5CardBlockingMessage = {
    type: 'Error',
    title: requestError?.status ? `${requestError.status} ${requestError.statusText ?? ''}`.trim() : 'Error',
    description: error instanceof Error ? error.message : String(error),
    httpResponse: requestError?.status ? { status: requestError.status, statusText: requestError.statusText ?? '' } : undefined,
  }
  return extension?.overrideBlockingMessage ? extension.overrideBlockingMessage(message) : message
}

/** Card action handling order: Extension first, then Host, unless prevented. */
export function dispatchUi5CardAction(event: Omit<Ui5CardActionEvent, 'preventDefault'>, handlers: { extension?: Ui5CardExtension | null, host?: Ui5Host | null }): boolean {
  let prevented = false
  const preventDefault = () => {
    prevented = true
  }
  const full: Ui5CardActionEvent = { ...event, preventDefault }
  handlers.extension?.onAction?.(full)
  if (!prevented)
    handlers.host?.onAction?.(full)
  return !prevented
}
