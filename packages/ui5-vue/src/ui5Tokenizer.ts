import type { Ui5TokenTextDirection } from './ui5Token'

/** Tokenizer render modes; `Overflow` is the OverflowToolbarTokenizer mode in the toolbar's overflow area (all tokens hidden). */
export type Ui5TokenizerRenderMode = 'Narrow' | 'Loose' | 'Overflow'
export type Ui5TokenizerChangeEventType = 'added' | 'removed' | 'removedAll' | 'tokensChanged'
export type Ui5TokenizerTokenUpdateEventType = 'added' | 'removed'

export interface Ui5TokenizerToken {
  id?: string
  key?: string
  text: string
  selected?: boolean
  editable?: boolean
  textDirection?: Ui5TokenTextDirection
  truncated?: boolean
}

export interface Ui5TokenizerProps {
  id?: string
  editable?: boolean
  enabled?: boolean
  width?: string | null
  maxWidth?: string
  renderMode?: Ui5TokenizerRenderMode
  hiddenTokensCount?: number
  opener?: string
  name?: string
  displayOnly?: boolean
  semanticFormValue?: string
  multiLine?: boolean
  showClearAll?: boolean
  usePopoverArrow?: boolean
  tokens?: Ui5TokenizerToken[]
  ariaDescribedBy?: string | string[]
  ariaLabelledBy?: string | string[]
}

export interface Ui5TokenizerEvent<TToken = Ui5TokenizerToken> {
  type?: Ui5TokenizerChangeEventType | Ui5TokenizerTokenUpdateEventType
  token?: TToken
  tokens?: TToken[]
  addedTokens?: TToken[]
  removedTokens?: TToken[]
  keyCode?: number
}

export interface Ui5TokenizerPublicApi {
  getId: () => string
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5TokenizerPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5TokenizerPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5TokenizerPublicApi
  getMaxWidth: () => string
  setMaxWidth: (value: string) => Ui5TokenizerPublicApi
  getRenderMode: () => Ui5TokenizerRenderMode
  setRenderMode: (value: Ui5TokenizerRenderMode) => Ui5TokenizerPublicApi
  getHiddenTokensCount: () => number
  hasOneTruncatedToken: () => boolean
  scrollToEnd: () => void
  scrollToStart: () => void
  getScrollWidth: () => number
  setPixelWidth: (value: number) => void
  getScrollDelegate: () => undefined
  /** @deprecated since 1.82 - use MultiInput#addValidator. */
  addValidator: (validator?: unknown) => void
  /** @deprecated since 1.82 - use MultiInput#removeValidator. */
  removeValidator: (validator?: unknown) => void
  /** @deprecated since 1.82 - use MultiInput#removeAllValidators. */
  removeAllValidators: () => void
  /** @deprecated since 1.82 - use MultiInput#addValidateToken. */
  addValidateToken: (parameters?: unknown) => void
  /** @deprecated The form value is derived reactively. */
  updateFormValueProperty: () => void
  /** @internal */
  handleNMoreIndicatorPress: () => void
  /** @internal */
  setFirstTokenTruncated: (value: boolean) => Ui5TokenizerPublicApi
  getTokensPopup: () => { isOpen: () => boolean, close: () => void }
  getOpener: () => string
  setOpener: (value: string) => Ui5TokenizerPublicApi
  getName: () => string
  setName: (value: string) => Ui5TokenizerPublicApi
  getDisplayOnly: () => boolean
  setDisplayOnly: (value: boolean) => Ui5TokenizerPublicApi
  getMultiLine: () => boolean
  setMultiLine: (value: boolean) => Ui5TokenizerPublicApi
  getShowClearAll: () => boolean
  setShowClearAll: (value: boolean) => Ui5TokenizerPublicApi
  getTokens: () => Ui5TokenizerToken[]
  setTokens: (tokens: Ui5TokenizerToken[]) => Ui5TokenizerPublicApi
  addToken: (token: Ui5TokenizerToken) => Ui5TokenizerPublicApi
  insertToken: (token: Ui5TokenizerToken, index: number) => Ui5TokenizerPublicApi
  removeToken: (token: Ui5TokenizerToken) => Ui5TokenizerPublicApi
  removeAllTokens: () => Ui5TokenizerToken[]
  getSelectedTokens: () => Ui5TokenizerToken[]
  selectAllTokens: (selected?: boolean) => Ui5TokenizerPublicApi
  focus: () => Ui5TokenizerPublicApi
  getFocusDomRef: () => HTMLElement | null
  getFormFormattedValue: () => string
}

export const ui5TokenizerMetadata = {
  name: 'sap.m.Tokenizer',
  interfaces: ['sap.ui.core.IFormContent', 'sap.ui.core.ISemanticFormContent'],
  properties: {
    editable: { type: 'boolean', defaultValue: true },
    enabled: { type: 'boolean', defaultValue: true },
    width: { type: 'sap.ui.core.CSSSize', defaultValue: null },
    maxWidth: { type: 'sap.ui.core.CSSSize', defaultValue: '100%' },
    renderMode: { type: 'sap.m.TokenizerRenderMode', defaultValue: 'Narrow' },
    hiddenTokensCount: { type: 'int', defaultValue: 0, visibility: 'hidden' },
    opener: { type: 'string', visibility: 'hidden' },
    name: { type: 'string', defaultValue: '' },
    displayOnly: { type: 'boolean', defaultValue: false },
    _semanticFormValue: { type: 'string', defaultValue: '', visibility: 'hidden' },
    multiLine: { type: 'boolean', defaultValue: false },
    showClearAll: { type: 'boolean', defaultValue: false },
    _usePopoverArrow: { type: 'boolean', defaultValue: true, visibility: 'hidden' },
  },
  defaultAggregation: 'tokens',
  aggregations: {
    tokens: { type: 'sap.m.Token', multiple: true, singularName: 'token' },
    _tokensInfo: { type: 'sap.ui.core.InvisibleText', multiple: false, visibility: 'hidden' },
  },
  associations: {
    ariaDescribedBy: { type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy' },
    ariaLabelledBy: { type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' },
  },
  events: {
    tokenChange: {
      deprecated: true,
      parameters: {
        type: 'string',
        token: 'sap.m.Token',
        tokens: 'sap.m.Token[]',
        addedTokens: 'sap.m.Token[]',
        removedTokens: 'sap.m.Token[]',
      },
    },
    tokenUpdate: {
      deprecated: true,
      allowPreventDefault: true,
      parameters: { type: 'string', addedTokens: 'sap.m.Token[]', removedTokens: 'sap.m.Token[]' },
    },
    tokenDelete: { parameters: { tokens: 'sap.m.Token[]', keyCode: 'number' } },
    renderModeChange: { parameters: { renderMode: 'string' } },
  },
} as const

export const Ui5TokenizerTokenChangeType = {
  Added: 'added',
  Removed: 'removed',
  RemovedAll: 'removedAll',
  TokensChanged: 'tokensChanged',
} as const

export const Ui5TokenizerTokenUpdateType = {
  Added: 'added',
  Removed: 'removed',
} as const
