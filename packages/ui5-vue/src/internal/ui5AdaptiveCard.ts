import type { CSSProperties } from 'vue'

const elements = new Set([
  'TextBlock',
  'RichTextBlock',
  'Image',
  'ImageSet',
  'FactSet',
  'Container',
  'Column',
  'ColumnSet',
  'Media',
  'Table',
  'Input.Text',
  'Input.Number',
  'Input.Date',
  'Input.Time',
  'Input.Toggle',
  'Input.ChoiceSet',
  'ActionSet',
])

const actions = new Set(['Action.OpenUrl', 'Action.Submit', 'Action.Execute', 'Action.ToggleVisibility', 'Action.ShowCard'])

export function adaptiveRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

export function adaptiveList(value: unknown) {
  return Array.isArray(value) ? value.map(adaptiveRecord) : []
}

export function adaptiveText(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

export function adaptiveItems(value: unknown, kind: 'element' | 'action') {
  const supported = kind === 'element' ? elements : actions
  return adaptiveList(value).flatMap((definition) => {
    let item = definition
    while (Object.keys(item).length) {
      if (supported.has(adaptiveText(item.type)) && !Object.keys(adaptiveRecord(item.requires)).length)
        return [item]
      item = adaptiveRecord(item.fallback)
    }
    return []
  })
}

/** The newest schema this renderer covers. A newer card shows its `fallbackText` when it has one. */
const supportedVersion = [1, 5]

function newerThanSupported(version: unknown) {
  const [major = 0, minor = 0] = adaptiveText(version).split('.').map(Number)
  return major > supportedVersion[0]! || (major === supportedVersion[0] && minor > supportedVersion[1]!)
}

/** Card properties that make the card itself a container (an action on the whole card, its height, background…). */
const rootContainerKeys = ['selectAction', 'minHeight', 'verticalContentAlignment', 'backgroundImage', 'rtl'] as const

export function adaptiveBody(card: unknown) {
  const definition = adaptiveRecord(card)
  if (newerThanSupported(definition.version) && adaptiveText(definition.fallbackText))
    return [{ type: 'TextBlock', text: definition.fallbackText, wrap: true }]
  const body = adaptiveList(definition.body)
  if (Array.isArray(definition.actions) && definition.actions.length)
    body.push({ type: 'ActionSet', actions: definition.actions })
  if (!rootContainerKeys.some(key => definition[key] !== undefined))
    return body
  return [{ type: 'Container', items: body, ...Object.fromEntries(rootContainerKeys.map(key => [key, definition[key]])) }]
}

// Values of sap.ui.integration's Adaptive Card host config (cards/adaptivecards/elements/hostConfig).
const spacingValues: Record<string, string> = { none: '0', small: '0.5rem', default: '1rem', medium: '2rem', large: '3rem', extralarge: '3rem', padding: '1rem' }
const fontSizes: Record<string, string> = { small: '0.75rem', default: '0.875rem', medium: '0.875rem', large: '1rem', extralarge: '1.25rem' }
const fontWeights: Record<string, string> = { lighter: '200', default: '400', bolder: '600' }
// `dark` and `light` are not in the UI5 host config; they map to the theme text and contrast text colours.
const foregroundColors: Record<string, string> = {
  default: 'var(--sapTextColor)',
  dark: 'var(--sapTextColor)',
  light: 'var(--sapContent_ContrastTextColor)',
  accent: 'var(--sapInformativeTextColor)',
  good: 'var(--sapPositiveTextColor)',
  warning: 'var(--sapCriticalTextColor)',
  attention: 'var(--sapNegativeTextColor)',
}
const containerBackgrounds: Record<string, string> = {
  emphasis: 'var(--sapTile_Background)',
  accent: 'var(--sapInformationBackground)',
  good: 'var(--sapSuccessBackground)',
  attention: 'var(--sapErrorBackground)',
  warning: 'var(--sapWarningBackground)',
}
const textAlignments: Record<string, string> = { left: 'start', center: 'center', right: 'end' }
const flexAlignments: Record<string, string> = { left: 'flex-start', top: 'flex-start', center: 'center', right: 'flex-end', bottom: 'flex-end' }

/** Enum values are case-insensitive in the schema. */
function option(value: unknown) {
  return adaptiveText(value).toLowerCase()
}

function lookup(map: Record<string, string>, value: unknown) {
  const key = option(value)
  return Object.hasOwn(map, key) ? map[key] : undefined
}

function pixels(value: unknown) {
  return typeof value === 'string' && /^\d+(?:\.\d+)?px$/.test(value) ? value : undefined
}

export function adaptiveSpacing(value: unknown) {
  return lookup(spacingValues, value)
}

/** Size, weight, colour, subtlety, font type and alignment of a TextBlock or TextRun. */
export function adaptiveTextStyle(element: Record<string, unknown>): CSSProperties {
  const color = lookup(foregroundColors, element.color)
  const tinted = Boolean(color) && option(element.color) !== 'default'
  const subtle = element.isSubtle === true
  return {
    fontSize: lookup(fontSizes, element.size),
    fontWeight: lookup(fontWeights, element.weight),
    fontFamily: option(element.fontType) === 'monospace' ? '\'Courier New\', Courier, monospace' : undefined,
    color: subtle && !tinted ? 'var(--sapContent_LabelColor)' : color,
    opacity: subtle && tinted ? 0.8 : undefined,
    textAlign: lookup(textAlignments, element.horizontalAlignment) as CSSProperties['textAlign'],
  }
}

/** A TextBlock stays on one line unless it wraps; `maxLines` limits a wrapping one. */
export function adaptiveLineStyle(element: Record<string, unknown>): CSSProperties {
  if (element.wrap !== true)
    return { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
  const lines = typeof element.maxLines === 'number' && element.maxLines > 0 ? Math.floor(element.maxLines) : 0
  return lines ? { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' } : {}
}

/** `#RRGGBB` or `#AARRGGBB` as the schema writes colours. */
export function adaptiveColor(value: unknown) {
  const hex = /^#([\da-f]{6}|[\da-f]{8})$/i.exec(adaptiveText(value))?.[1]
  if (!hex)
    return undefined
  if (hex.length === 6)
    return `#${hex}`
  const [alpha, red, green, blue] = [0, 2, 4, 6].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16))
  return `rgb(${red} ${green} ${blue} / ${Math.round(alpha! / 255 * 100) / 100})`
}

export function adaptiveBackgroundImage(value: unknown, resolve: (url: unknown) => string | undefined): CSSProperties {
  const definition = typeof value === 'string' ? { url: value } : adaptiveRecord(value)
  const url = resolve(definition.url)
  if (!url)
    return {}
  const fill = option(definition.fillMode)
  // The URL is a parsed http(s) URL: quotes and line breaks in it are percent-encoded.
  return {
    backgroundImage: `url("${url}")`,
    backgroundSize: fill === 'cover' || !fill ? 'cover' : undefined,
    backgroundRepeat: fill === 'repeat' ? 'repeat' : fill === 'repeathorizontally' ? 'repeat-x' : fill === 'repeatvertically' ? 'repeat-y' : 'no-repeat',
    backgroundPosition: `${lookup({ center: 'center', right: 'right' }, definition.horizontalAlignment) ?? 'left'} ${lookup({ center: 'center', bottom: 'bottom' }, definition.verticalAlignment) ?? 'top'}`,
  }
}

/** Container, Column and ColumnSet: style, padding, minimum height, content alignment and background image. */
export function adaptiveContainerStyle(element: Record<string, unknown>, resolve: (url: unknown) => string | undefined): CSSProperties {
  const background = lookup(containerBackgrounds, element.style)
  const image = adaptiveBackgroundImage(element.backgroundImage, resolve)
  const padded = Boolean(background || image.backgroundImage)
  const row = element.type === 'ColumnSet' || element.type === 'ImageSet'
  return {
    'backgroundColor': background,
    ...image,
    'padding': padded ? spacingValues.padding : undefined,
    // A child with `bleed` reaches through this padding to the edges.
    '--adaptive-bleed': padded ? spacingValues.padding : '0px',
    'minHeight': pixels(element.minHeight),
    'justifyContent': row ? lookup(flexAlignments, element.horizontalAlignment) : lookup(flexAlignments, element.verticalContentAlignment),
  }
}

/** Explicit pixel sizes, alignment and background colour of an Image. */
export function adaptiveImageStyle(element: Record<string, unknown>, sizes: ReadonlyMap<string, string>): CSSProperties {
  const width = pixels(element.width)
  const height = pixels(element.height)
  return {
    width: width ?? (height ? 'auto' : sizes.get(option(element.size))),
    height: height ?? (element.height === 'stretch' ? '100%' : undefined),
    backgroundColor: adaptiveColor(element.backgroundColor),
    alignSelf: lookup(flexAlignments, element.horizontalAlignment),
  }
}

export function adaptiveResourceUrl(value: unknown, baseUrl?: string) {
  const source = adaptiveText(value)
  if (!source || typeof document === 'undefined')
    return undefined
  try {
    const url = new URL(source, new URL(baseUrl ?? document.baseURI, document.baseURI))
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  }
  catch {
    return undefined
  }
}

type AdaptiveControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

/**
 * Show cards share their root form. Only controls in the invoking card and its ancestor cards are associated.
 * `validate: false` is `ignoreInputValidation` on the action.
 */
export function adaptiveFormData(button: HTMLElement, validate = true) {
  const form = button instanceof HTMLButtonElement ? button.form : button.closest('form')
  const data: Record<string, string> = Object.create(null)
  if (!form)
    return data
  const activeScopes = new Set<Element>()
  let scope = button.closest('[data-adaptive-scope]')
  while (scope) {
    activeScopes.add(scope)
    scope = scope.parentElement?.closest('[data-adaptive-scope]') ?? null
  }
  const controls = Array.from(form.elements).filter((control): control is AdaptiveControl =>
    (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)
    && !control.disabled && Boolean(control.dataset.adaptiveInput)
    && activeScopes.has(control.closest('[data-adaptive-scope]') ?? form))
  const invalid = validate ? controls.filter(control => !control.validity.valid) : []
  if (invalid.length) {
    invalid.forEach(control => control.dispatchEvent(new Event('invalid')))
    invalid.find(control => !control.closest('[hidden]'))?.reportValidity()
    return undefined
  }
  const multiple = new Map<string, string[]>()
  for (const control of controls) {
    const key = control.dataset.adaptiveInput!
    if (control instanceof HTMLInputElement && control.type === 'radio') {
      data[key] ??= ''
      if (control.checked)
        data[key] = control.value
    }
    else if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      if (control.dataset.adaptiveOff !== undefined) {
        data[key] = control.checked ? control.value : control.dataset.adaptiveOff
      }
      else {
        const values = multiple.get(key) ?? []
        if (control.checked)
          values.push(control.value)
        multiple.set(key, values)
      }
    }
    else {
      data[key] = control instanceof HTMLSelectElement && control.multiple
        ? Array.from(control.selectedOptions, option => option.value).join(',')
        : control.value
    }
  }
  for (const [key, values] of multiple)
    data[key] = values.join(',')
  return { ...data }
}
