export type Ui5TokenTextDirection = 'Inherit' | 'LTR' | 'RTL'

export interface Ui5TokenProps {
  id?: string
  selected?: boolean
  /** Vue-safe mapping for the SAPUI5 `key` property, which Vue reserves. */
  tokenKey?: string
  key?: string
  text?: string
  editable?: boolean
  textDirection?: Ui5TokenTextDirection
  editableParent?: boolean
  enabledParent?: boolean
  truncated?: boolean
  posinset?: number
  setsize?: number
  tooltip?: string
  ariaDescribedBy?: string | string[]
  ariaLabelledBy?: string | string[]
}

export interface Ui5TokenDeleteEvent {
  token: Ui5TokenPublicApi
  byKeyboard: boolean
  backspace: boolean
}

export interface Ui5TokenPublicApi {
  getId: () => string
  getSelected: () => boolean
  setSelected: (value: boolean) => Ui5TokenPublicApi
  getKey: () => string
  setKey: (value: string) => Ui5TokenPublicApi
  getText: () => string
  setText: (value: string) => Ui5TokenPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5TokenPublicApi
  getTextDirection: () => Ui5TokenTextDirection
  setTextDirection: (value: Ui5TokenTextDirection) => Ui5TokenPublicApi
  getEditableParent: () => boolean
  setEditableParent: (value: boolean) => Ui5TokenPublicApi
  getEnabledParent: () => boolean
  setEnabledParent: (value: boolean) => Ui5TokenPublicApi
  getTruncated: () => boolean
  setTruncated: (value: boolean) => Ui5TokenPublicApi
  getPosinset: () => number | undefined
  setPosinset: (value: number | undefined) => Ui5TokenPublicApi
  getSetsize: () => number | undefined
  setSetsize: (value: number | undefined) => Ui5TokenPublicApi
  getFocusDomRef: () => HTMLElement | null
  focus: () => Ui5TokenPublicApi
}

export const ui5TokenMetadata = {
  name: 'sap.m.Token',
  properties: {
    selected: { type: 'boolean', defaultValue: false },
    key: { type: 'string', defaultValue: '' },
    text: { type: 'string', defaultValue: '' },
    editable: { type: 'boolean', defaultValue: true },
    textDirection: { type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit' },
    editableParent: { type: 'boolean', defaultValue: true, visibility: 'hidden' },
    enabledParent: { type: 'boolean', defaultValue: true, visibility: 'hidden' },
    truncated: { type: 'boolean', defaultValue: false, visibility: 'hidden' },
    posinset: { type: 'int', visibility: 'hidden' },
    setsize: { type: 'int', visibility: 'hidden' },
  },
  aggregations: { deleteIcon: { type: 'sap.ui.core.Icon', multiple: false, visibility: 'hidden' } },
  associations: {
    ariaDescribedBy: { type: 'sap.ui.core.Control', multiple: true },
    ariaLabelledBy: { type: 'sap.ui.core.Control', multiple: true },
  },
  events: {
    delete: { parameters: { token: 'sap.m.Token', byKeyboard: 'boolean', backspace: 'boolean' }, enableEventBubbling: true },
    press: { parameters: {} },
    select: { parameters: {} },
    deselect: { parameters: {} },
  },
} as const

/** Like `InvisibleText.getStaticId`: one shared, visually hidden element in the static area (created on first use). */
export function ensureUi5StaticInvisibleText(id: string, text: string): string {
  if (typeof document === 'undefined')
    return id
  let area = document.getElementById('sap-ui-static')
  if (!area) {
    area = document.createElement('div')
    area.id = 'sap-ui-static'
    document.body.appendChild(area)
  }
  if (!document.getElementById(id)) {
    const span = document.createElement('span')
    span.id = id
    span.className = 'sapUiInvisibleText'
    span.setAttribute('aria-hidden', 'true')
    span.textContent = text
    area.appendChild(span)
  }
  return id
}
