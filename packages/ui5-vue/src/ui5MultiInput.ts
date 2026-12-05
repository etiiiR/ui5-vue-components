import type { Ui5InputPublicApi, Ui5InputSuggestionItem } from './ui5Input'
import type { Ui5TokenizerEvent, Ui5TokenizerToken } from './ui5Tokenizer'

export interface Ui5MultiInputTokenUpdateEvent extends Ui5TokenizerEvent {
  type: 'added' | 'removed'
  addedTokens: Ui5TokenizerToken[]
  removedTokens: Ui5TokenizerToken[]
}

/** `MultiInput.WaitForAsyncValidation`: returned by a validator that will call `asyncCallback` later. */
export const ui5MultiInputWaitForAsyncValidation: unique symbol = Symbol('sap.m.MultiInput.WaitForAsyncValidation')

export interface Ui5MultiInputValidatorArgs {
  text: string
  suggestedToken?: Ui5TokenizerToken | null
  suggestionObject?: unknown
  asyncCallback: (token?: Ui5TokenizerToken | null) => void
}
export type Ui5MultiInputValidator = (args: Ui5MultiInputValidatorArgs) => Ui5TokenizerToken | null | undefined | typeof ui5MultiInputWaitForAsyncValidation

export interface Ui5MultiInputValidateTokenParameters {
  text: string
  token?: Ui5TokenizerToken | null
  suggestionObject?: unknown
  validationCallback?: (validated: boolean) => void
}

export interface Ui5MultiInputProps {
  id?: string
  modelValue?: string
  value?: string
  tokens?: Ui5TokenizerToken[]
  suggestionItems?: Ui5InputSuggestionItem[]
  maxTokens?: number
  enabled?: boolean
  editable?: boolean
  showSuggestion?: boolean
  showValueHelp?: boolean
  placeholder?: string | null
  ariaLabel?: string
  /** @deprecated since 1.58 - multi-line mode is no longer supported. */
  enableMultiLineMode?: boolean
}

export interface Ui5MultiInputPublicApi extends Omit<Ui5InputPublicApi, 'getFormFormattedValue'> {
  getTokens: () => Ui5TokenizerToken[]
  setTokens: (tokens: Ui5TokenizerToken[]) => Ui5MultiInputPublicApi | undefined
  addToken: (token: Ui5TokenizerToken) => Ui5MultiInputPublicApi
  insertToken: (token: Ui5TokenizerToken, index: number) => Ui5MultiInputPublicApi
  removeToken: (token: Ui5TokenizerToken | number) => Ui5TokenizerToken | null
  removeAllTokens: () => Ui5TokenizerToken[]
  destroyTokens: () => Ui5MultiInputPublicApi
  indexOfToken: (token: Ui5TokenizerToken) => number
  getMaxTokens: () => number | undefined
  setMaxTokens: (value: number | undefined) => Ui5MultiInputPublicApi
  addValidator: (validator: Ui5MultiInputValidator) => void
  removeValidator: (validator: Ui5MultiInputValidator) => void
  removeAllValidators: () => void
  getValidators: () => Ui5MultiInputValidator[]
  addValidateToken: (parameters: Ui5MultiInputValidateTokenParameters, validators?: Ui5MultiInputValidator[]) => void
  getWaitForAsyncValidation: () => typeof ui5MultiInputWaitForAsyncValidation
  getFormFormattedValue: () => string
  getDialogTitle: () => null
  /** @deprecated since 1.58 */
  getEnableMultiLineMode: () => boolean
  /** @deprecated since 1.58 */
  setEnableMultiLineMode: (value: boolean) => Ui5MultiInputPublicApi
  /** @deprecated since 1.58 */
  openMultiLine: () => void
  /** @deprecated since 1.58 */
  closeMultiLine: () => void
}
